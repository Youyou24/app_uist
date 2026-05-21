"""
URLs Core - Campus, AnneeAcademique, Salle
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import CampusViewSet, AnneeAcademiqueViewSet, SalleViewSet

router = DefaultRouter()
router.register(r'campus', CampusViewSet, basename='campus')
router.register(r'annees-academiques', AnneeAcademiqueViewSet, basename='annee-academique')
router.register(r'salles', SalleViewSet, basename='salle')

urlpatterns = [
    path('', include(router.urls)),
]
