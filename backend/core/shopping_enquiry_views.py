import re

from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import serializers, status
from rest_framework.exceptions import (
    PermissionDenied,
    ValidationError,
    Throttled,
)
from rest_framework.response import Response

from core.models import (
    Business,
    ShopCategory,
    ShopProfile,
    ShopProduct,
    ShopEnquiry,
)

from core.shopping_permissions import (
    IsShoppingCustomer,
    IsShoppingOwner,
    is_shopping_customer,
    public_shops,
    public_products,
    customer_enquiries,
    owner_enquiries,
)

from core.shopping_serializers import (
    ShopEnquiryCreateSerializer,
    ShopEnquirySerializer,
    ShopEnquiryReplySerializer,
)

from core.shopping_views import (
    ShoppingBaseView,
    ShoppingPagination,
)

from core.shopping_product_views import (
    lock_owned_shop,
)


User = get_user_model()


# ==========================================
# ENQUIRY FILTER VALIDATION
# ==========================================

class EnquiryFilterSerializer(serializers.Serializer):

    status = serializers.ChoiceField(
        choices=[
            ("all", "All"),
            *ShopEnquiry.Status.choices,
        ],
        required=False,
    )

    shop_id = serializers.IntegerField(
        min_value=1,
        max_value=9223372036854775807,
        required=False,
    )

    search = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )


# ==========================================
# BASIC CONTACT INFORMATION PROTECTION
# ==========================================

def validate_enquiry_text(value, field):

    patterns = [
        r"https?://",
        r"www\.",
        r"\b[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}\b",
        r"(?<!\d)(?:\+?\d[\s().-]*){10,}(?!\d)",
    ]

    for pattern in patterns:

        if re.search(pattern, value, re.IGNORECASE):

            raise ValidationError({
                field: (
                    "Please keep enquiries related to the "
                    "product or shop. Do not include personal "
                    "contact details or external links."
                )
            })


# ==========================================
# LOCK CUSTOMER ACCOUNT
# ==========================================

def lock_customer_account(user):

    customer = get_object_or_404(
        User.objects.select_for_update(),
        pk=user.pk,
    )

    if not is_shopping_customer(customer):

        raise PermissionDenied(
            "An active individual account is required."
        )

    return customer


# ==========================================
# LOCK PUBLIC SHOP
# ==========================================

def lock_public_shop(shop_id):

    reference = get_object_or_404(
        public_shops().only(
            "id",
            "business_id",
        ).select_related(None),
        pk=shop_id,
    )

    business = get_object_or_404(
        Business.objects.select_for_update(),
        pk=reference.business_id,
    )

    shop = get_object_or_404(
        ShopProfile.objects.select_for_update(),
        pk=shop_id,
        business_id=business.pk,
    )

    category = get_object_or_404(
        ShopCategory.objects.select_for_update(),
        pk=shop.category_id,
        is_active=True,
    )

    if not public_shops().filter(pk=shop.pk).exists():

        raise ValidationError({
            "shop_id": "This shop is no longer available."
        })

    shop.business = business
    shop.category = category

    return shop


# ==========================================
# LOCK PUBLIC PRODUCT
# ==========================================

def lock_public_product(product_id, shop):

    product = get_object_or_404(
        ShopProduct.objects.select_for_update(),
        pk=product_id,
        shop_id=shop.pk,
    )

    if not public_products().filter(
        pk=product.pk
    ).exists():

        raise ValidationError({
            "product_id": "This product is no longer available."
        })

    product.shop = shop

    return product


# ==========================================
# FILTER ENQUIRIES
# ==========================================

def filter_enquiries(queryset, request):

    serializer = EnquiryFilterSerializer(
        data=request.query_params,
    )

    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data

    enquiry_status = data.get("status")

    if enquiry_status and enquiry_status != "all":

        queryset = queryset.filter(
            status=enquiry_status,
        )

    shop_id = data.get("shop_id")

    if shop_id is not None:

        queryset = queryset.filter(
            shop_id=shop_id,
        )

    search = data.get("search")

    if search:

        queryset = queryset.filter(
            Q(subject__icontains=search)
            | Q(message__icontains=search)
            | Q(product__name__icontains=search)
            | Q(shop__business__business_name__icontains=search)
        )

    return queryset.order_by(
        "-created_at",
        "-id",
    )


# ==========================================
# ENQUIRY STATISTICS
# ==========================================

def get_enquiry_statistics(queryset):

    return queryset.aggregate(

        total=Count("id"),

        pending=Count(
            "id",
            filter=Q(status="pending"),
        ),

        responded=Count(
            "id",
            filter=Q(status="responded"),
        ),

        closed=Count(
            "id",
            filter=Q(status="closed"),
        ),
    )


