from django.urls import path

from apps.accounts.views import MeProfileView

urlpatterns = [
    path("me/", MeProfileView.as_view(), name="users-me"),
]
