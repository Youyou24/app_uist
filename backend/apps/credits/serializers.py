"""
Serializers Credits - DossierAcademique, CreditCapitalise, DettePedagogique
"""

from rest_framework import serializers
from .models import DossierAcademique, CreditCapitalise, DettePedagogique, Inscription, FicheInscription


class CreditCapitaliseSerializer(serializers.ModelSerializer):
    ecue_code = serializers.CharField(source='ecue.ecue_maquette.code_ecue', read_only=True)
    ecue_intitule = serializers.CharField(source='ecue.ecue_maquette.intitule', read_only=True)
    annee_libelle = serializers.CharField(source='annee_acquisition.libelle', read_only=True)

    class Meta:
        model = CreditCapitalise
        fields = [
            'id', 'ecue', 'ecue_code', 'ecue_intitule',
            'annee_acquisition', 'annee_libelle',
            'note_acquisition', 'credits',
            'code_ue', 'intitule_ue', 'date_acquisition'
        ]
        read_only_fields = ['date_acquisition']


class DettePedagogiqueSerializer(serializers.ModelSerializer):
    ecue_code = serializers.CharField(source='ecue.ecue_maquette.code_ecue', read_only=True)
    ecue_intitule = serializers.CharField(source='ecue.ecue_maquette.intitule', read_only=True)
    annee_echec_libelle = serializers.CharField(source='annee_echec.libelle', read_only=True)
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)

    class Meta:
        model = DettePedagogique
        fields = [
            'id', 'ecue', 'ecue_code', 'ecue_intitule',
            'annee_echec', 'annee_echec_libelle',
            'note_echec', 'statut', 'statut_display',
            'date_creation', 'date_reglement'
        ]
        read_only_fields = ['date_creation', 'date_reglement']


class DossierAcademiqueSerializer(serializers.ModelSerializer):
    etudiant_matricule = serializers.CharField(source='etudiant.matricule', read_only=True)
    etudiant_nom = serializers.CharField(source='etudiant.get_full_name', read_only=True)
    annee_libelle = serializers.CharField(source='annee_academique.libelle', read_only=True)
    decision_display = serializers.CharField(source='get_decision_display', read_only=True)
    taux_reussite = serializers.ReadOnlyField()
    passage_definitif = serializers.ReadOnlyField()
    passage_avec_dettes = serializers.ReadOnlyField()

    # Crédits capitalisés et dettes liés
    credits_capitalises = CreditCapitaliseSerializer(
        source='etudiant.credits_capitalises', many=True, read_only=True
    )
    dettes_actives = serializers.SerializerMethodField()

    class Meta:
        model = DossierAcademique
        fields = [
            'id', 'etudiant', 'etudiant_matricule', 'etudiant_nom',
            'annee_academique', 'annee_libelle', 'maquette_campus',
            # Bilan S1
            'credits_total_s1', 'credits_acquis_s1', 'moyenne_s1', 's1_valide',
            # Bilan S2
            'credits_total_s2', 'credits_acquis_s2', 'moyenne_s2', 's2_valide',
            # Bilan annuel
            'moyenne_annuelle', 'total_credits_valides', 'total_credits_requis',
            'decision', 'decision_display', 'mention', 'rang', 'effectif_promotion',
            # Propriétés calculées
            'taux_reussite', 'passage_definitif', 'passage_avec_dettes',
            # État
            'statut', 'date_cloture', 'date_creation',
            # Crédits et dettes
            'credits_capitalises', 'dettes_actives'
        ]
        read_only_fields = [
            'date_creation', 'date_cloture',
            'credits_total_s1', 'credits_acquis_s1', 's1_valide',
            'credits_total_s2', 'credits_acquis_s2', 's2_valide',
            'total_credits_valides', 'decision', 'mention'
        ]

    def get_dettes_actives(self, obj):
        dettes = DettePedagogique.objects.filter(
            etudiant=obj.etudiant,
            statut='ACTIVE'
        )
        return DettePedagogiqueSerializer(dettes, many=True).data


