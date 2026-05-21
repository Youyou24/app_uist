from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import NotificationViewSet

router = DefaultRouter()
router.register(r'', NotificationViewSet, basename='notification')

urlpatterns = [
    path('', include(router.urls)),
    # URL explicite pour éviter les problèmes de conversion underscore/hyphen
    path('non-lues/', NotificationViewSet.as_view({'get': 'non_lues'}), name='notification-non-lues'),
]
