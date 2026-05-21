from django.contrib import admin
from .models import Campus, AnneeAcademique, Salle


@admin.register(Campus)
class CampusAdmin(admin.ModelAdmin):
    list_display = ['code', 'nom', 'ville', 'directeur', 'est_actif', 'date_creation']
    list_filter = ['est_actif', 'ville']
    search_fields = ['code', 'nom', 'ville']
    readonly_fields = ['date_creation', 'date_modification']
    fieldsets = (
        ('Identification', {
            'fields': ('code', 'nom', 'ville')
        }),
        ('Contact', {
            'fields': ('adresse', 'telephone', 'email_contact')
        }),
        ('Direction', {
            'fields': ('directeur',)
        }),
        ('Média', {
            'fields': ('logo',)
        }),
        ('Configuration', {
            'fields': ('config_locale', 'est_actif')
        }),
        ('Métadonnées', {
            'fields': ('date_creation', 'date_modification', 'cree_par'),
            'classes': ('collapse',)
        }),
    )


@admin.register(AnneeAcademique)
class AnneeAcademiqueAdmin(admin.ModelAdmin):
    list_display = ['libelle', 'campus', 'semestre_actuel', 'est_active', 'est_cloturee', 'date_debut']
    list_filter = ['est_active', 'est_cloturee', 'semestre_actuel', 'campus']
    search_fields = ['libelle', 'campus__nom']
    readonly_fields = ['date_creation']
    fieldsets = (
        ('Identification', {
            'fields': ('campus', 'libelle')
        }),
        ('Période', {
            'fields': ('date_debut', 'date_fin', 'semestre_actuel')
        }),
        ('État', {
            'fields': ('est_active', 'est_cloturee')
        }),
        ('Métadonnées', {
            'fields': ('date_creation', 'cree_par'),
            'classes': ('collapse',)
        }),
    )


@admin.register(Salle)
class SalleAdmin(admin.ModelAdmin):
    list_display = ['code_salle', 'nom_salle', 'campus', 'type_salle', 'capacite', 'est_active']
    list_filter = ['type_salle', 'est_active', 'campus']
    search_fields = ['code_salle', 'nom_salle', 'batiment']