# ==========================================
# 1. CREATE CUSTOMER ENQUIRY
# ==========================================

class CustomerEnquiryCreateView(ShoppingBaseView):

    permission_classes = [IsShoppingCustomer]

    @transaction.atomic
    def post(self, request):

        customer = lock_customer_account(
            request.user
        )

        serializer = ShopEnquiryCreateSerializer(
            data=request.data,
            context={"request": request},
        )

        serializer.is_valid(
            raise_exception=True
        )

        data = serializer.validated_data

        subject = data["subject"]
        message = data["message"]

        validate_enquiry_text(subject, "subject")
        validate_enquiry_text(message, "message")

        # Rate limit: maximum 10 enquiries per hour.

        recent_enquiries = ShopEnquiry.objects.filter(
            user=customer,
            created_at__gte=(
                timezone.now() - timedelta(hours=1)
            ),
        )

        if recent_enquiries.count() >= 10:

            raise Throttled(
                detail=(
                    "You have reached the hourly enquiry limit. "
                    "Please try again later."
                )
            )

        shop = lock_public_shop(
            data["shop"].pk
        )

        if shop.business.owner_id == customer.pk:

            raise ValidationError(
                "You cannot enquire about your own shop."
            )

        product = None

        if data.get("product"):

            product = lock_public_product(
                data["product"].pk,
                shop,
            )

        # Prevent repeated identical enquiries.

        duplicate_exists = ShopEnquiry.objects.filter(
            user=customer,
            shop=shop,
            product=product,
            subject=subject,
            message=message,
            created_at__gte=(
                timezone.now() - timedelta(minutes=5)
            ),
        ).exists()

        if duplicate_exists:

            return Response(
                {
                    "success": False,
                    "message": (
                        "You have already submitted "
                        "this enquiry recently."
                    ),
                },
                status=status.HTTP_409_CONFLICT,
            )

        enquiry = serializer.save(
            user=customer,
            shop=shop,
            product=product,
            status=ShopEnquiry.Status.PENDING,
        )

        return Response(
            {
                "success": True,
                "message": "Enquiry submitted successfully.",
                "enquiry": ShopEnquirySerializer(
                    enquiry
                ).data,
            },
            status=status.HTTP_201_CREATED,
        )


# ==========================================
# 2. CUSTOMER ENQUIRY HISTORY
# ==========================================

class CustomerEnquiryListView(ShoppingBaseView):

    permission_classes = [IsShoppingCustomer]

    def get(self, request):

        queryset = filter_enquiries(
            customer_enquiries(request.user),
            request,
        )

        paginator = ShoppingPagination()

        enquiries = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = ShopEnquirySerializer(
            enquiries,
            many=True,
        )

        return paginator.shopping_response(
            serializer.data,
            "enquiries",
        )


# ==========================================
# 3. CUSTOMER ENQUIRY DETAILS
# ==========================================

class CustomerEnquiryDetailView(ShoppingBaseView):

    permission_classes = [IsShoppingCustomer]

    def get(self, request, enquiry_id):

        enquiry = get_object_or_404(
            customer_enquiries(request.user),
            pk=enquiry_id,
        )

        self.check_object_permissions(
            request,
            enquiry,
        )

        return Response({
            "success": True,
            "enquiry": ShopEnquirySerializer(
                enquiry
            ).data,
        })


# ==========================================
# 4. CUSTOMER ENQUIRY STATISTICS
# ==========================================

class CustomerEnquiryStatisticsView(ShoppingBaseView):

    permission_classes = [IsShoppingCustomer]

    def get(self, request):

        queryset = customer_enquiries(
            request.user
        )

        return Response({
            "success": True,
            "statistics": get_enquiry_statistics(
                queryset
            ),
        })


# ==========================================
# CLOSE ENQUIRY HELPER
# ==========================================

def close_enquiry(enquiry):

    if enquiry.status == ShopEnquiry.Status.CLOSED:

        return Response({
            "success": True,
            "changed": False,
            "message": "Enquiry is already closed.",
            "enquiry": ShopEnquirySerializer(
                enquiry
            ).data,
        })

    enquiry.status = ShopEnquiry.Status.CLOSED

    enquiry.save(
        update_fields=[
            "status",
            "updated_at",
        ]
    )

    return Response({
        "success": True,
        "changed": True,
        "message": "Enquiry closed successfully.",
        "enquiry": ShopEnquirySerializer(
            enquiry
        ).data,
    })


# ==========================================
# 5. CUSTOMER CLOSE ENQUIRY
# ==========================================

