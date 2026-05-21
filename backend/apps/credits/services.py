"""
CreditCalculator - Service de calcul des crédits LMD CAMES Côte d'Ivoire
Règles: 30 crédits/semestre (CECT), 80% pour passage avec dettes
"""

from decimal import Decimal
from django.conf import settings


SEUIL_VALIDATION_UE = Decimal('10.00')
CREDITS_MIN_SEMESTRE = getattr(settings, 'UIST_CREDITS_MIN_SEMESTRE', 30)
TAUX_PASSAGE_AVEC_DETTES = getattr(settings, 'UIST_CREDITS_PASSAGE_AVEC_DETTES', 0.80)
SEUIL_AJOURNEMENT_ANNUEL = getattr(settings, 'UIST_SEUIL_AJOURNEMENT_ANNUEL', 48)

# Règle métier : Moyenne ECUE = 0,4 × moyenne CC + 0,6 × note d'examen
POIDS_CC = Decimal('0.4')
POIDS_EXAMEN = Decimal('0.6')


class CreditCalculator:
    """
    Calcul des crédits selon règles LMD CAMES Côte d'Ivoire
    RG-CREDIT-01: 30 crédits minimum par semestre (CECT)
    RG-CREDIT-06: Décisions annuelles
    """

    @staticmethod
    def calculer_moyenne_ecue(notes_ecue):
        """
        Moyenne ECUE selon règle métier UIST-2ITS :

            Moyenne ECUE = 0,4 × Moyenne CC + 0,6 × Note d'examen

        Où :
        - Moyenne CC : moyenne pondérée (par coefficient) des contrôles continus
          (DS1, DS2, TP, Projet, etc. — tout sauf Examen / Rattrapage).
        - Note d'examen : si l'étudiant a une note de Rattrapage (session),
          on prend max(Examen, Rattrapage). Sinon la note d'Examen seule.

        Cas dégradés (avant clôture / saisie incomplète) :
        - Pas d'examen ni rattrapage → on retourne la moyenne CC seule
          (utile pour afficher une moyenne provisoire au bulletin).
        - Pas de CC mais examen présent → on retourne la note d'examen seule.
        - Rien du tout → None.
        """
        note_examen = None
        note_rattrapage = None
        notes_cc = []

        for note in notes_ecue:
            type_eval = (note.type_evaluation or '').strip().lower()
            if type_eval == 'examen':
                note_examen = note.valeur
            elif type_eval in ('rattrapage', 'session'):
                note_rattrapage = note.valeur
            else:
                notes_cc.append(note)

        # Note d'examen finale : si rattrapage, on prend la meilleure des deux
        if note_examen is not None and note_rattrapage is not None:
            note_finale_examen = max(note_examen, note_rattrapage)
        elif note_rattrapage is not None:
            note_finale_examen = note_rattrapage
        else:
            note_finale_examen = note_examen

        # Moyenne CC pondérée par coefficient
        if notes_cc:
            total_pts = sum((n.valeur * n.coefficient for n in notes_cc), Decimal('0'))
            total_coeffs = sum((n.coefficient for n in notes_cc), Decimal('0'))
            moyenne_cc = (total_pts / total_coeffs) if total_coeffs > 0 else None
        else:
            moyenne_cc = None

        # Application de la formule pondérée 40/60
        if moyenne_cc is not None and note_finale_examen is not None:
            moyenne = POIDS_CC * moyenne_cc + POIDS_EXAMEN * note_finale_examen
        elif note_finale_examen is not None:
            moyenne = note_finale_examen
        elif moyenne_cc is not None:
            moyenne = moyenne_cc
        else:
            return None

        return round(moyenne, 2)

    @staticmethod
    def calculer_moyenne_ue(ue, etudiant, dossier):
        """
        Moyenne UE = Σ(Moyenne_ECUE × Crédits_ECUE) / Σ(Crédits_ECUE)
        Retourne: { moyenne, credits_valides, validee, ecues_detail }
        """
        from apps.notes.models import Note

        ecues = ue.ecues.all()
        total_points = Decimal('0')
        total_credits = Decimal('0')
        ecues_detail = []

        for ecue in ecues:
            notes = Note.objects.filter(
                etudiant=etudiant,
                ecue=ecue,
                dossier_academique=dossier,
                statut='VALIDEE'
            )
            moyenne_ecue = CreditCalculator.calculer_moyenne_ecue(notes)

            if moyenne_ecue is not None:
                total_points += moyenne_ecue * ecue.credits
                total_credits += ecue.credits

            ecues_detail.append({
                'ecue_id': str(ecue.id),
                'code': ecue.ecue_maquette.code_ecue,
                'credits': ecue.credits,
                'moyenne': float(moyenne_ecue) if moyenne_ecue is not None else None,
                'capitalise': moyenne_ecue is not None and moyenne_ecue >= SEUIL_VALIDATION_UE
            })

        if total_credits == 0:
            return {
                'moyenne': None,
                'credits_valides': 0,
                'validee': False,
                'ecues_detail': ecues_detail
            }

        moyenne = round(total_points / total_credits, 2)
        validee = moyenne >= SEUIL_VALIDATION_UE

        return {
            'moyenne': float(moyenne),
            'credits_valides': ue.credits if validee else 0,
            'validee': validee,
            'ecues_detail': ecues_detail
        }

    @staticmethod
    def calculer_bilan_semestre(dossier, semestre):
        """
        Calcule les crédits acquis et la moyenne pondérée par coefficient UE
        pour un semestre.

        Moyenne semestrielle = Σ(Moyenne_UE × Coefficient_UE) / Σ(Coefficient_UE)

        Retourne :
        {
          total_credits, credits_acquis, semestre_valide,
          moyenne_semestre,        # moyenne pondérée par coefficient UE
          total_coefficients,      # somme des coefficients UE pris en compte
          ues_detail               # détail par UE (incl. coefficient)
        }
        """
        ues = dossier.maquette_campus.ues.filter(
            ue_maquette__semestre=semestre
        ).select_related('ue_maquette')

        total_credits = sum(ue.credits for ue in ues)
        credits_acquis = 0
        ues_detail = []

        # Pondération par coefficient UE
        total_points = Decimal('0')
        total_coefficients = Decimal('0')

        for ue in ues:
            resultat = CreditCalculator.calculer_moyenne_ue(ue, dossier.etudiant, dossier)
            credits_acquis += resultat['credits_valides']

            if resultat['moyenne'] is not None:
                moy = Decimal(str(resultat['moyenne']))
                coef = ue.coefficient
                total_points += moy * coef
                total_coefficients += coef

            ues_detail.append({
                'ue_id': str(ue.id),
                'code': ue.ue_maquette.code_ue,
                'intitule': ue.ue_maquette.intitule,
                'credits': ue.credits,
                'coefficient': float(ue.coefficient),
                'moyenne': resultat['moyenne'],
                'validee': resultat['validee'],
                'credits_valides': resultat['credits_valides'],
                'ecues': resultat['ecues_detail']
            })

        moyenne_semestre = (
            round(total_points / total_coefficients, 2)
            if total_coefficients > 0 else None
        )

        return {
            'total_credits': total_credits,
            'credits_acquis': credits_acquis,
            'semestre_valide': credits_acquis >= CREDITS_MIN_SEMESTRE,
            'moyenne_semestre': float(moyenne_semestre) if moyenne_semestre is not None else None,
            'total_coefficients': float(total_coefficients),
            'ues_detail': ues_detail
        }

    @staticmethod
    def determiner_decision_annuelle(dossier):
        """
        Détermine la décision annuelle selon règles CAMES Côte d'Ivoire:
        - PASSAGE_DEFINITIF: S1 ≥ 30 ET S2 ≥ 30 (tous crédits validés)
        - PASSAGE_AVEC_DETTES: Total ≥ 80% (soit ≥ 48 crédits sur 60)
        - REDOUBLEMENT: Total < 48 crédits annuels = Ajourné
        """
        bilan_s1 = CreditCalculator.calculer_bilan_semestre(dossier, 1)
        bilan_s2 = CreditCalculator.calculer_bilan_semestre(dossier, 2)

        total_valides = bilan_s1['credits_acquis'] + bilan_s2['credits_acquis']
        total_requis = bilan_s1['total_credits'] + bilan_s2['total_credits']
        taux = total_valides / total_requis if total_requis > 0 else 0

        # Règle 1: Tous les crédits validés = passage définitif
        if bilan_s1['semestre_valide'] and bilan_s2['semestre_valide']:
            decision = 'PASSAGE_DEFINITIF'
        # Règle 2: ≥ 48 crédits sur 60 (80%) = passage avec dettes
        elif total_valides >= SEUIL_AJOURNEMENT_ANNUEL:
            decision = 'PASSAGE_AVEC_DETTES'
        # Règle 3: < 48 crédits annuels = Ajourné (redoublement)
        else:
            decision = 'REDOUBLEMENT'

        return {
            'decision': decision,
            'bilan_s1': bilan_s1,
            'bilan_s2': bilan_s2,
            'total_credits_valides': total_valides,
            'total_credits_requis': total_requis,
            'taux_reussite': round(taux * 100, 2)
        }

    @staticmethod
    def get_mention(moyenne):
        """
        Mention CAMES Côte d'Ivoire selon moyenne annuelle
        20    = Excellente
        ≥ 16  = Très Bien
        ≥ 14  = Bien
        ≥ 12  = Assez Bien
        ≥ 10  = Passable
        < 10  = Ajourné
        """
        if moyenne is None:
            return ''
        moyenne = float(moyenne)
        if moyenne >= 20:
            return 'Excellente'
        elif moyenne >= 16:
            return 'Très Bien'
        elif moyenne >= 14:
            return 'Bien'
        elif moyenne >= 12:
            return 'Assez Bien'
        elif moyenne >= 10:
            return 'Passable'
        return 'Ajourné'

    @staticmethod
    def mettre_a_jour_dossier(dossier):
        """
        Recalcule et met à jour le DossierAcademique complet
        Appelé après chaque validation de note
        """
        bilan_s1 = CreditCalculator.calculer_bilan_semestre(dossier, 1)
        bilan_s2 = CreditCalculator.calculer_bilan_semestre(dossier, 2)

        dossier.credits_total_s1 = bilan_s1['total_credits']
        dossier.credits_acquis_s1 = bilan_s1['credits_acquis']
        dossier.s1_valide = bilan_s1['semestre_valide']

        dossier.credits_total_s2 = bilan_s2['total_credits']
        dossier.credits_acquis_s2 = bilan_s2['credits_acquis']
        dossier.s2_valide = bilan_s2['semestre_valide']

        dossier.total_credits_valides = bilan_s1['credits_acquis'] + bilan_s2['credits_acquis']
        dossier.save(update_fields=[
            'credits_total_s1', 'credits_acquis_s1', 's1_valide',
            'credits_total_s2', 'credits_acquis_s2', 's2_valide',
            'total_credits_valides'
        ])

        return dossier


