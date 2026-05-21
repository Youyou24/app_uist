from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import EmploiDuTempsViewSet, DisponibiliteEnseignantViewSet

router = DefaultRouter()
router.register(r'edt', EmploiDuTempsViewSet, basename='edt')
router.register(r'disponibilites', DisponibiliteEnseignantViewSet, basename='disponibilite')

urlpatterns = [path('', include(router.urls))]
