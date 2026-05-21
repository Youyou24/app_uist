"""
Serializers Users - Auth JWT et gestion utilisateurs
"""

from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError

from .models import EtudiantProfile, EnseignantProfile, LienParentEtudiant, Parrainage

Utilisateur = get_user_model()


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Serializer JWT custom avec rôle et campus
    """
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        
        # Ajouter claims personnalisés
        token['role'] = user.role
        token['matricule'] = user.matricule
        token['nom_complet'] = user.get_full_name()
        
        if user.campus:
            token['campus_id'] = str(user.campus.id)
            token['campus_nom'] = user.campus.nom
        
        return token
    
    def validate(self, attrs):
        data = super().validate(attrs)
        
        # Ajouter infos utilisateur dans la réponse
        data['user'] = {
            'id': str(self.user.id),
            'matricule': self.user.matricule,
            'username': self.user.username,
            'email': self.user.email,
            'first_name': self.user.first_name,
            'last_name': self.user.last_name,
            'full_name': self.user.get_full_name(),
            'role': self.user.role,
            'role_display': self.user.get_role_display(),
            'photo': self.user.photo.url if self.user.photo else None,
            'campus': {
                'id': str(self.user.campus.id),
                'nom': self.user.campus.nom,
                'code': self.user.campus.code
            } if self.user.campus else None
        }
        
        return data


class UtilisateurSerializer(serializers.ModelSerializer):
    """
    Serializer complet pour Utilisateur
    """
    full_name = serializers.CharField(source='get_full_name', read_only=True)
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    campus_nom = serializers.CharField(source='campus.nom', read_only=True)
    
    class Meta:
        model = Utilisateur
        fields = [
            'id', 'matricule', 'username', 'email',
            'first_name', 'last_name', 'full_name',
            'role', 'role_display', 'campus', 'campus_nom',
            'telephone', 'photo', 'sexe', 'date_naissance',
            'nationalite', 'est_actif', 'email_verifie',
            'date_creation', 'derniere_connexion'
        ]
        read_only_fields = ['matricule', 'date_creation', 'derniere_connexion']
        extra_kwargs = {
            'password': {'write_only': True}
        }


class UtilisateurCreateSerializer(serializers.ModelSerializer):
    """
    Serializer création utilisateur avec génération matricule
    """
    password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password]
    )
    password_confirm = serializers.CharField(write_only=True, required=True)

    # L'email peut être vide pour un étudiant — il sera synthétisé à partir du matricule.
    email = serializers.EmailField(required=False, allow_blank=True)
    # Idem pour username : on l'aligne sur le matricule si non fourni.
    username = serializers.CharField(required=False, allow_blank=True)

    # Pour étudiants
    filiere_id = serializers.UUIDField(write_only=True, required=False)
    niveau = serializers.CharField(write_only=True, required=False)

    # Pour enseignants
    grade = serializers.CharField(write_only=True, required=False)
    specialite = serializers.CharField(write_only=True, required=False)
    
    class Meta:
        model = Utilisateur
        fields = [
            'username', 'email', 'first_name', 'last_name',
            'password', 'password_confirm', 'role', 'campus',
            'telephone', 'sexe', 'date_naissance', 'nationalite',
            # Champs spécifiques
            'filiere_id', 'niveau', 'grade', 'specialite'
        ]
    
    def validate(self, attrs):
        if attrs['password'] != attrs.pop('password_confirm'):
            raise serializers.ValidationError("Les mots de passe ne correspondent pas.")

        # Validation rôles
        role = attrs.get('role')

        # DG et Super Admin ne doivent pas avoir de campus
        if role in ['SUPER_ADMIN', 'DG'] and attrs.get('campus'):
            raise serializers.ValidationError(
                "Les DG et Super Admin n'ont pas de campus assigné."
            )

        # Autres rôles DOIVENT avoir un campus, SAUF DIRECTEUR (attribution différée possible par le DG)
        # Le check campus pour les rôles administratifs est ré-évalué après injection
        # automatique du campus par perform_create (creator.campus).
        if role not in ['SUPER_ADMIN', 'DG', 'DIRECTEUR'] and not attrs.get('campus'):
            # On laisse passer si la vue va injecter le campus du créateur juste après.
            # Sinon perform_create lèvera une PermissionDenied claire.
            pass

        # Étudiant: besoin filiere et niveau
        if role == 'ETUDIANT':
            if not attrs.get('filiere_id') or not attrs.get('niveau'):
                raise serializers.ValidationError(
                    "Un étudiant doit avoir une filière et un niveau."
                )

        return attrs
    
    def create(self, validated_data):
        # Extraire champs spécifiques
        filiere_id = validated_data.pop('filiere_id', None)
        niveau = validated_data.pop('niveau', None)
        grade = validated_data.pop('grade', None)
        specialite = validated_data.pop('specialite', None)
        
        role = validated_data.get('role')
        annee = 2024  # TODO: Récupérer année académique active
        
        # Générer matricule
        if role == 'ETUDIANT':
            from apps.academic.models import Filiere
            filiere = Filiere.objects.get(id=filiere_id)
            validated_data['matricule'] = Utilisateur.generate_matricule_etudiant(
                validated_data['last_name'],
                validated_data['first_name'],
                annee,
                filiere.code
            )
        else:
            validated_data['matricule'] = Utilisateur.generate_matricule_admin(
                role,
                annee
            )

        # Email + username : synthétisés depuis le matricule si non fournis.
        # Cas typique : un étudiant inscrit en présentiel sans adresse email personnelle.
        matricule = validated_data['matricule']
        if not validated_data.get('email'):
            domaine = 'etudiant.uist.local' if role == 'ETUDIANT' else 'uist.local'
            validated_data['email'] = f"{matricule.lower()}@{domaine}"
        if not validated_data.get('username'):
            validated_data['username'] = matricule

        # Créer utilisateur
        user = Utilisateur.objects.create_user(**validated_data)
        
        # Créer profil spécifique
        if role == 'ETUDIANT' and filiere_id:
            from apps.academic.models import Filiere
            filiere = Filiere.objects.get(id=filiere_id)
            EtudiantProfile.objects.create(
                utilisateur=user,
                filiere=filiere,
                niveau_actuel=niveau
            )
        elif role == 'ENSEIGNANT':
            EnseignantProfile.objects.create(
                utilisateur=user,
                grade=grade or 'ASSISTANT',
                specialite=specialite or ''
            )
        
        return user


class UtilisateurListSerializer(serializers.ModelSerializer):
    """
    Serializer liste enrichi pour DG/Admin
    """
    full_name = serializers.CharField(source='get_full_name', read_only=True)
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    campus_nom = serializers.CharField(source='campus.nom', read_only=True)
    campus_code = serializers.CharField(source='campus.code', read_only=True)

    class Meta:
        model = Utilisateur
        fields = [
            'id', 'matricule', 'full_name', 'first_name', 'last_name',
            'email', 'telephone', 'sexe', 'date_naissance', 'nationalite',
            'role', 'role_display', 'campus', 'campus_nom', 'campus_code',
            'est_actif', 'email_verifie', 'date_creation', 'derniere_connexion'
        ]


class AssignCampusDirecteurSerializer(serializers.Serializer):
    """Permet à un admin/DG d'assigner un campus à un directeur"""
    campus_id = serializers.UUIDField(required=True)


