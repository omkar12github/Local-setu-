"""API controls for LocalSetu's loopback Nginx upstream."""
import logging
from ipaddress import ip_address

from django.utils.crypto import salted_hmac
from django.utils.cache import add_never_cache_headers
from rest_framework.throttling import ScopedRateThrottle, SimpleRateThrottle

logger = logging.getLogger("django.localsetu")


def client_ip(request):
    peer = request.META.get("REMOTE_ADDR", "")
    try:
        address = ip_address(peer)
    except ValueError:
        return "unknown"
    if address.is_loopback:
        # Nginx must append its observed peer or overwrite X-Forwarded-For.
        forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
        try:
            return str(ip_address(forwarded.rsplit(",", 1)[-1].strip()))
        except ValueError:
            pass
    return str(address)


class ClientThrottle(ScopedRateThrottle):
    def get_ident(self, request):
        return client_ip(request)


class LoginBurstThrottle(SimpleRateThrottle):
    rate = "6/min"

    def get_cache_key(self, request, view):
        email = request.data.get("email") if hasattr(request.data, "get") else None
        if not isinstance(email, str):
            return None
        identity = client_ip(request) + "|" + email.strip().lower()
        return "login-burst:" + salted_hmac(
            "localsetu.login", identity, algorithm="sha256"
        ).hexdigest()


class RefreshThrottle(SimpleRateThrottle):
    rate = "120/min"

    def get_cache_key(self, request, view):
        return "refresh:" + client_ip(request)


class ApiResponseMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if not request.path_info.startswith("/api/"):
            return response
        response.setdefault("X-Content-Type-Options", "nosniff")
        response.setdefault("Referrer-Policy", "same-origin")
        response.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        if request.path_info.startswith("/api/auth/") or request.headers.get("Authorization"):
            add_never_cache_headers(response)
        if response.status_code >= 500:
            match = getattr(request, "resolver_match", None)
            logger.error("API error status=%d route=%s", response.status_code,
                         getattr(match, "view_name", None) or "unknown")
        return response
