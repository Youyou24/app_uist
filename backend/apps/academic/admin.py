from django.contrib import admin
from .models import Filiere

@admin.register(Filiere)
class FiliereAdmin(admin.ModelAdmin):
    list_display = ['code', 'nom', 'grade', 'est_active']
    list_filter = ['grade', 'est_active']