class ChangePasswordSerializer(serializers.Serializer):
    """
    Serializer changement mot de passe
    """
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, validators=[validate_password])
    new_password_confirm = serializers.CharField(required=True)
    
    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError("Les mots de passe ne correspondent pas.")
        return attrs


class EtudiantProfileSerializer(serializers.ModelSerializer):
    """
    Serializer profil étudiant
    """
    utilisateur = UtilisateurSerializer(read_only=True)
    filiere_code = serializers.CharField(source='filiere.code', read_only=True)
    filiere_nom = serializers.CharField(source='filiere.nom', read_only=True)
    situation_display = serializers.CharField(source='get_situation_display', read_only=True)
    
    class Meta:
        model = EtudiantProfile
        fields = [
            'id', 'utilisateur', 'filiere', 'filiere_code', 'filiere_nom',
            'niveau_actuel', 'situation', 'situation_display',
            'mention_bac', 'serie_bac', 'annee_bac',
            'date_creation'
        ]
        read_only_fields = ['date_creation']


class EnseignantProfileSerializer(serializers.ModelSerializer):
    """
    Serializer profil enseignant
    """
    utilisateur = UtilisateurSerializer(read_only=True)
    grade_display = serializers.CharField(source='get_grade_display', read_only=True)
    contrat_display = serializers.CharField(source='get_type_contrat_display', read_only=True)
    
    class Meta:
        model = EnseignantProfile
        fields = [
            'id', 'utilisateur', 'grade', 'grade_display',
            'specialite', 'diplome_max', 'type_contrat', 'contrat_display',
            'heures_service_annuel', 'heures_effectuees',
            'date_prise_poste', 'date_creation'
        ]
        read_only_fields = ['date_creation']


