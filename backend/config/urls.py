"""
URLs Configuration - UIST-2ITS
Structure: /api/v1/ pour toutes les APIs
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView

urlpatterns = [
    # Admin Django
    path('admin/', admin.site.urls),
    
    # Documentation API
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/swagger/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/docs/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='docs-root'),
    
    # API v1 - Apps UIST-2ITS
    path('api/v1/auth/', include('apps.users.urls')),
    path('api/v1/core/', include('apps.core.urls')),
    path('api/v1/maquettes/', include('apps.maquettes.urls')),
    path('api/v1/credits/', include('apps.credits.urls')),
    path('api/v1/academic/', include('apps.academic.urls')),
    path('api/v1/notes/', include('apps.notes.urls')),
    path('api/v1/scheduling/', include('apps.scheduling.urls')),
    path('api/v1/finance/', include('apps.finance.urls')),
    path('api/v1/reporting/', include('apps.reporting.urls')),
    path('api/v1/library/', include('apps.library.urls')),
    path('api/v1/notifications/', include('apps.notifications.urls')),
    path('api/v1/audit/', include('apps.audit.urls')),
]

# Servir fichiers media en développement
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
