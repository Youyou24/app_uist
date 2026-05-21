"""
Serializers Academic - Filières
"""

from rest_framework import serializers
from .models import Filiere, NiveauEtude


class NiveauEtudeSerializer(serializers.ModelSerializer):
    code_display = serializers.CharField(source='get_code_display', read_only=True)

    class Meta:
        model = NiveauEtude
        fields = ['id', 'code', 'code_display', 'diplome', 'ordre']


class FiliereSerializer(serializers.ModelSerializer):
    grade_display = serializers.CharField(source='get_grade_display', read_only=True)
    nb_etudiants = serializers.SerializerMethodField()
    niveaux = serializers.PrimaryKeyRelatedField(many=True, queryset=NiveauEtude.objects.all())

    class Meta:
        model = Filiere
        fields = [
            'id', 'code', 'nom', 'grade', 'grade_display',
            'description', 'campus', 'niveaux',
            'est_active', 'date_creation', 'nb_etudiants'
        ]
        read_only_fields = ['date_creation']

    def get_nb_etudiants(self, obj):
        return obj.etudiants.filter(utilisateur__est_actif=True).count()


class FiliereListSerializer(serializers.ModelSerializer):
    grade_display = serializers.CharField(source='get_grade_display', read_only=True)
    nb_niveaux = serializers.SerializerMethodField()

    class Meta:
        model = Filiere
        fields = ['id', 'code', 'nom', 'grade', 'grade_display', 'nb_niveaux', 'est_active']

    def get_nb_niveaux(self, obj):
        return obj.niveaux.count()