class LienParentEtudiantSerializer(serializers.ModelSerializer):
    """
    Serializer lien parent-enfant
    """
    parent_nom = serializers.CharField(source='parent.get_full_name', read_only=True)
    etudiant_nom = serializers.CharField(source='etudiant.utilisateur.get_full_name', read_only=True)
    etudiant_matricule = serializers.CharField(source='etudiant.utilisateur.matricule', read_only=True)
    etudiant_utilisateur_id = serializers.CharField(source='etudiant.utilisateur.id', read_only=True)
    relation_display = serializers.CharField(source='get_relation_display', read_only=True)
    # Infos profil étudiant
    filiere_code = serializers.CharField(source='etudiant.filiere.code', read_only=True)
    filiere_nom = serializers.CharField(source='etudiant.filiere.nom', read_only=True)
    niveau_actuel = serializers.CharField(source='etudiant.niveau_actuel', read_only=True)
    situation = serializers.CharField(source='etudiant.situation', read_only=True)
    situation_display = serializers.CharField(source='etudiant.get_situation_display', read_only=True)

    class Meta:
        model = LienParentEtudiant
        fields = [
            'id', 'parent', 'parent_nom',
            'etudiant', 'etudiant_utilisateur_id', 'etudiant_nom', 'etudiant_matricule',
            'filiere_code', 'filiere_nom', 'niveau_actuel', 'situation', 'situation_display',
            'relation', 'relation_display',
            'contact',
            'est_actif', 'date_creation'
        ]
        read_only_fields = ['date_creation']


class ParrainageSerializer(serializers.ModelSerializer):
    """
    Serializer pour le système de parrainage étudiant
    """
    # Parrain info
    parrain_nom = serializers.CharField(source='parrain.utilisateur.get_full_name', read_only=True)
    parrain_matricule = serializers.CharField(source='parrain.utilisateur.matricule', read_only=True)
    parrain_niveau = serializers.CharField(source='parrain.niveau_actuel', read_only=True)
    parrain_filiere = serializers.CharField(source='parrain.filiere.code', read_only=True)

    # Filleul info
    filleul_nom = serializers.CharField(source='filleul.utilisateur.get_full_name', read_only=True)
    filleul_matricule = serializers.CharField(source='filleul.utilisateur.matricule', read_only=True)
    filleul_niveau = serializers.CharField(source='filleul.niveau_actuel', read_only=True)
    filleul_filiere = serializers.CharField(source='filleul.filiere.code', read_only=True)

    # Libellés
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)
    type_display = serializers.CharField(source='get_type_parrainage_display', read_only=True)
    annee_libelle = serializers.CharField(source='annee_academique.libelle', read_only=True)
    attribue_par_nom = serializers.CharField(source='attribue_par.get_full_name', read_only=True)

    class Meta:
        model = Parrainage
        fields = [
            'id', 'annee_academique', 'annee_libelle',
            'parrain', 'parrain_nom', 'parrain_matricule', 'parrain_niveau', 'parrain_filiere',
            'filleul', 'filleul_nom', 'filleul_matricule', 'filleul_niveau', 'filleul_filiere',
            'statut', 'statut_display', 'type_parrainage', 'type_display',
            'nb_rencontres', 'derniere_rencontre', 'notes_rencontres',
            'note_parrain', 'commentaire_filleul',
            'attribue_par', 'attribue_par_nom',
            'date_creation', 'date_activation', 'date_fin'
        ]
        read_only_fields = ['date_creation', 'date_activation', 'date_fin']


class UserStatisticsSerializer(serializers.Serializer):
    """
    Serializer statistiques utilisateurs (pour dashboard DG)
    """
    total_utilisateurs = serializers.IntegerField()
    par_role = serializers.DictField()
    par_campus = serializers.DictField()
    connexions_aujourdhui = serializers.IntegerField()
