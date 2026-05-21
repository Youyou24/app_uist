"""
Middleware Audit - Traçage des requêtes API
Enregistre: méthode, path, user, IP, status, durée
"""

import time
import logging

logger = logging.getLogger('apps.audit')


class AuditLogMiddleware:
    """
    Middleware léger pour tracer les requêtes API
    Enregistre dans les logs (à étendre avec modèle DB si besoin)
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        start_time = time.time()

        response = self.get_response(request)

        # Logger uniquement les appels API
        if request.path.startswith('/api/'):
            duration_ms = round((time.time() - start_time) * 1000, 2)
            user = getattr(request, 'user', None)
            user_info = f"{user.matricule}({user.role})" if user and user.is_authenticated else 'anonymous'
            ip = self._get_client_ip(request)

            logger.info(
                f"{request.method} {request.path} | "
                f"user={user_info} | ip={ip} | "
                f"status={response.status_code} | {duration_ms}ms"
            )

        return response

    def _get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0].strip()
        return request.META.get('REMOTE_ADDR', '')
