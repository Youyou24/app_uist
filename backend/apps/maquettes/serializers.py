"""
Serializers Maquettes - Structure académique et crédits
"""

from rest_framework import serializers
from .models import (
    MaquetteInstitutionnelle, UEMaquette, ECUEMaquette,
    MaquetteCampus, UE, ECUE
)
from apps.academic.models import NiveauEtude, Filiere


class ECUEMaquetteSerializer(serializers.ModelSerializer):
    class Meta:
        model = ECUEMaquette
        fields = [
            'id', 'code_ecue', 'intitule', 'credits',
            'heures_cm', 'heures_td', 'heures_tp', 'ordre_affichage'
        ]


class UEMaquetteSerializer(serializers.ModelSerializer):
    ecues = ECUEMaquetteSerializer(many=True, read_only=True)
    total_credits_ecues = serializers.SerializerMethodField()

    class Meta:
        model = UEMaquette
        fields = [
            'id', 'code_ue', 'intitule', 'semestre', 'credits',
            'coefficient', 'est_obligatoire', 'ordre_affichage',
            'ecues', 'total_credits_ecues'
        ]

    def get_total_credits_ecues(self, obj):
        return sum(e.credits for e in obj.ecues.all())


class MaquetteInstitutionnelleSerializer(serializers.ModelSerializer):
    ues = UEMaquetteSerializer(many=True, read_only=True)
    total_credits_s1 = serializers.ReadOnlyField()
    total_credits_s2 = serializers.ReadOnlyField()
    creee_par_nom = serializers.CharField(source='creee_par.get_full_name', read_only=True)
    filiere_code = serializers.CharField(source='filiere.code', read_only=True)
    niveau_code = serializers.CharField(source='niveau.code', read_only=True)
    niveau_nom = serializers.CharField(source='niveau.get_code_display', read_only=True)
    # Champs write_only pour creation/update via codes
    niveau_by_code = serializers.CharField(write_only=True, required=False)
    filiere_by_code = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = MaquetteInstitutionnelle
        fields = [
            'id', 'code', 'nom', 'description', 'filiere', 'filiere_code', 'filiere_by_code',
            'niveau', 'niveau_code', 'niveau_nom', 'niveau_by_code',
            'grade', 'version', 'statut',
            'creee_par', 'creee_par_nom', 'date_creation', 'date_publication',
            'ues', 'total_credits_s1', 'total_credits_s2'
        ]
        read_only_fields = ['code', 'date_creation', 'date_publication', 'creee_par', 'creee_par_nom', 'filiere', 'niveau']

    def validate(self, data):
        import logging
        logger = logging.getLogger(__name__)
        
        logger.error(f'=== DEBUG VALIDATE ===')
        logger.error(f'Data recues: {data}')
        
        # Si niveau_by_code est fourni, convertir en niveau (ForeignKey)
        niveau_code = data.pop('niveau_by_code', None)
        logger.error(f'niveau_code extrait: {niveau_code}')
        
        if niveau_code and not data.get('niveau'):
            try:
                niveau = NiveauEtude.objects.get(code=niveau_code.upper())
                data['niveau'] = niveau
                logger.error(f'Niveau trouve: {niveau}')
            except NiveauEtude.DoesNotExist:
                logger.error(f'Niveau NON TROUVE: {niveau_code}')
                raise serializers.ValidationError(
                    {'niveau_by_code': f'Niveau "{niveau_code}" non trouve'}
                )
        
        # Si filiere_by_code est fourni, convertir en filiere (ForeignKey)
        filiere_code = data.pop('filiere_by_code', None)
        logger.error(f'filiere_code extrait: {filiere_code}')
        
        if filiere_code and not data.get('filiere'):
            try:
                filiere = Filiere.objects.get(code=filiere_code.upper())
                data['filiere'] = filiere
                logger.error(f'Filiere trouvee: {filiere}')
            except Filiere.DoesNotExist:
                logger.error(f'Filiere NON TROUVEE: {filiere_code}')
                raise serializers.ValidationError(
                    {'filiere_by_code': f'Filiere "{filiere_code}" non trouvee'}
                )
        
        # Validation: niveau et filiere sont requis
        logger.error(f'Apres conversion - niveau: {data.get("niveau")}, filiere: {data.get("filiere")}')
        
        if not data.get('niveau') and not niveau_code:
            raise serializers.ValidationError({'niveau': 'Le niveau est requis'})
        if not data.get('filiere') and not filiere_code:
            raise serializers.ValidationError({'filiere': 'La filiere est requise'})
        if not data.get('nom'):
            raise serializers.ValidationError({'nom': 'Le nom est requis'})
        
        logger.error(f'Validation OK - data: {data}')
        return data
    
    def create(self, validated_data):
        # Assigner l utilisateur connecte comme createur
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            validated_data['creee_par'] = request.user
        return super().create(validated_data)
    
    def update(self, instance, validated_data):
        # Ne pas permettre de modifier filiere ou niveau si publiee
        if instance.statut == 'PUBLIEE':
            raise serializers.ValidationError(
                {'statut': 'Une maquette publiee ne peut pas etre modifiee'}
            )
        return super().update(instance, validated_data)


