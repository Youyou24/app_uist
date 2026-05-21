from django.contrib import admin
from .models import Bulletin, PVJury

@admin.register(Bulletin)
class BulletinAdmin(admin.ModelAdmin):
    list_display = ['etudiant', 'semestre', 'moyenne', 'credits_acquis', 'mention', 'statut']
    list_filter = ['statut', 'semestre']
    readonly_fields = ['date_generation', 'date_publication']

@admin.register(PVJury)
class PVJuryAdmin(admin.ModelAdmin):
    list_display = ['campus', 'annee_academique', 'semestre', 'nb_etudiants', 'nb_admis', 'statut']
    list_filter = ['statut', 'semestre', 'campus']
    readonly_fields = ['date_generation']
