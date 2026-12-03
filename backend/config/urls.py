
from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse


def home(request):
    return JsonResponse({
        "success": True,
        "project": "LocalSetu",
        "message": "Welcome to LocalSetu Backend",
        "status": "Running",
        "districts": ["Palamu", "Garhwa"],
        "endpoints": {
            "admin": "/admin/",
            "health": "/api/health/"
        }
    })


urlpatterns = [
    path("", home, name="home"),
    path("admin/", admin.site.urls),
    path("api/", include("core.urls")),
]
