"""
URLs Credits
/api/v1/credits/dossiers/
/api/v1/credits/capitalises/
/api/v1/credits/dettes/
/api/v1/credits/inscriptions/
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    DossierAcademiqueViewSet, CreditCapitaliseViewSet,
    DettePedagogiqueViewSet, InscriptionViewSet, FicheInscriptionViewSet
)

router = DefaultRouter()
router.register(r'dossiers', DossierAcademiqueViewSet, basename='dossier-academique')
router.register(r'capitalises', CreditCapitaliseViewSet, basename='credit-capitalise')
router.register(r'dettes', DettePedagogiqueViewSet, basename='dette-pedagogique')
router.register(r'inscriptions', InscriptionViewSet, basename='inscription')
router.register(r'fiches', FicheInscriptionViewSet, basename='fiche-inscription')

urlpatterns = [
    path('', include(router.urls)),
]
