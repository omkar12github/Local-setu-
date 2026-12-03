from django.urls import path, include

from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    health_check,
    RegisterView,
    LoginView,
    ProfileView,
    LogoutView,
)


urlpatterns = [

    # ======================================
    # HEALTH CHECK
    # ======================================

    path(
        "health/",
        health_check,
        name="health"
    ),


    # ======================================
    # AUTHENTICATION
    # ======================================

    path(
        "auth/register/",
        RegisterView.as_view(),
        name="register"
    ),

    path(
        "auth/login/",
        LoginView.as_view(),
        name="login"
    ),

    path(
        "auth/refresh/",
        TokenRefreshView.as_view(),
        name="token_refresh"
    ),

    path(
        "auth/profile/",
        ProfileView.as_view(),
        name="profile"
    ),

    path(
        "auth/logout/",
        LogoutView.as_view(),
        name="logout"
    ),


    # ======================================
    # BUSINESS MANAGEMENT
    # ======================================

    path(
        "businesses/",
        include("core.business_urls")
    ),


    # ======================================
    # ADMIN ACCOUNT MANAGEMENT
    # ======================================

    path(
        "admin/accounts/",
        include("core.account_urls")
    ),


    # ======================================
    # ADMIN BUSINESS MANAGEMENT
    # ======================================

    path(
        "admin/",
        include("core.admin_urls")
    ),


    # ======================================
    # SAVED BUSINESS MANAGEMENT
    # STEP 20
    # ======================================

    path(
        "saved/",
        include("core.saved_urls")
    ),

]