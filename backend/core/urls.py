from django.urls import path, include

from .views import LimitedRefreshView

from .views import (
    health_check,
    RegisterView,
    LoginView,
    ProfileView,
    LogoutView,
)


urlpatterns = [
    # PHASE 25 FESTIVAL CAMPAIGNS
    path("", include("core.campaign_urls")),

    # PHASE 26 BUSINESS PRICING
    path("", include("core.pricing_urls")),

    path("support/", include("core.support")),

    # ======================================
    # ADMIN PROPERTY MANAGEMENT
    # ======================================

    path(
        "admin/properties/",
        include("core.property_admin_urls"),
    ),


    # ======================================
    # PHASE 11 - PROPERTY MARKETPLACE
    # ======================================

    path(
        "properties/",
        include("core.property_urls"),
    ),


    # PHASE 06 - DISTRICT MANAGEMENT

    path("", include("core.district_urls")),

    # ==========================================
    # HEALTH CHECK
    # ==========================================

    path(
        "health/",
        health_check,
        name="health",
    ),


    # ==========================================
    # AUTHENTICATION
    # ==========================================

    path(
        "auth/register/",
        RegisterView.as_view(),
        name="register",
    ),

    path(
        "auth/login/",
        LoginView.as_view(),
        name="login",
    ),

    path(
        "auth/refresh/",
        LimitedRefreshView.as_view(),
        name="token_refresh",
    ),

    path(
        "auth/profile/",
        ProfileView.as_view(),
        name="profile",
    ),

    path(
        "auth/logout/",
        LogoutView.as_view(),
        name="logout",
    ),


    # ==========================================
    # BUSINESS MANAGEMENT
    # ==========================================

    path(
        "businesses/",
        include("core.business_urls"),
    ),


    # ==========================================
    # SAVED BUSINESSES
    # ==========================================

    path(
        "saved/",
        include("core.saved_urls"),
    ),


    # ==========================================
    # RATINGS AND REVIEWS
    # ==========================================

    path(
        "reviews/",
        include("core.review_urls"),
    ),


    # ==========================================
    # SHOPPING & RETAIL
    # PUBLIC + CUSTOMER + BUSINESS OWNER
    # ==========================================

    path(
        "shops/",
        include("core.shopping_urls"),
    ),


    # ==========================================
    # JOBS & EMPLOYMENT
    # PUBLIC + CUSTOMER + EMPLOYER
    # ==========================================

    path(
        "jobs/",
        include("core.job_urls"),
    ),


    # ==========================================
    # ADMIN ACCOUNT MANAGEMENT
    # ==========================================

    path(
        "admin/accounts/",
        include("core.account_urls"),
    ),


    # ==========================================
    # ADMIN REVIEW MODERATION
    # ==========================================

    path(
        "admin/reviews/",
        include("core.review_admin_urls"),
    ),


    # ==========================================
    # ADMIN SHOPPING MANAGEMENT
    # ==========================================

    path(
        "admin/shops/",
        include("core.shopping_admin_urls"),
    ),


    # ==========================================
    # ADMIN JOBS & EMPLOYMENT MANAGEMENT
    # ==========================================

    path(
        "admin/jobs/",
        include("core.job_admin_urls"),
    ),


    # ==========================================
    # ADMIN BUSINESS MANAGEMENT
    # ==========================================

    path(
        "admin/",
        include("core.admin_urls"),
    ),

]
