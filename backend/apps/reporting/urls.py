from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import BulletinViewSet, PVJuryViewSet

router = DefaultRouter()
router.register(r'bulletins', BulletinViewSet, basename='bulletin')
router.register(r'pv-jury', PVJuryViewSet, basename='pv-jury')

urlpatterns = [path('', include(router.urls))]
