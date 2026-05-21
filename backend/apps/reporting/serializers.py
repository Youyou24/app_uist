from rest_framework import serializers
from .models import Bulletin, PVJury


class BulletinSerializer(serializers.ModelSerializer):
    etudiant_matricule = serializers.CharField(source='etudiant.matricule', read_only=True)
    etudiant_nom = serializers.CharField(source='etudiant.get_full_name', read_only=True)
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)

    class Meta:
        model = Bulletin
        fields = [
            'id', 'etudiant', 'etudiant_matricule', 'etudiant_nom',
            'dossier_academique', 'semestre',
            'moyenne', 'credits_acquis', 'credits_total', 'mention',
            'rang', 'effectif', 'fichier_pdf',
            'statut', 'statut_display',
            'date_generation', 'date_publication'
        ]
        read_only_fields = ['date_generation', 'date_publication', 'fichier_pdf']


class PVJurySerializer(serializers.ModelSerializer):
    campus_nom = serializers.CharField(source='campus.nom', read_only=True)
    annee_libelle = serializers.CharField(source='annee_academique.libelle', read_only=True)
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)

    class Meta:
        model = PVJury
        fields = [
            'id', 'campus', 'campus_nom', 'annee_academique', 'annee_libelle',
            'maquette_campus', 'semestre',
            'nb_etudiants', 'nb_admis', 'nb_ajournes', 'moyenne_generale',
            'fichier_pdf', 'statut', 'statut_display',
            'genere_par', 'date_generation'
        ]
        read_only_fields = ['date_generation', 'fichier_pdf']
