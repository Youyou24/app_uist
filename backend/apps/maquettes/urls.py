"""
URLs Maquettes
/api/v1/maquettes/institutionnelles/
/api/v1/maquettes/institutionnelles/{id}/ues/
/api/v1/maquettes/institutionnelles/{id}/ues/{ue_id}/ecues/
/api/v1/maquettes/campus/
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_nested import routers as nested_routers

from .views import (
    MaquetteInstitutionnelleViewSet, UEMaquetteViewSet, ECUEMaquetteViewSet,
    MaquetteCampusViewSet
)

router = DefaultRouter()
router.register(r'institutionnelles', MaquetteInstitutionnelleViewSet, basename='maquette-institutionnelle')
router.register(r'campus', MaquetteCampusViewSet, basename='maquette-campus')

# Routes imbriquées: /institutionnelles/{id}/ues/
maquette_router = nested_routers.NestedDefaultRouter(router, r'institutionnelles', lookup='maquette')
maquette_router.register(r'ues', UEMaquetteViewSet, basename='ue-maquette')

# Routes imbriquées: /institutionnelles/{id}/ues/{ue_id}/ecues/
ue_router = nested_routers.NestedDefaultRouter(maquette_router, r'ues', lookup='ue')
ue_router.register(r'ecues', ECUEMaquetteViewSet, basename='ecue-maquette')

urlpatterns = [
    path('', include(router.urls)),
    path('', include(maquette_router.urls)),
    path('', include(ue_router.urls)),
]
