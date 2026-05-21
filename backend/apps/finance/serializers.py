from rest_framework import serializers
from .models import FraisScolarite, DossierFinancier, Paiement, Depense


class FraisScolariteSerializer(serializers.ModelSerializer):
    filiere_code = serializers.CharField(source='filiere.code', read_only=True)
    campus_nom = serializers.CharField(source='campus.nom', read_only=True)
    annee_libelle = serializers.CharField(source='annee_academique.libelle', read_only=True)

    class Meta:
        model = FraisScolarite
        fields = [
            'id', 'campus', 'campus_nom', 'filiere', 'filiere_code',
            'annee_academique', 'annee_libelle', 'niveau',
            'montant_total', 'montant_inscription', 'nb_tranches',
            'est_active', 'validee_par', 'date_creation'
        ]
        read_only_fields = ['date_creation']


class PaiementSerializer(serializers.ModelSerializer):
    mode_display = serializers.CharField(source='get_mode_paiement_display', read_only=True)
    objet_display = serializers.CharField(source='get_objet_versement_display', read_only=True)
    encaisse_par_nom = serializers.CharField(source='encaisse_par.get_full_name', read_only=True)

    # Infos étudiant pour l'affichage liste / journal des versements
    etudiant = serializers.UUIDField(source='dossier_financier.etudiant.id', read_only=True)
    etudiant_matricule = serializers.CharField(source='dossier_financier.etudiant.matricule', read_only=True)
    etudiant_nom = serializers.CharField(source='dossier_financier.etudiant.get_full_name', read_only=True)
    etudiant_telephone = serializers.CharField(source='dossier_financier.etudiant.telephone', read_only=True)

    # Filière / niveau (via profile étudiant)
    filiere_code = serializers.SerializerMethodField()
    filiere_nom = serializers.SerializerMethodField()
    niveau_actuel = serializers.SerializerMethodField()

    # Snapshot du dossier financier au moment de la consultation
    montant_du = serializers.DecimalField(
        source='dossier_financier.montant_du', max_digits=12, decimal_places=2, read_only=True
    )
    montant_paye_total = serializers.DecimalField(
        source='dossier_financier.montant_paye', max_digits=12, decimal_places=2, read_only=True
    )
    solde_restant = serializers.SerializerMethodField()

    class Meta:
        model = Paiement
        fields = [
            'id', 'dossier_financier', 'numero_recu', 'montant',
            'mode_paiement', 'mode_display',
            'objet_versement', 'objet_display',
            'reference_transaction', 'encaisse_par', 'encaisse_par_nom',
            'date_paiement', 'commentaire', 'recu_pdf',
            # Champs enrichis pour la liste des versements
            'etudiant', 'etudiant_matricule', 'etudiant_nom', 'etudiant_telephone',
            'filiere_code', 'filiere_nom', 'niveau_actuel',
            'montant_du', 'montant_paye_total', 'solde_restant',
        ]
        read_only_fields = ['numero_recu', 'date_paiement', 'recu_pdf', 'encaisse_par']

    def _etudiant_profile(self, obj):
        etudiant = obj.dossier_financier.etudiant
        return getattr(etudiant, 'profile_etudiant', None)

    def get_filiere_code(self, obj):
        profile = self._etudiant_profile(obj)
        return profile.filiere.code if profile and profile.filiere_id else None

    def get_filiere_nom(self, obj):
        profile = self._etudiant_profile(obj)
        return profile.filiere.nom if profile and profile.filiere_id else None

    def get_niveau_actuel(self, obj):
        profile = self._etudiant_profile(obj)
        return profile.niveau_actuel if profile else None

    def get_solde_restant(self, obj):
        return float(obj.dossier_financier.solde_restant)


class DossierFinancierSerializer(serializers.ModelSerializer):
    etudiant_matricule = serializers.CharField(source='etudiant.matricule', read_only=True)
    etudiant_nom = serializers.CharField(source='etudiant.get_full_name', read_only=True)
    annee_libelle = serializers.CharField(source='annee_academique.libelle', read_only=True)
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)
    solde_restant = serializers.ReadOnlyField()
    taux_paiement = serializers.ReadOnlyField()
    paiements = PaiementSerializer(many=True, read_only=True)

    class Meta:
        model = DossierFinancier
        fields = [
            'id', 'etudiant', 'etudiant_matricule', 'etudiant_nom',
            'frais_scolarite', 'annee_academique', 'annee_libelle',
            'montant_du', 'montant_paye', 'solde_restant', 'taux_paiement',
            'statut', 'statut_display',
            'est_exonere', 'motif_exoneration',
            'date_creation', 'paiements'
        ]
        read_only_fields = ['montant_paye', 'statut', 'date_creation']


class DossierFinancierListSerializer(serializers.ModelSerializer):
    etudiant_matricule = serializers.CharField(source='etudiant.matricule', read_only=True)
    etudiant_nom = serializers.CharField(source='etudiant.get_full_name', read_only=True)
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)
    taux_paiement = serializers.ReadOnlyField()
    solde_restant = serializers.ReadOnlyField()

    class Meta:
        model = DossierFinancier
        fields = [
            'id', 'etudiant', 'etudiant_matricule', 'etudiant_nom',
            'montant_du', 'montant_paye', 'solde_restant', 'taux_paiement',
            'statut', 'statut_display'
        ]


class DepenseSerializer(serializers.ModelSerializer):
    """Sortie d'argent enregistrée par la Comptabilité."""
    campus_nom = serializers.CharField(source='campus.nom', read_only=True)
    campus_code = serializers.CharField(source='campus.code', read_only=True)
    annee_libelle = serializers.CharField(source='annee_academique.libelle', read_only=True)
    categorie_display = serializers.CharField(source='get_categorie_display', read_only=True)
    enregistre_par_nom = serializers.CharField(source='enregistre_par.get_full_name', read_only=True)

    class Meta:
        model = Depense
        fields = [
            'id', 'libelle', 'montant', 'categorie', 'categorie_display',
            'date_depense', 'campus', 'campus_nom', 'campus_code',
            'annee_academique', 'annee_libelle',
            'enregistre_par', 'enregistre_par_nom',
            'note', 'date_creation', 'date_modification',
        ]
        read_only_fields = ['campus', 'enregistre_par', 'date_creation', 'date_modification']
