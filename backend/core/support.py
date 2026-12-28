from io import BytesIO

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count, Q, Case, Value, When
from django.shortcuts import get_object_or_404
from django.urls import path
from PIL import Image, ImageOps
from rest_framework import serializers
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView

from .permissions import IsAdmin
from .support_models import SupportContact, SupportTicket, SupportMessage

TOPICS = ["Account", "Business registration", "Shopping", "Jobs", "Property",
          "Fraud or fake listing", "Technical issue", "Feedback", "Other"]
STATES = ["Open", "In progress", "Waiting for customer", "Resolved", "Closed"]
PRIORITIES = ["Low", "Normal", "High", "Urgent"]
CONTACT = dict(phone="+918580110253", whatsapp="+918580110253", email="omkar8102003@gmail.com")


def agents():
    return get_user_model().objects.filter(is_active=True, role="admin", is_staff=True)


class ContactInput(serializers.Serializer):
    phone = serializers.RegexField(r"^\+[1-9][0-9]{7,14}$")
    whatsapp = serializers.RegexField(r"^\+[1-9][0-9]{7,14}$")
    email = serializers.EmailField(max_length=254)


class Contacts(APIView):
    def get_permissions(self):
        return [IsAdmin()] if self.request.method == "PUT" else [AllowAny()]

    def get(self, request):
        contact = SupportContact.objects.filter(pk=1).first()
        return Response(dict(ContactInput(contact or CONTACT).data, topics=TOPICS))

    def put(self, request):
        data = ContactInput(data=request.data)
        data.is_valid(raise_exception=True)
        SupportContact.objects.update_or_create(pk=1, defaults=data.validated_data)
        return self.get(request)


class MessageInput(serializers.Serializer):
    text = serializers.CharField(max_length=4000)
    screenshot = serializers.FileField(required=False)

    def validate_screenshot(self, file):
        if file.size > 2 * 1024 * 1024:
            raise serializers.ValidationError("Maximum screenshot size is 2 MB.")
        try:
            with Image.open(file, formats=["JPEG", "PNG", "WEBP"]) as img:
                if img.width * img.height > 12000000:
                    raise ValueError()
                img.thumbnail((1600, 1600))
                clean = ImageOps.exif_transpose(img).convert("RGB")
                clean.info.clear()
                output = BytesIO()
                clean.save(output, format="JPEG", quality=82)
                return output.getvalue()
        except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
            raise serializers.ValidationError("Use a valid JPG, PNG or WebP up to 12 megapixels.")


class CreateInput(MessageInput):
    topic = serializers.ChoiceField(choices=TOPICS)
    subject = serializers.CharField(max_length=120)


class AdminInput(serializers.Serializer):
    status = serializers.ChoiceField(choices=STATES, required=False)
    priority = serializers.ChoiceField(choices=PRIORITIES, required=False)
    agent = serializers.PrimaryKeyRelatedField(queryset=agents(), allow_null=True, required=False)


class Summary(serializers.ModelSerializer):
    class Meta:
        model = SupportTicket
        fields = ("id", "topic", "subject", "status", "priority", "created", "updated")


class Message(serializers.ModelSerializer):
    screenshot = serializers.BooleanField(source="has_image", read_only=True)

    class Meta:
        model = SupportMessage
        fields = ("id", "staff", "text", "created", "screenshot")


class WriteLimit(UserRateThrottle):
    scope = "support_write"
    rate = "40/hour"


