from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import Utilisateur, EtudiantProfile, EnseignantProfile, LienParentEtudiant


@admin.register(Utilisateur)
class UtilisateurAdmin(UserAdmin):
    list_display = [
        'matricule', 'username', 'email', 'first_name', 'last_name',
        'role', 'campus', 'est_actif', 'date_creation'
    ]
    list_filter = ['role', 'est_actif', 'campus', 'sexe', 'nationalite']
    search_fields = ['matricule', 'username', 'email', 'first_name', 'last_name']
    readonly_fields = ['date_creation', 'derniere_connexion']
    
    fieldsets = (
        (None, {'fields': ('username', 'password')}),
        ('Informations personnelles', {
            'fields': ('matricule', 'first_name', 'last_name', 'email', 'photo')
        }),
        ('Rôle et Campus', {
            'fields': ('role', 'campus')
        }),
        ('Profil', {
            'fields': ('telephone', 'date_naissance', 'lieu_naissance', 'sexe', 'nationalite', 'adresse')
        }),
        ('Permissions', {
            'fields': ('est_actif', 'email_verifie', 'is_staff', 'is_superuser', 'groups', 'user_permissions')
        }),
        ('Métadonnées', {
            'fields': ('date_creation', 'derniere_connexion', 'cree_par'),
            'classes': ('collapse',)
        }),
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('username', 'password1', 'password2', 'role', 'campus'),
        }),
    )
    
    ordering = ['matricule']


@admin.register(EtudiantProfile)
class EtudiantProfileAdmin(admin.ModelAdmin):
    list_display = ['utilisateur', 'filiere', 'niveau_actuel', 'situation', 'date_creation']
    list_filter = ['niveau_actuel', 'situation', 'filiere']
    search_fields = ['utilisateur__matricule', 'utilisateur__first_name', 'utilisateur__last_name']


@admin.register(EnseignantProfile)
class EnseignantProfileAdmin(admin.ModelAdmin):
    list_display = ['utilisateur', 'grade', 'specialite', 'type_contrat', 'heures_effectuees']
    list_filter = ['grade', 'type_contrat']
    search_fields = ['utilisateur__first_name', 'utilisateur__last_name', 'specialite']


@admin.register(LienParentEtudiant)
class LienParentEtudiantAdmin(admin.ModelAdmin):
    list_display = ['parent', 'etudiant', 'relation', 'est_actif', 'date_creation']
    list_filter = ['relation', 'est_actif']
