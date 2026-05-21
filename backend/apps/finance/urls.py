from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    FraisScolariteViewSet, DossierFinancierViewSet, PaiementViewSet, DepenseViewSet,
)

router = DefaultRouter()
router.register(r'frais', FraisScolariteViewSet, basename='frais-scolarite')
router.register(r'dossiers', DossierFinancierViewSet, basename='dossier-financier')
router.register(r'paiements', PaiementViewSet, basename='paiement')
router.register(r'depenses', DepenseViewSet, basename='depense')

urlpatterns = [path('', include(router.urls))]
