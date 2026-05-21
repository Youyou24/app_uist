"""
Serializers Core - Campus, AnneeAcademique, Salle
"""

from rest_framework import serializers
from .models import Campus, AnneeAcademique, Salle


class CampusSerializer(serializers.ModelSerializer):
    """Serializer complet pour Campus"""
    directeur_nom = serializers.CharField(source='directeur.get_full_name', read_only=True)
    
    class Meta:
        model = Campus
        fields = [
            'id', 'code', 'nom', 'ville', 'adresse',
            'telephone', 'email_contact', 'directeur', 'directeur_nom',
            'logo', 'est_actif', 'config_locale',
            'date_creation', 'date_modification'
        ]
        read_only_fields = ['date_creation', 'date_modification']


class CampusListSerializer(serializers.ModelSerializer):
    """Serializer léger pour listes"""
    class Meta:
        model = Campus
        fields = ['id', 'code', 'nom', 'ville', 'est_actif']


class AnneeAcademiqueSerializer(serializers.ModelSerializer):
    """Serializer complet pour Année Académique"""
    campus_nom = serializers.CharField(source='campus.nom', read_only=True)
    
    class Meta:
        model = AnneeAcademique
        fields = [
            'id', 'campus', 'campus_nom', 'libelle',
            'date_debut', 'date_fin', 'semestre_actuel',
            'est_active', 'est_cloturee', 'date_creation'
        ]
        read_only_fields = ['date_creation']


class SalleSerializer(serializers.ModelSerializer):
    """Serializer complet pour Salle"""
    campus_nom = serializers.CharField(source='campus.nom', read_only=True)
    
    class Meta:
        model = Salle
        fields = [
            'id', 'campus', 'campus_nom', 'code_salle', 'nom_salle',
            'batiment', 'capacite', 'type_salle', 'equipements',
            'est_active', 'date_creation'
        ]
        read_only_fields = ['date_creation']
