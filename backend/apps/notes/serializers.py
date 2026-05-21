"""
Serializers Notes - Workflow Brouillon → Soumise → Validée
"""

from rest_framework import serializers
from .models import Note


class NoteSerializer(serializers.ModelSerializer):
    etudiant_matricule = serializers.CharField(source='etudiant.matricule', read_only=True)
    etudiant_nom = serializers.CharField(source='etudiant.get_full_name', read_only=True)
    ecue_code = serializers.CharField(source='ecue.ecue_maquette.code_ecue', read_only=True)
    ecue_intitule = serializers.CharField(source='ecue.ecue_maquette.intitule', read_only=True)
    ecue_credits = serializers.IntegerField(source='ecue.credits', read_only=True)
    saisie_par_nom = serializers.CharField(source='saisie_par.get_full_name', read_only=True)
    validee_par_nom = serializers.CharField(source='validee_par.get_full_name', read_only=True)
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)

    class Meta:
        model = Note
        fields = [
            'id', 'etudiant', 'etudiant_matricule', 'etudiant_nom',
            'ecue', 'ecue_code', 'ecue_intitule', 'ecue_credits',
            'dossier_academique',
            'valeur', 'type_evaluation', 'coefficient',
            'statut', 'statut_display',
            'saisie_par', 'saisie_par_nom',
            'validee_par', 'validee_par_nom',
            'date_saisie', 'date_soumission', 'date_validation',
            'commentaire'
        ]
        read_only_fields = [
            'saisie_par', 'validee_par',
            'date_saisie', 'date_soumission', 'date_validation',
            'statut'
        ]

    def validate_valeur(self, value):
        if value < 0 or value > 20:
            raise serializers.ValidationError("La note doit être entre 0 et 20.")
        return value


class NoteListSerializer(serializers.ModelSerializer):
    etudiant_matricule = serializers.CharField(source='etudiant.matricule', read_only=True)
    ecue_code = serializers.CharField(source='ecue.ecue_maquette.code_ecue', read_only=True)
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)

    class Meta:
        model = Note
        fields = [
            'id', 'etudiant_matricule', 'ecue_code',
            'valeur', 'type_evaluation', 'statut', 'statut_display',
            'date_saisie', 'date_validation'
        ]


class SaisieNotesBulkSerializer(serializers.Serializer):
    """
    Saisie en masse des notes pour une ECUE
    Body: { ecue_id, dossier_academique_id, type_evaluation, notes: [{etudiant_id, valeur}] }
    """
    ecue_id = serializers.UUIDField()
    dossier_academique_id = serializers.UUIDField(required=False)
    type_evaluation = serializers.CharField(max_length=50)
    coefficient = serializers.DecimalField(max_digits=3, decimal_places=2, default=1.00)
    notes = serializers.ListField(
        child=serializers.DictField()
    )

    def validate_notes(self, value):
        for item in value:
            if 'etudiant_id' not in item or 'valeur' not in item:
                raise serializers.ValidationError(
                    "Chaque note doit avoir 'etudiant_id' et 'valeur'."
                )
            try:
                valeur = float(item['valeur'])
                if valeur < 0 or valeur > 20:
                    raise serializers.ValidationError(
                        f"Note {valeur} invalide (0-20)."
                    )
            except (ValueError, TypeError):
                raise serializers.ValidationError("Valeur de note invalide.")
        return value