class MaquetteInstitutionnelleListSerializer(serializers.ModelSerializer):
    filiere_code = serializers.CharField(source='filiere.code', read_only=True)
    total_credits_s1 = serializers.ReadOnlyField()
    total_credits_s2 = serializers.ReadOnlyField()
    niveau_code = serializers.CharField(source='niveau.code', read_only=True)

    class Meta:
        model = MaquetteInstitutionnelle
        fields = [
            'id', 'code', 'nom', 'filiere_code', 'niveau', 'niveau_code',
            'grade', 'version', 'statut',
            'total_credits_s1', 'total_credits_s2', 'date_creation'
        ]


# ============================================
# MAQUETTE CAMPUS
# ============================================

class ECUESerializer(serializers.ModelSerializer):
    code_ecue = serializers.CharField(source='ecue_maquette.code_ecue', read_only=True)
    intitule = serializers.CharField(source='ecue_maquette.intitule', read_only=True)
    enseignant_nom = serializers.CharField(source='enseignant.get_full_name', read_only=True)

    class Meta:
        model = ECUE
        fields = [
            'id', 'code_ecue', 'intitule', 'credits',
            'enseignant', 'enseignant_nom',
            'heures_cm_effectif', 'heures_td_effectif', 'heures_tp_effectif'
        ]
        read_only_fields = ['credits', 'code_ecue', 'intitule']


class UESerializer(serializers.ModelSerializer):
    ecues = ECUESerializer(many=True, read_only=True)
    code_ue = serializers.CharField(source='ue_maquette.code_ue', read_only=True)
    intitule = serializers.CharField(source='ue_maquette.intitule', read_only=True)
    semestre = serializers.IntegerField(source='ue_maquette.semestre', read_only=True)
    enseignant_responsable_nom = serializers.CharField(
        source='enseignant_responsable.get_full_name', read_only=True
    )

    class Meta:
        model = UE
        fields = [
            'id', 'code_ue', 'intitule', 'semestre',
            'credits', 'coefficient',
            'enseignant_responsable', 'enseignant_responsable_nom',
            'ecues'
        ]
        read_only_fields = ['credits', 'coefficient']


class MaquetteCampusSerializer(serializers.ModelSerializer):
    ues = UESerializer(many=True, read_only=True)
    maquette_code = serializers.CharField(
        source='maquette_institutionnelle.code', read_only=True
    )
    campus_nom = serializers.CharField(source='campus.nom', read_only=True)
    annee_libelle = serializers.CharField(source='annee_academique.libelle', read_only=True)
    creee_par_nom = serializers.CharField(source='creee_par.get_full_name', read_only=True)

    class Meta:
        model = MaquetteCampus
        fields = [
            'id', 'maquette_institutionnelle', 'maquette_code',
            'campus', 'campus_nom', 'annee_academique', 'annee_libelle',
            'statut', 'date_activation', 'creee_par', 'creee_par_nom',
            'date_creation', 'ues'
        ]
        read_only_fields = ['campus', 'date_activation', 'date_creation', 'creee_par', 'statut']


class MaquetteCampusListSerializer(serializers.ModelSerializer):
    maquette_code = serializers.CharField(
        source='maquette_institutionnelle.code', read_only=True
    )
    maquette_nom = serializers.CharField(
        source='maquette_institutionnelle.nom', read_only=True
    )
    filiere_code = serializers.CharField(
        source='maquette_institutionnelle.filiere.code', read_only=True
    )
    niveau_code = serializers.CharField(
        source='maquette_institutionnelle.niveau.code', read_only=True
    )
    campus_nom = serializers.CharField(source='campus.nom', read_only=True)
    annee_libelle = serializers.CharField(source='annee_academique.libelle', read_only=True)

    class Meta:
        model = MaquetteCampus
        fields = [
            'id', 'maquette_institutionnelle', 'maquette_code', 'maquette_nom',
            'filiere_code', 'niveau_code',
            'campus', 'campus_nom', 'annee_academique', 'annee_libelle',
            'statut', 'date_activation', 'date_creation'
        ]
