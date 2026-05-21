from django.contrib import admin
from .models import Document, Telechargement

@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ['titre', 'type_document', 'filiere', 'niveau', 'acces', 'nb_telechargements', 'est_publie']
    list_filter = ['type_document', 'acces', 'est_publie', 'filiere']

@admin.register(Telechargement)
class TelechargementAdmin(admin.ModelAdmin):
    list_display = ['document', 'utilisateur', 'date_telechargement']
    readonly_fields = ['date_telechargement']
