"""
Permissions hiérarchiques UIST-2ITS
Source: stories-completes.md Section 5.2 (Matrice de permissions)

Hiérarchie:
0. SUPER_ADMIN: Tout (infrastructure)
1. DG: Multi-campus lecture + filières
2. DIRECTEUR: Son campus complet
3. SCOLARITE/COMPTABILITE/COMMUNICATION/RH: Pôle opérationnel
4. ENSEIGNANT: Ses cours uniquement
5. ETUDIANT: Ses données uniquement
6. PARENT: Ses enfants liés uniquement
"""

from rest_framework import permissions


class BaseRolePermission(permissions.BasePermission):
    """Classe de base pour permissions par rôle.

    SUPER_ADMIN bénéficie d'un bypass global (doc : "SUPER_ADMIN: Tout").
    """

    allowed_roles = []

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        # Bypass Super Admin : accès total à tous les endpoints protégés par rôle
        if request.user.role == 'SUPER_ADMIN':
            return True
        return request.user.role in self.allowed_roles


# ============================================
# PERMISSIONS PAR RÔLE
# ============================================

class IsSuperAdmin(BaseRolePermission):
    """Super Admin uniquement (infrastructure)"""
    allowed_roles = ['SUPER_ADMIN']


class IsDG(BaseRolePermission):
    """Directeur Général (multi-campus)"""
    allowed_roles = ['DG']


class IsSuperAdminOrDG(BaseRolePermission):
    """Super Admin ou Directeur Général (gestion campus, filières globales)"""
    allowed_roles = ['SUPER_ADMIN', 'DG']


class IsDirecteur(BaseRolePermission):
    """Directeur d'Établissement (son campus)"""
    allowed_roles = ['DIRECTEUR']


class IsScolarite(BaseRolePermission):
    """Scolarité"""
    allowed_roles = ['SCOLARITE']


class IsComptabilite(BaseRolePermission):
    """Comptabilité"""
    allowed_roles = ['COMPTABILITE']


class IsEnseignant(BaseRolePermission):
    """Enseignant"""
    allowed_roles = ['ENSEIGNANT']


class IsEtudiant(BaseRolePermission):
    """Étudiant"""
    allowed_roles = ['ETUDIANT']


class IsParent(BaseRolePermission):
    """Parent/Tuteur"""
    allowed_roles = ['PARENT']


# ============================================
# PERMISSIONS COMBINÉES
# ============================================

class IsAdministratif(BaseRolePermission):
    """Tous les rôles administratifs"""
    allowed_roles = [
        'SUPER_ADMIN', 'DG', 'DIRECTEUR',
        'SCOLARITE', 'COMPTABILITE', 'COMMUNICATION', 'RH'
    ]


class IsGestionNotes(permissions.BasePermission):
    """Peut saisir/modifier notes: Scolarité, Enseignant, Directeur"""
    def has_permission(self, request, view):
        return request.user.role in ['SCOLARITE', 'ENSEIGNANT', 'DIRECTEUR']


class IsValidationNotes(permissions.BasePermission):
    """Peut valider notes: Directeur UNIQUEMENT"""
    def has_permission(self, request, view):
        return request.user.role == 'DIRECTEUR'


class IsGestionEDT(permissions.BasePermission):
    """Peut gérer l'EDT campus: Directeur ou Scolarité"""
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role in ['DIRECTEUR', 'SCOLARITE']
        )


# ============================================
# PERMISSIONS AVEC VÉRIFICATION CAMPUS
# ============================================

class CampusPermission(permissions.BasePermission):
    """
    Permission avec vérification du périmètre campus
    DG et Super Admin bypass, autres doivent avoir le même campus
    """
    
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        
        # DG et Super Admin: accès global
        if user.role in ['SUPER_ADMIN', 'DG']:
            return True
        
        # Vérifier que l'utilisateur a un campus
        if not user.campus:
            return False
        
        return True
    
    def has_object_permission(self, request, view, obj):
        user = request.user
        
        # DG et Super Admin: accès global
        if user.role in ['SUPER_ADMIN', 'DG']:
            return True
        
        # Vérifier que l'objet a un attribut campus
        if hasattr(obj, 'campus'):
            return obj.campus == user.campus
        
        if hasattr(obj, 'utilisateur'):
            return obj.utilisateur.campus == user.campus
        
        return False


class IsDirecteurOrReadOnly(CampusPermission):
    """
    Directeur peut tout, autres lecture seulement
    """
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        
        # Lecture: tous
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Écriture: Directeur uniquement (avec vérification campus)
        return request.user.role == 'DIRECTEUR'


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Propriétaire de l'objet ou admin
    """
    def has_object_permission(self, request, view, obj):
        user = request.user
        
        # Admins
        if user.role in ['SUPER_ADMIN', 'DG', 'DIRECTEUR']:
            return True
        
        # Propriétaire
        if hasattr(obj, 'utilisateur'):
            return obj.utilisateur == user
        if hasattr(obj, 'user'):
            return obj.user == user
        if hasattr(obj, 'owner'):
            return obj.owner == user
        
        return obj == user


class IsEtudiantOwner(permissions.BasePermission):
    """
    Étudiant ne voit que ses propres données
    """
    def has_object_permission(self, request, view, obj):
        user = request.user
        
        if not user.is_etudiant:
            return False
        
        # Vérifier si l'objet appartient à l'étudiant
        if hasattr(obj, 'utilisateur'):
            return obj.utilisateur == user
        if hasattr(obj, 'etudiant'):
            return obj.etudiant.utilisateur == user
        
        return False


class IsParentOfEtudiant(permissions.BasePermission):
    """
    Parent ne voit que ses enfants liés
    """
    def has_permission(self, request, view):
        return request.user.is_parent
    
    def has_object_permission(self, request, view, obj):
        user = request.user
        
        if not user.is_parent:
            return False
        
        # Vérifier si parent lié à cet étudiant
        etudiant = None
        if hasattr(obj, 'etudiant'):
            etudiant = obj.etudiant
        elif hasattr(obj, 'utilisateur') and obj.utilisateur.is_etudiant:
            etudiant = obj.utilisateur.profile_etudiant
        
        if etudiant:
            from .models import LienParentEtudiant
            return LienParentEtudiant.objects.filter(
                parent=user,
                etudiant=etudiant,
                est_actif=True
            ).exists()
        
        return False
