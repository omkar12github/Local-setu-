import uuid

from django.conf import settings
from django.db import models


class SupportContact(models.Model):
    phone = models.CharField(max_length=16)
    whatsapp = models.CharField(max_length=16)
    email = models.EmailField()


class SupportTicket(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    subject = models.CharField(max_length=120)
    topic = models.CharField(max_length=40)
    status = models.CharField(max_length=24, default="Open", db_index=True)
    priority = models.CharField(max_length=10, default="Normal")
    agent = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="assigned_tickets",
                              null=True, on_delete=models.SET_NULL)
    created = models.DateTimeField(auto_now_add=True)
    updated = models.DateTimeField(auto_now=True, db_index=True)


class SupportMessage(models.Model):
    ticket = models.ForeignKey(SupportTicket, related_name="messages", on_delete=models.CASCADE)
    staff = models.BooleanField(default=False)
    text = models.TextField()
    screenshot = models.BinaryField(null=True)
    created = models.DateTimeField(auto_now_add=True)
