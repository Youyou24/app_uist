from django.contrib import admin
from .models import (
    MaquetteInstitutionnelle, UEMaquette, ECUEMaquette,
    MaquetteCampus, UE, ECUE
)

@admin.register(MaquetteInstitutionnelle)
class MaquetteInstitutionnelleAdmin(admin.ModelAdmin):
    list_display = ['code', 'filiere', 'niveau', 'statut', 'creee_par', 'date_creation']
    list_filter = ['statut', 'filiere', 'grade']

@admin.register(UEMaquette)
class UEMaquetteAdmin(admin.ModelAdmin):
    list_display = ['code_ue', 'intitule', 'maquette', 'semestre', 'credits']
    list_filter = ['semestre']

@admin.register(ECUEMaquette)
class ECUEMaquetteAdmin(admin.ModelAdmin):
    list_display = ['code_ecue', 'intitule', 'ue_maquette', 'credits']

@admin.register(MaquetteCampus)
class MaquetteCampusAdmin(admin.ModelAdmin):
    list_display = ['campus', 'maquette_institutionnelle', 'annee_academique', 'statut']
    list_filter = ['statut', 'campus']

@admin.register(UE)
class UEAdmin(admin.ModelAdmin):
    list_display = ['ue_maquette', 'maquette_campus', 'credits', 'enseignant_responsable']

@admin.register(ECUE)
class ECUEAdmin(admin.ModelAdmin):
    list_display = ['ecue_maquette', 'ue', 'credits', 'enseignant']
