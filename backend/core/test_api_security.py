from unittest.mock import patch
from django.core.cache import caches
from django.http import HttpResponse
from django.test import RequestFactory, SimpleTestCase, override_settings
from rest_framework.test import APIRequestFactory
from rest_framework.request import Request
from rest_framework.parsers import JSONParser
from .api_security import ApiResponseMiddleware, LoginBurstThrottle, RefreshThrottle, client_ip


@override_settings(CACHES={"default": {
    "BACKEND": "django.core.cache.backends.locmem.LocMemCache", "LOCATION": "phase16-tests"
}})
class ApiSecurityTests(SimpleTestCase):
    def setUp(self):
        caches["default"].clear()

    def login(self, email, peer="127.0.0.1", forwarded="192.0.2.1"):
        return Request(APIRequestFactory().post(
            "/api/auth/login/", {"email": email}, format="json",
            REMOTE_ADDR=peer, HTTP_X_FORWARDED_FOR=forwarded), parsers=[JSONParser()])

    def test_source_and_window(self):
        req = self.login(" A@example.org ", forwarded="192.0.2.4, 192.0.2.1")
        self.assertEqual(client_ip(req), "192.0.2.1")
        self.assertEqual(client_ip(self.login("a", "192.0.2.8")), "192.0.2.8")
        throttle = LoginBurstThrottle()
        with patch.object(throttle, "timer", return_value=1) as clock:
            for _ in range(6):
                self.assertTrue(throttle.allow_request(req, None))
            self.assertNotIn("example.org", throttle.key)
            self.assertFalse(throttle.allow_request(self.login("a@example.org"), None))
            self.assertTrue(throttle.allow_request(self.login("b@example.org"), None))
            self.assertTrue(throttle.allow_request(self.login("a@example.org", "192.0.2.2"), None))
            clock.return_value = 62
            self.assertTrue(throttle.allow_request(req, None))

    def test_refresh(self):
        request = self.login("a")
        for _ in range(120):
            self.assertTrue(RefreshThrottle().allow_request(request, None))
        self.assertFalse(RefreshThrottle().allow_request(request, None))

    def test_headers_and_redacted_error_event(self):
        request = RequestFactory().get("/api/auth/profile/?secret=test-token")
        with self.assertLogs("django.localsetu", level="ERROR") as logs:
            response = ApiResponseMiddleware(lambda r: HttpResponse(status=503))(request)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertEqual(response["X-Content-Type-Options"], "nosniff")
        self.assertNotIn("test-token", str(logs.output))
        self.assertIn("503", str(logs.output))

    def test_public_and_authenticated_cache(self):
        middleware = ApiResponseMiddleware(lambda r: HttpResponse())
        self.assertNotIn("Cache-Control", middleware(RequestFactory().get("/api/health/")))
        request = RequestFactory().get("/api/dashboard/", HTTP_AUTHORIZATION="Bearer test")
        self.assertIn("no-store", middleware(request)["Cache-Control"])