class Inbox(APIView):
    permission_classes = [IsAuthenticated]

    def get_throttles(self):
        return [WriteLimit()] if self.request.method in ("POST", "PATCH") else []

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        self.staff = IsAdmin().has_permission(request, self)
        self.tickets = SupportTicket.objects.all()
        if not self.staff:
            self.tickets = self.tickets.filter(customer=request.user)

    def finalize_response(self, *args, **kwargs):
        response = super().finalize_response(*args, **kwargs)
        response["Cache-Control"] = "private, no-store"
        return response

    def get(self, request):
        qs = self.tickets
        counts = dict(qs.values_list("status").annotate(n=Count("pk")))
        status = request.query_params.get("status")
        if status:
            qs = qs.filter(status=status)
        query = request.query_params.get("q", "").strip()[:120]
        if query:
            match = Q(subject__icontains=query)
            code = query.upper().removeprefix("LS-").replace("-", "")
            if code and all(c in "0123456789ABCDEF" for c in code):
                match |= Q(id__istartswith=code.lower())
            qs = qs.filter(match)
        try:
            start = max(0, min(1000000, int(request.query_params.get("offset", 0))))
        except ValueError:
            start = 0
        rows = list(qs.order_by("-updated", "pk")[start:start+21])
        data = dict(items=Summary(rows[:20], many=True).data, more=len(rows)>20,
                    counts=counts, statuses=STATES, priorities=PRIORITIES)
        if self.staff:
            data["agents"] = list(agents().values("id", "name", "email"))
        return Response(data)

    @transaction.atomic
    def post(self, request):
        if self.staff:
            return Response({"detail": "Use the staff inbox to reply."}, status=403)
        form = CreateInput(data=request.data)
        form.is_valid(raise_exception=True)
        values = dict(form.validated_data)
        ticket = SupportTicket.objects.create(customer=request.user,
            subject=values.pop("subject"), topic=values.pop("topic"))
        SupportMessage.objects.create(ticket=ticket, **values)
        return Response(Summary(ticket).data, status=201)


class Thread(Inbox):
    def get(self, request, pk):
        ticket = get_object_or_404(self.tickets, pk=pk)
        data = Summary(ticket).data
        messages = ticket.messages.defer("screenshot").annotate(
            has_image=Case(When(screenshot__isnull=False, then=Value(True)), default=Value(False))
        ).order_by("id")
        data["messages"] = Message(messages, many=True).data
        if self.staff:
            data.update(agent=ticket.agent_id, customer=ticket.customer.email)
        return Response(data)

    @transaction.atomic
    def post(self, request, pk):
        ticket = get_object_or_404(self.tickets.select_for_update(), pk=pk)
        if ticket.status in STATES[-2:]:
            return Response({"detail": "Reopen the ticket first."}, status=409)
        form = MessageInput(data=request.data)
        form.is_valid(raise_exception=True)
        SupportMessage.objects.create(ticket=ticket, staff=self.staff, **form.validated_data)
        ticket.status = "Waiting for customer" if self.staff else "Open"
        ticket.save()
        return Response(Summary(ticket).data)

    @transaction.atomic
    def patch(self, request, pk):
        ticket = get_object_or_404(self.tickets.select_for_update(), pk=pk)
        if self.staff:
            form = AdminInput(data=request.data)
            form.is_valid(raise_exception=True)
            for key, value in form.validated_data.items():
                setattr(ticket, key, value)
        elif request.data == {"status": "Open"} and ticket.status in STATES[-2:]:
            ticket.status = "Open"
        else:
            return Response({"detail": "Only resolved or closed tickets can be reopened."}, status=403)
        ticket.save()
        return Response(Summary(ticket).data)


class Screenshot(Inbox):
    http_method_names = ["get", "head", "options"]

    def get(self, request, pk, message_id):
        from django.http import HttpResponse
        ticket = get_object_or_404(self.tickets, pk=pk)
        msg = get_object_or_404(ticket.messages, pk=message_id, screenshot__isnull=False)
        return HttpResponse(bytes(msg.screenshot), content_type="image/jpeg")


urlpatterns = [
    path("contacts/", Contacts.as_view()),
    path("tickets/", Inbox.as_view()),
    path("tickets/<uuid:pk>/", Thread.as_view()),
    path("tickets/<uuid:pk>/images/<int:message_id>/", Screenshot.as_view()),
]
