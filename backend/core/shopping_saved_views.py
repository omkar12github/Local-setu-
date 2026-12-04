from django.db import transaction

from rest_framework import status
from rest_framework.response import Response

from core.models import (
    SavedProduct,
)

from core.shopping_permissions import (
    IsShoppingCustomer,
    customer_saved_products,
)

from core.shopping_serializers import (
    SavedProductCreateSerializer,
    SavedProductSerializer,
)

from core.shopping_views import (
    ShoppingBaseView,
    ShoppingPagination,
)

from core.shopping_enquiry_views import (
    lock_customer_account,
    lock_public_shop,
    lock_public_product,
)


# ==========================================
# 1. SAVED PRODUCTS LIST AND CREATE
# ==========================================

class SavedProductListCreateView(ShoppingBaseView):

    permission_classes = [IsShoppingCustomer]

    # ======================================
    # GET SAVED PRODUCTS
    # ======================================

    def get(self, request):

        queryset = customer_saved_products(
            request.user
        )

        paginator = ShoppingPagination()

        products = paginator.paginate_queryset(
            queryset,
            request,
            view=self,
        )

        serializer = SavedProductSerializer(
            products,
            many=True,
        )

        return paginator.shopping_response(
            serializer.data,
            "saved_products",
        )

    # ======================================
    # SAVE PRODUCT
    # ======================================

    @transaction.atomic
    def post(self, request):

        customer = lock_customer_account(
            request.user
        )

        serializer = SavedProductCreateSerializer(
            data=request.data,
        )

        serializer.is_valid(
            raise_exception=True
        )

        reference = serializer.validated_data[
            "product"
        ]

        shop = lock_public_shop(
            reference.shop_id
        )

        product = lock_public_product(
            reference.pk,
            shop,
        )

        saved_product, created = (
            SavedProduct.objects.get_or_create(
                user=customer,
                product=product,
            )
        )

        return Response(
            {
                "success": True,

                "created": created,

                "message": (
                    "Product saved successfully."
                    if created
                    else "Product is already saved."
                ),

                "saved_product": SavedProductSerializer(
                    saved_product
                ).data,
            },
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            ),
        )


# ==========================================
# 2. GET SAVED PRODUCT IDS
# ==========================================

class SavedProductIdsView(ShoppingBaseView):

    permission_classes = [IsShoppingCustomer]

    def get(self, request):

        product_ids = list(
            customer_saved_products(
                request.user
            ).values_list(
                "product_id",
                flat=True,
            )
        )

        return Response({
            "success": True,
            "count": len(product_ids),
            "product_ids": product_ids,
        })


# ==========================================
# 3. REMOVE SAVED PRODUCT
# ==========================================

class SavedProductDeleteView(ShoppingBaseView):

    permission_classes = [IsShoppingCustomer]

    @transaction.atomic
    def delete(self, request, product_id):

        customer = lock_customer_account(
            request.user
        )

        deleted_count, _ = (
            SavedProduct.objects.filter(
                user_id=customer.pk,
                product_id=product_id,
            ).delete()
        )

        removed = deleted_count > 0

        return Response({

            "success": True,

            "removed": removed,

            "product_id": product_id,

            "message": (
                "Product removed from favourites."
                if removed
                else "Product was not saved."
            ),

        })


# ==========================================
# 4. SAVED PRODUCT STATISTICS
# ==========================================

class SavedProductStatisticsView(ShoppingBaseView):

    permission_classes = [IsShoppingCustomer]

    def get(self, request):

        queryset = customer_saved_products(
            request.user
        )

        return Response({

            "success": True,

            "statistics": {

                "total": queryset.count(),

                "palamu": queryset.filter(
                    product__shop__business__district="Palamu"
                ).count(),

                "garhwa": queryset.filter(
                    product__shop__business__district="Garhwa"
                ).count(),

                "in_stock": queryset.filter(
                    product__stock_status="in_stock"
                ).count(),

                "out_of_stock": queryset.filter(
                    product__stock_status="out_of_stock"
                ).count(),

                "on_request": queryset.filter(
                    product__stock_status="on_request"
                ).count(),

            },

        })