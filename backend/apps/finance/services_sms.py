"""
Hook SMS — envoi de notifications SMS aux parents lors d'un paiement.

Stratégie :
- Si `settings.SMS_PROVIDER` n'est pas configuré, on log simplement le message
  (utile en dev/local : on voit ce qui aurait été envoyé sans payer le SMS).
- Si configuré, on appelle le provider correspondant (Twilio, Orange SMS, etc.).

Pour brancher un vrai provider :
1. Ajouter dans settings.py :
       SMS_PROVIDER = 'twilio'  # ou 'orange'
       TWILIO_ACCOUNT_SID = '...'
       TWILIO_AUTH_TOKEN = '...'
       TWILIO_FROM_NUMBER = '+225...'
2. `pip install twilio` (ou client du provider).
3. Implémenter la branche dans `_envoyer_via_provider`.
"""

import logging
from typing import Optional

from django.conf import settings

logger = logging.getLogger(__name__)


def envoyer_sms_paiement(destinataire: str, message: str, paiement=None) -> bool:
    """
    Envoie un SMS au numéro `destinataire`. Renvoie True si "considéré envoyé"
    (le provider a accepté la requête), False sinon.

    En l'absence de provider configuré, le message est simplement loggé.
    """
    destinataire = (destinataire or '').strip()
    if not destinataire:
        return False

    provider = getattr(settings, 'SMS_PROVIDER', None)
    if not provider:
        # Mode dev : pas de provider, on log l'intention d'envoi
        logger.info("[SMS DRY-RUN] vers %s : %s", destinataire, message)
        return True

    try:
        return _envoyer_via_provider(provider, destinataire, message, paiement)
    except Exception as exc:
        logger.warning("Échec envoi SMS à %s via %s : %s", destinataire, provider, exc)
        return False


def _envoyer_via_provider(provider: str, destinataire: str, message: str,
                          paiement=None) -> bool:
    """
    Implémentation par provider. À étendre selon le service utilisé.
    """
    provider = provider.lower()

    if provider == 'twilio':
        # pip install twilio
        from twilio.rest import Client  # type: ignore
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        client.messages.create(
            body=message,
            from_=settings.TWILIO_FROM_NUMBER,
            to=destinataire,
        )
        return True

    if provider == 'orange':
        # Placeholder : à implémenter avec l'API Orange SMS Côte d'Ivoire.
        # Endpoint type : https://api.orange.com/smsmessaging/v1/outbound/...
        logger.info("[SMS Orange — TODO provider] vers %s : %s", destinataire, message)
        return True

    logger.warning("Provider SMS inconnu : %s", provider)
    return False


def telephone_parent_pour(paiement) -> Optional[str]:
    """Helper : trouve un numéro joignable pour notifier le(s) parent(s) d'un paiement."""
    from apps.users.models import LienParentEtudiant
    etudiant = paiement.dossier_financier.etudiant
    lien = (
        LienParentEtudiant.objects
        .filter(etudiant=etudiant, est_actif=True, parent__est_actif=True)
        .select_related('parent')
        .first()
    )
    if not lien:
        return None
    return (lien.contact or lien.parent.telephone or '').strip() or None
