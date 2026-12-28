from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase
from io import BytesIO
from PIL import Image


class SupportTests(APITestCase):
    root = "/api/support/tickets/"
    contacts = "/api/support/contacts/"

    def setUp(self):
        create = get_user_model().objects.create_user
        self.user = create(email="owner@example.org", name="Owner")
        self.other = create(email="other@example.org", name="Other", role="business")
        self.admin = create(email="staff@example.org", name="Agent", role="admin", is_staff=True)
        self.data = dict(topic="Jobs", subject="Application", text="Need help")

    def create(self):
        self.client.force_authenticate(self.user)
        buf = BytesIO()
        Image.new("RGB", (20, 20)).save(buf, "PNG")
        r = self.client.post(self.root, dict(self.data, screenshot=SimpleUploadedFile("x.png", buf.getvalue())), format="multipart")
        self.assertEqual(r.status_code, 201, r.data)
        return self.root + str(r.data["id"]) + "/"

    def test_visibility_and_images(self):
        self.assertIn(self.client.get(self.root).status_code, (401, 403))
        path = self.create()
        msg = self.client.get(path).data["messages"][0]
        image = path + "images/" + str(msg["id"]) + "/"
        self.assertEqual(self.client.get(image)["Content-Type"], "image/jpeg")
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(self.root).data["items"], [])
        self.assertEqual(self.client.get(image).status_code, 404)
        self.assertEqual(self.client.get(path).status_code, 404)
        self.assertEqual(self.client.post(path, {"text":"test"}).status_code, 404)
        self.assertEqual(self.client.patch(path, {"status":"Open"}).status_code, 404)

    def test_ticket_lifecycle(self):
        path = self.create()
        self.assertEqual(self.client.patch(path, {"priority":"Urgent"}, format="json").status_code, 403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get(self.root).data["counts"]["Open"], 1)
        self.assertEqual(self.client.patch(path, {"agent":self.user.pk}, format="json").status_code, 400)
        self.client.patch(path, {"agent":self.admin.pk,"priority":"High"}, format="json")
        self.assertEqual(self.client.get(path).data["agent"], self.admin.pk)
        self.assertEqual(self.client.post(path, {"text":"Which job?"}).data["status"], "Waiting for customer")
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.post(path, {"text":"Accountant"}).data["status"], "Open")
        self.assertNotIn("customer", self.client.get(path).data)
        self.client.force_authenticate(self.admin)
        self.client.patch(path, {"status":"Resolved"}, format="json")
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.post(path, {"text":"More"}).status_code, 409)
        self.assertEqual(self.client.patch(path, {"status":"Open"}, format="json").data["status"], "Open")

    def test_contacts_and_validation(self):
        data = dict(phone="+919999999999", whatsapp="+919999999999", email="test@example.org")
        self.assertEqual(self.client.get(self.contacts).status_code, 200)
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.put(self.contacts, data).status_code, 403)
        self.assertEqual(self.client.post(self.root, dict(self.data, screenshot=SimpleUploadedFile("file.jpg", b"fake")), format="multipart").status_code, 400)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.put(self.contacts, dict(data, phone="abc")).status_code, 400)
        self.assertEqual(self.client.put(self.contacts, data).status_code, 200)
        self.assertEqual(self.client.get(self.contacts).data["email"], data["email"])
