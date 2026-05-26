from rest_framework import serializers
from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    utilisateur_matricule = serializers.CharField(source='utilisateur.matricule', read_only=True)
    utilisateur_nom = serializers.CharField(source='utilisateur.get_full_name', read_only=True)
    utilisateur_role = serializers.CharField(source='utilisateur.role', read_only=True)
    action_display = serializers.CharField(source='get_action_display', read_only=True)

    class Meta:
        model = AuditLog
        fields = [
            'id', 'utilisateur', 'utilisateur_matricule', 'utilisateur_nom', 'utilisateur_role',
            'ip_address', 'action', 'action_display',
            'modele', 'objet_id', 'description',
            'donnees_avant', 'donnees_apres', 'timestamp'
        ]
        read_only_fields = ['timestamp']
