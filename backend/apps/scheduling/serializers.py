from rest_framework import serializers
from .models import EmploiDuTemps, DisponibiliteEnseignant


class EmploiDuTempsSerializer(serializers.ModelSerializer):
    ecue_code = serializers.CharField(source='ecue.ecue_maquette.code_ecue', read_only=True)
    ecue_intitule = serializers.CharField(source='ecue.ecue_maquette.intitule', read_only=True)
    filiere_code = serializers.CharField(source='ecue.ue.maquette_campus.maquette_institutionnelle.filiere.code', read_only=True)
    salle_code = serializers.CharField(source='salle.code_salle', read_only=True)
    enseignant_nom = serializers.CharField(source='enseignant.get_full_name', read_only=True)
    jour_display = serializers.CharField(source='get_jour_display', read_only=True)
    type_cours_display = serializers.CharField(source='get_type_cours_display', read_only=True)
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)
    valide_par_dg_nom = serializers.CharField(source='valide_par_dg.get_full_name', read_only=True)
    conflits = serializers.SerializerMethodField()

    class Meta:
        model = EmploiDuTemps
        fields = [
            'id', 'ecue', 'ecue_code', 'ecue_intitule', 'filiere_code',
            'annee_academique', 'jour', 'jour_display',
            'heure_debut', 'heure_fin', 'type_cours', 'type_cours_display',
            'salle', 'salle_code', 'enseignant', 'enseignant_nom',
            'semaine_debut', 'semaine_fin', 'est_recurrent',
            'statut', 'statut_display', 'soumis_le', 'valide_le', 'publie_le',
            'valide_par_dg', 'valide_par_dg_nom',
            'date_creation', 'conflits'
        ]
        read_only_fields = ['date_creation', 'soumis_le', 'valide_le', 'publie_le', 'valide_par_dg', 'statut', 'cree_par']

    def get_conflits(self, obj):
        return obj.detecter_conflits()


class EmploiDuTempsListSerializer(serializers.ModelSerializer):
    ecue_code = serializers.CharField(source='ecue.ecue_maquette.code_ecue', read_only=True)
    ecue_intitule = serializers.CharField(source='ecue.ecue_maquette.intitule', read_only=True)
    filiere_code = serializers.CharField(source='ecue.ue.maquette_campus.maquette_institutionnelle.filiere.code', read_only=True)
    salle_code = serializers.CharField(source='salle.code_salle', read_only=True)
    enseignant_nom = serializers.CharField(source='enseignant.get_full_name', read_only=True)
    jour_display = serializers.CharField(source='get_jour_display', read_only=True)
    type_cours_display = serializers.CharField(source='get_type_cours_display', read_only=True)
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)

    class Meta:
        model = EmploiDuTemps
        fields = [
            'id', 'ecue', 'ecue_code', 'ecue_intitule', 'filiere_code',
            'annee_academique', 'jour', 'jour_display',
            'heure_debut', 'heure_fin', 'type_cours', 'type_cours_display',
            'salle', 'salle_code', 'enseignant', 'enseignant_nom',
            'est_recurrent', 'statut', 'statut_display'
        ]


class DisponibiliteEnseignantSerializer(serializers.ModelSerializer):
    enseignant_nom = serializers.CharField(source='enseignant.get_full_name', read_only=True)
    jour_display = serializers.CharField(source='get_jour_display', read_only=True)
    type_display = serializers.CharField(source='get_type_disponibilite_display', read_only=True)

    class Meta:
        model = DisponibiliteEnseignant
        fields = [
            'id', 'enseignant', 'enseignant_nom', 'annee_academique',
            'jour', 'jour_display', 'heure_debut', 'heure_fin',
            'type_disponibilite', 'type_display', 'motif', 'date_creation'
        ]
        read_only_fields = ['date_creation']