class ArchivageService:
    """
    Gère la clôture d'année et la capitalisation des crédits
    Epic E13 - Archivage et Clôture Annuelle
    """

    @staticmethod
    def cloturer_dossier(dossier):
        """
        Clôture un dossier académique:
        1. Calcul final
        2. Capitalisation ECUE ≥ 10
        3. Création dettes ECUE < 10
        4. Mise à jour décision
        """
        from django.utils import timezone
        from apps.credits.models import CreditCapitalise, DettePedagogique

        resultat = CreditCalculator.determiner_decision_annuelle(dossier)

        # Parcourir toutes les ECUE pour capitaliser ou créer dettes
        for bilan_sem in [resultat['bilan_s1'], resultat['bilan_s2']]:
            for ue_detail in bilan_sem['ues_detail']:
                for ecue_detail in ue_detail['ecues']:
                    if ecue_detail['moyenne'] is None:
                        continue

                    from apps.maquettes.models import ECUE
                    try:
                        ecue = ECUE.objects.get(id=ecue_detail['ecue_id'])
                    except ECUE.DoesNotExist:
                        continue

                    moyenne = Decimal(str(ecue_detail['moyenne']))

                    if moyenne >= SEUIL_VALIDATION_UE:
                        # Capitaliser (RG-CREDIT-04)
                        CreditCapitalise.objects.get_or_create(
                            etudiant=dossier.etudiant,
                            ecue=ecue,
                            defaults={
                                'annee_acquisition': dossier.annee_academique,
                                'note_acquisition': moyenne,
                                'credits': ecue_detail['credits'],
                                'code_ue': ue_detail['code'],
                                'intitule_ue': ue_detail['intitule']
                            }
                        )
                    else:
                        # Créer dette (RG-CREDIT-05)
                        DettePedagogique.objects.get_or_create(
                            etudiant=dossier.etudiant,
                            ecue=ecue,
                            annee_echec=dossier.annee_academique,
                            defaults={
                                'note_echec': moyenne,
                                'statut': 'ACTIVE'
                            }
                        )

        # Moyenne annuelle = Σ(moyenne_UE × coefficient_UE) / Σ(coefficient_UE)
        # Cohérent avec :
        # - Règle ECUE 0,4×CC + 0,6×Examen (avec max(examen, rattrapage))
        # - Pondération des UE par leur coefficient (et non par crédits)
        total_points = Decimal('0')
        total_coefficients = Decimal('0')
        for bilan_sem in [resultat['bilan_s1'], resultat['bilan_s2']]:
            for ue_detail in bilan_sem['ues_detail']:
                if ue_detail['moyenne'] is None:
                    continue
                moy_ue = Decimal(str(ue_detail['moyenne']))
                coef_ue = Decimal(str(ue_detail['coefficient']))
                total_points += moy_ue * coef_ue
                total_coefficients += coef_ue
        if total_coefficients > 0:
            dossier.moyenne_annuelle = round(total_points / total_coefficients, 2)
            dossier.mention = CreditCalculator.get_mention(dossier.moyenne_annuelle)

        # Mettre à jour décision et clôturer
        dossier.decision = resultat['decision']
        dossier.total_credits_valides = resultat['total_credits_valides']
        dossier.statut = 'CLOTURE'
        dossier.date_cloture = timezone.now()
        dossier.save()

        return resultat
