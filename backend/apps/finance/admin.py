from django.contrib import admin
from .models import FraisScolarite, DossierFinancier, Paiement

@admin.register(FraisScolarite)
class FraisScolariteAdmin(admin.ModelAdmin):
    list_display = ['filiere', 'niveau', 'annee_academique', 'montant_total', 'est_active']
    list_filter = ['est_active', 'annee_academique', 'campus']

@admin.register(DossierFinancier)
class DossierFinancierAdmin(admin.ModelAdmin):
    list_display = ['etudiant', 'annee_academique', 'montant_du', 'montant_paye', 'statut']
    list_filter = ['statut', 'annee_academique']

@admin.register(Paiement)
class PaiementAdmin(admin.ModelAdmin):
    list_display = ['numero_recu', 'dossier_financier', 'montant', 'mode_paiement', 'date_paiement']
    list_filter = ['mode_paiement']
    readonly_fields = ['numero_recu', 'date_paiement']
