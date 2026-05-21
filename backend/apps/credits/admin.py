from django.contrib import admin
from .models import DossierAcademique, CreditCapitalise, DettePedagogique, Inscription

@admin.register(DossierAcademique)
class DossierAcademiqueAdmin(admin.ModelAdmin):
    list_display = ['etudiant', 'annee_academique', 'decision', 'total_credits_valides', 'statut']
    list_filter = ['decision', 'statut', 'annee_academique']

@admin.register(CreditCapitalise)
class CreditCapitaliseAdmin(admin.ModelAdmin):
    list_display = ['etudiant', 'ecue', 'credits', 'annee_acquisition', 'note_acquisition']

@admin.register(DettePedagogique)
class DettePedagogiqueAdmin(admin.ModelAdmin):
    list_display = ['etudiant', 'ecue', 'statut', 'annee_echec']
    list_filter = ['statut']

@admin.register(Inscription)
class InscriptionAdmin(admin.ModelAdmin):
    list_display = ['etudiant', 'type_inscription', 'dossier_academique', 'date_inscription']
    list_filter = ['type_inscription']
