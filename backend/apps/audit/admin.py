from django.contrib import admin
from .models import AuditLog

@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ['utilisateur', 'action', 'modele', 'objet_id', 'ip_address', 'timestamp']
    list_filter = ['action', 'modele']
    readonly_fields = ['timestamp', 'donnees_avant', 'donnees_apres']
    search_fields = ['utilisateur__matricule', 'modele', 'objet_id']