class CustomerEnquiryCloseView(ShoppingBaseView):

    permission_classes = [IsShoppingCustomer]

    @transaction.atomic
    def post(self, request, enquiry_id):

        customer = lock_customer_account(
            request.user
        )

        enquiry = get_object_or_404(
            ShopEnquiry.objects.select_for_update(),
            pk=enquiry_id,
            user_id=customer.pk,
        )

        self.check_object_permissions(
            request,
            enquiry,
        )

        return close_enquiry(enquiry)


# ==========================================
# 6. OWNER RECEIVED ENQUIRIES
# ==========================================

class OwnerEnquiryListView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    def get(self, request):

        queryset = filter_enquiries(
            owner_enquiries(request.user),
            request,
        )

        paginator = ShoppingPagination()

        enquiries = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = ShopEnquirySerializer(
            enquiries,
            many=True,
        )

        return paginator.shopping_response(
            serializer.data,
            "enquiries",
        )


# ==========================================
# 7. OWNER ENQUIRY DETAILS
# ==========================================

class OwnerEnquiryDetailView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    def get(self, request, enquiry_id):

        enquiry = get_object_or_404(
            owner_enquiries(request.user),
            pk=enquiry_id,
        )

        self.check_object_permissions(
            request,
            enquiry,
        )

        return Response({
            "success": True,
            "enquiry": ShopEnquirySerializer(
                enquiry
            ).data,
        })


# ==========================================
# LOCK OWNER ENQUIRY
# ==========================================

def lock_owner_enquiry(user, enquiry_id):

    reference = get_object_or_404(
        ShopEnquiry.objects.filter(
            shop__business__owner_id=user.pk,
        ).only(
            "id",
            "shop_id",
        ),
        pk=enquiry_id,
    )

    shop = lock_owned_shop(
        user,
        reference.shop_id,
        require_retail=False,
    )

    enquiry = get_object_or_404(
        ShopEnquiry.objects.select_for_update(),
        pk=enquiry_id,
        shop_id=shop.pk,
    )

    enquiry.shop = shop

    return enquiry


# ==========================================
# 8. OWNER REPLY TO ENQUIRY
# ==========================================

class OwnerEnquiryReplyView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    @transaction.atomic
    def post(self, request, enquiry_id):

        enquiry = lock_owner_enquiry(
            request.user,
            enquiry_id,
        )

        self.check_object_permissions(
            request,
            enquiry,
        )

        if enquiry.status != ShopEnquiry.Status.PENDING:

            return Response(
                {
                    "success": False,
                    "message": (
                        "Only pending enquiries can "
                        "receive a response."
                    ),
                },
                status=status.HTTP_409_CONFLICT,
            )

        if not public_shops().filter(
            pk=enquiry.shop_id
        ).exists():

            raise ValidationError(
                "This shop is currently unavailable."
            )

        if not User.objects.filter(
            pk=enquiry.user_id,
            is_active=True,
            role="user",
        ).exists():

            raise ValidationError(
                "The customer account is unavailable."
            )

        serializer = ShopEnquiryReplySerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True
        )

        reply = serializer.validated_data[
            "owner_reply"
        ]

        validate_enquiry_text(
            reply,
            "owner_reply",
        )

        enquiry.owner_reply = reply

        enquiry.status = (
            ShopEnquiry.Status.RESPONDED
        )

        enquiry.responded_at = timezone.now()

        enquiry.save(
            update_fields=[
                "owner_reply",
                "status",
                "responded_at",
                "updated_at",
            ]
        )

        return Response({
            "success": True,
            "message": "Response submitted successfully.",
            "enquiry": ShopEnquirySerializer(
                enquiry
            ).data,
        })


# ==========================================
# 9. OWNER CLOSE ENQUIRY
# ==========================================

class OwnerEnquiryCloseView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    @transaction.atomic
    def post(self, request, enquiry_id):

        enquiry = lock_owner_enquiry(
            request.user,
            enquiry_id,
        )

        self.check_object_permissions(
            request,
            enquiry,
        )

        return close_enquiry(enquiry)


# ==========================================
# 10. OWNER ENQUIRY STATISTICS
# ==========================================

class OwnerEnquiryStatisticsView(ShoppingBaseView):

    permission_classes = [IsShoppingOwner]

    def get(self, request):

        queryset = owner_enquiries(
            request.user
        )

        serializer = EnquiryFilterSerializer(
            data=request.query_params,
        )

        serializer.is_valid(
            raise_exception=True
        )

        shop_id = serializer.validated_data.get(
            "shop_id"
        )

        if shop_id is not None:

            queryset = queryset.filter(
                shop_id=shop_id,
            )

        return Response({
            "success": True,
            "statistics": get_enquiry_statistics(
                queryset
            ),
        })