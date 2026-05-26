"""
Middleware Audit - Traçage des requêtes API
Enregistre en DB les actions modifiantes + login/logout.
Les GET ne sont pas persistés (volume) — seulement logs fichier.
"""

import logging
import time

logger = logging.getLogger('apps.audit')


# Méthode HTTP -> action AuditLog
METHOD_TO_ACTION = {
    'POST': 'CREATE',
    'PUT': 'UPDATE',
    'PATCH': 'UPDATE',
    'DELETE': 'DELETE',
}


def _modele_from_path(path: str) -> tuple[str, str]:
    """
    Extrait (modele, objet_id) à partir du chemin API.
    /api/v1/finance/paiements/abc-123/   -> ('paiements', 'abc-123')
    /api/v1/finance/paiements/           -> ('paiements', '')
    /api/v1/auth/login/                  -> ('auth', '')
    """
    parts = [p for p in path.strip('/').split('/') if p]
    # On saute "api" et "v1" si présents
    if parts and parts[0] == 'api':
        parts = parts[1:]
    if parts and parts[0].startswith('v'):
        parts = parts[1:]
    # parts = ['finance', 'paiements', 'abc-123', ...]
    if len(parts) >= 2:
        modele = parts[1]
        objet_id = parts[2] if len(parts) >= 3 and parts[2] not in ('', 'list') else ''
        return modele, objet_id
    return (parts[0] if parts else 'unknown'), ''


class AuditLogMiddleware:
    """
    Persiste les actions modifiantes (POST/PUT/PATCH/DELETE) en base.
    Loggue aussi en fichier toutes les requêtes API.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        start_time = time.time()
        response = self.get_response(request)

        if not request.path.startswith('/api/'):
            return response

        duration_ms = round((time.time() - start_time) * 1000, 2)
        user = getattr(request, 'user', None)
        is_auth = bool(user and user.is_authenticated)
        user_label = f"{user.matricule}({user.role})" if is_auth else 'anonymous'
        ip = self._get_client_ip(request)

        # Log fichier (toujours)
        logger.info(
            f"{request.method} {request.path} | "
            f"user={user_label} | ip={ip} | "
            f"status={response.status_code} | {duration_ms}ms"
        )

        # Persistance DB : mutations réussies + login/logout
        if self._should_persist(request, response, is_auth):
            self._persist(request, response, user, ip, duration_ms)

        return response

    def _should_persist(self, request, response, is_auth: bool) -> bool:
        # On ne loggue rien si l'action a échoué côté serveur ou validation
        if response.status_code >= 400:
            return False

        # Connexion / déconnexion : on accepte même anonyme (login = anonymous au début)
        path = request.path
        if 'login' in path or 'logout' in path or 'token' in path:
            return True

        # Mutations : besoin d'un user authentifié
        if not is_auth:
            return False

        return request.method in METHOD_TO_ACTION

    def _persist(self, request, response, user, ip, duration_ms: float):
        from .models import AuditLog

        path = request.path
        method = request.method

        # Détermine l'action
        if 'login' in path or 'token/refresh' in path or 'token/' in path:
            action = 'LOGIN'
        elif 'logout' in path:
            action = 'LOGOUT'
        else:
            action = METHOD_TO_ACTION.get(method, 'UPDATE')

        modele, objet_id = _modele_from_path(path)
        description = f"{method} {path} → {response.status_code} ({duration_ms}ms)"

        try:
            AuditLog.objects.create(
                utilisateur=user if user and user.is_authenticated else None,
                ip_address=ip if ip else None,
                user_agent=request.META.get('HTTP_USER_AGENT', '')[:300],
                action=action,
                modele=modele,
                objet_id=objet_id,
                description=description,
            )
        except Exception:
            # Ne JAMAIS casser la requête utilisateur à cause d'un log audit
            logger.exception('Echec persistance AuditLog')

    def _get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0].strip()
        return request.META.get('REMOTE_ADDR', '')
