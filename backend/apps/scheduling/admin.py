from django.contrib import admin
from .models import EmploiDuTemps, DisponibiliteEnseignant

@admin.register(EmploiDuTemps)
class EmploiDuTempsAdmin(admin.ModelAdmin):
    list_display = ['ecue', 'jour', 'heure_debut', 'heure_fin', 'type_cours', 'salle', 'enseignant']
    list_filter = ['jour', 'type_cours', 'annee_academique']

@admin.register(DisponibiliteEnseignant)
class DisponibiliteEnseignantAdmin(admin.ModelAdmin):
    list_display = ['enseignant', 'jour', 'heure_debut', 'heure_fin', 'type_disponibilite']
    list_filter = ['jour', 'type_disponibilite']