class DossierAcademiqueListSerializer(serializers.ModelSerializer):
    etudiant_matricule = serializers.CharField(source='etudiant.matricule', read_only=True)
    etudiant_nom = serializers.CharField(source='etudiant.get_full_name', read_only=True)
    annee_libelle = serializers.CharField(source='annee_academique.libelle', read_only=True)
    decision_display = serializers.CharField(source='get_decision_display', read_only=True)
    taux_reussite = serializers.ReadOnlyField()

    class Meta:
        model = DossierAcademique
        fields = [
            'id', 'etudiant', 'etudiant_matricule', 'etudiant_nom', 'annee_libelle',
            'credits_acquis_s1', 'credits_total_s1',
            'credits_acquis_s2', 'credits_total_s2',
            'total_credits_valides', 'total_credits_requis',
            'taux_reussite', 'decision', 'decision_display',
            'mention', 'statut'
        ]


class InscriptionSerializer(serializers.ModelSerializer):
    etudiant_matricule = serializers.CharField(source='etudiant.matricule', read_only=True)
    type_display = serializers.CharField(source='get_type_inscription_display', read_only=True)
    annee_libelle = serializers.CharField(source='dossier_academique.annee_academique.libelle', read_only=True)
    solde_restant = serializers.ReadOnlyField()

    class Meta:
        model = Inscription
        fields = [
            'id', 'etudiant', 'etudiant_matricule',
            'type_inscription', 'type_display',
            'dossier_academique', 'annee_libelle',
            'credits_capitalises_apportes', 'dettes_a_reprendre',
            'montant_scolarite', 'montant_paye', 'solde_restant',
            'date_inscription'
        ]
        read_only_fields = ['date_inscription']


class FicheInscriptionSerializer(serializers.ModelSerializer):
    """
    Serializer fiche d'inscription complète
    Lecture détaillée, création/màj via champs spécifiques
    """
    # Infos liées
    inscription_info = InscriptionSerializer(source='inscription', read_only=True)
    filiere_nom = serializers.CharField(source='filiere.nom', read_only=True)
    campus_nom = serializers.CharField(source='campus.nom', read_only=True)
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)
    tuteur_lien_display = serializers.CharField(source='get_tuteur_lien_display', read_only=True)
    situation_display = serializers.CharField(source='get_situation_matrimoniale_display', read_only=True)
    validee_par_nom = serializers.CharField(source='validee_par.get_full_name', read_only=True)

    class Meta:
        model = FicheInscription
        fields = [
            'id', 'inscription', 'inscription_info',
            # Identité
            'nom', 'prenom', 'date_naissance', 'lieu_naissance',
            'sexe', 'nationalite', 'numero_cni',
            # Contact
            'telephone', 'email', 'adresse', 'ville', 'quartier',
            # Tuteur
            'tuteur_nom', 'tuteur_prenom', 'tuteur_telephone', 'tuteur_email',
            'tuteur_profession', 'tuteur_adresse', 'tuteur_lien', 'tuteur_lien_display',
            # Parcours
            'serie_bac', 'mention_bac', 'annee_bac', 'etablissement_bac',
            'pays_bac', 'numero_table',
            'etablissement_precedent', 'filiere_precedente', 'niveau_precedent',
            'annee_precedente', 'motif_transfert',
            # Inscription
            'filiere', 'filiere_nom', 'niveau_entree', 'campus', 'campus_nom',
            # Médical
            'groupe_sanguin', 'allergies', 'maladies_chroniques',
            'traitement_en_cours', 'contact_urgence_nom', 'contact_urgence_tel',
            # Documents (URLs)
            'photo_identite', 'copie_bac', 'copie_naissance',
            'copie_nationalite', 'bulletin_precedent',
            # Complémentaires
            'situation_matrimoniale', 'situation_display', 'nb_enfants',
            'profession_actuelle', 'employeur', 'bourse_demande',
            'sport_pratique', 'loisirs',
            # Statut
            'statut', 'statut_display', 'validee_par', 'validee_par_nom',
            'date_validation', 'commentaire_scolarite',
            'date_creation', 'date_modification'
        ]
        read_only_fields = [
            'date_creation', 'date_modification', 'date_validation',
            'validee_par', 'statut'
        ]


class FicheInscriptionListSerializer(serializers.ModelSerializer):
    """
    Serializer liste simplifiée des fiches d'inscription
    """
    matricule = serializers.CharField(source='inscription.etudiant.matricule', read_only=True)
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)
    filiere_code = serializers.CharField(source='filiere.code', read_only=True)

    class Meta:
        model = FicheInscription
        fields = [
            'id', 'matricule', 'nom', 'prenom', 'filiere_code',
            'niveau_entree', 'statut', 'statut_display', 'date_creation'
        ]
