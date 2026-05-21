"""
WebSocket Consumer - Notifications temps réel
"""

import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async


class NotificationConsumer(AsyncWebsocketConsumer):
    """
    Consumer WebSocket pour notifications temps réel
    Chaque utilisateur connecté rejoint son groupe personnel: user_{id}
    """

    async def connect(self):
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            await self.close()
            return

        self.user_id = str(user.id)
        self.group_name = f"user_{self.user_id}"

        # Rejoindre le groupe personnel
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        # Envoyer les notifications non lues au moment de la connexion
        non_lues = await self.get_notifications_non_lues(user)
        if non_lues:
            await self.send(text_data=json.dumps({
                'type': 'notifications_initiales',
                'notifications': non_lues,
                'count': len(non_lues)
            }))

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive(self, text_data):
        """Recevoir message du client (ex: marquer comme lu)"""
        try:
            data = json.loads(text_data)
            action = data.get('action')

            if action == 'marquer_lu':
                notif_id = data.get('notification_id')
                if notif_id:
                    await self.marquer_notification_lue(notif_id)
                    await self.send(text_data=json.dumps({
                        'type': 'notification_lue',
                        'notification_id': notif_id
                    }))

            elif action == 'marquer_tout_lu':
                user = self.scope['user']
                await self.marquer_tout_lu(user)
                await self.send(text_data=json.dumps({'type': 'tout_lu'}))

        except json.JSONDecodeError:
            pass

    async def notification_message(self, event):
        """Recevoir notification depuis le channel layer et l'envoyer au client"""
        await self.send(text_data=json.dumps({
            'type': 'nouvelle_notification',
            'notification': event['notification']
        }))

    @database_sync_to_async
    def get_notifications_non_lues(self, user):
        from apps.notifications.models import Notification
        notifs = Notification.objects.filter(
            destinataire=user, est_lue=False
        ).order_by('-date_creation')[:20]
        return [
            {
                'id': str(n.id),
                'type': n.type_notification,
                'titre': n.titre,
                'message': n.message,
                'lien': n.lien,
                'date': n.date_creation.isoformat()
            }
            for n in notifs
        ]

    @database_sync_to_async
    def marquer_notification_lue(self, notif_id):
        from apps.notifications.models import Notification
        from django.utils import timezone
        Notification.objects.filter(id=notif_id).update(
            est_lue=True, date_lecture=timezone.now()
        )

    @database_sync_to_async
    def marquer_tout_lu(self, user):
        from apps.notifications.models import Notification
        from django.utils import timezone
        Notification.objects.filter(
            destinataire=user, est_lue=False
        ).update(est_lue=True, date_lecture=timezone.now())
