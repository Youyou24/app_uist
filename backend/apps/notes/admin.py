from django.contrib import admin
from .models import Note

@admin.register(Note)
class NoteAdmin(admin.ModelAdmin):
    list_display = ['etudiant', 'ecue', 'valeur', 'type_evaluation', 'statut', 'date_saisie']
    list_filter = ['statut', 'type_evaluation']
