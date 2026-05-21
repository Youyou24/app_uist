from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import FiliereViewSet, NiveauEtudeViewSet

router = DefaultRouter()
router.register(r'filieres', FiliereViewSet, basename='filiere')
router.register(r'niveaux', NiveauEtudeViewSet, basename='niveau-etude')

urlpatterns = [
    path('', include(router.urls)),
]
