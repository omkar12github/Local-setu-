from django.urls import path

from .account_views import (
    AccountListView,
    AccountStatsView,
    AccountActionView,
    AccountAuditListView,
)


urlpatterns = [

    path(
        "",
        AccountListView.as_view(),
        name="managed-accounts"
    ),

    path(
        "stats/",
        AccountStatsView.as_view(),
        name="account-statistics"
    ),

    path(
        "logs/",
        AccountAuditListView.as_view(),
        name="account-audit-logs"
    ),

    path(
        "<int:pk>/action/",
        AccountActionView.as_view(),
        name="account-action"
    ),

]