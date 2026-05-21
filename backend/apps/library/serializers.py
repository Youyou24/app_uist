from rest_framework import serializers
from .models import Document, Telechargement


class DocumentSerializer(serializers.ModelSerializer):
    filiere_code = serializers.CharField(source='filiere.code', read_only=True)
    filiere_nom = serializers.CharField(source='filiere.nom', read_only=True)
    type_display = serializers.CharField(source='get_type_document_display', read_only=True)
    acces_display = serializers.CharField(source='get_acces_display', read_only=True)
    uploade_par_nom = serializers.CharField(source='uploade_par.get_full_name', read_only=True)
    uploade_par_role = serializers.CharField(source='uploade_par.role', read_only=True)
    annee_libelle = serializers.CharField(source='annee_academique.libelle', read_only=True)
    taille_lisible = serializers.SerializerMethodField()

    conversion_status_display = serializers.CharField(source='get_conversion_status_display', read_only=True)

    class Meta:
        model = Document
        fields = [
            'id', 'titre', 'description',
            'type_document', 'type_display',
            'filiere', 'filiere_code', 'filiere_nom',
            'niveau', 'ecue', 'annee_academique', 'annee_libelle',
            'fichier', 'taille_fichier', 'taille_lisible', 'format_fichier',
            'fichier_pdf', 'conversion_status', 'conversion_status_display',
            'acces', 'acces_display', 'prix',
            'uploade_par', 'uploade_par_nom', 'uploade_par_role',
            'nb_telechargements', 'est_publie', 'date_upload',
        ]
        read_only_fields = ['nb_telechargements', 'date_upload', 'uploade_par',
                            'taille_fichier', 'format_fichier',
                            'fichier_pdf', 'conversion_status']

    def get_taille_lisible(self, obj):
        t = obj.taille_fichier
        if t < 1024:
            return f"{t} o"
        elif t < 1024 ** 2:
            return f"{t / 1024:.1f} Ko"
        else:
            return f"{t / 1024 ** 2:.1f} Mo"


class DocumentListSerializer(serializers.ModelSerializer):
    filiere_code = serializers.CharField(source='filiere.code', read_only=True)
    type_display = serializers.CharField(source='get_type_document_display', read_only=True)
    uploade_par_nom = serializers.CharField(source='uploade_par.get_full_name', read_only=True)
    taille_lisible = serializers.SerializerMethodField()

    class Meta:
        model = Document
        fields = [
            'id', 'titre', 'type_document', 'type_display',
            'filiere_code', 'niveau', 'format_fichier', 'taille_lisible',
            'fichier_pdf', 'conversion_status',
            'acces', 'prix', 'uploade_par_nom',
            'nb_telechargements', 'est_publie', 'date_upload',
        ]

    def get_taille_lisible(self, obj):
        t = obj.taille_fichier
        if t < 1024:
            return f"{t} o"
        elif t < 1024 ** 2:
            return f"{t / 1024:.1f} Ko"
        return f"{t / 1024 ** 2:.1f} Mo"
