import os
from io import BytesIO
from django.core.files.base import ContentFile
from reportlab.lib.pagesizes import A4, A5
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm


def generer_recu_paiement_pdf(paiement):
    """
    Génère un reçu PDF imprimable pour un Paiement et l'enregistre dans
    `paiement.recu_pdf`. Format A5 — facile à imprimer 2 par feuille A4.

    Contenu :
    - En-tête université + numéro de reçu + date
    - Identité de l'étudiant + filière / niveau / matricule
    - Objet du versement, montant en lettres + chiffres, mode de paiement
    - Solde restant à régler
    - Pied : signature comptable + cachet
    """
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A5,
        rightMargin=1.2 * cm, leftMargin=1.2 * cm,
        topMargin=1.2 * cm, bottomMargin=1.2 * cm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('ReceiptTitle', parent=styles['Heading1'],
                                  alignment=1, fontSize=13, spaceAfter=4)
    subtitle_style = ParagraphStyle('ReceiptSub', parent=styles['Heading2'],
                                     alignment=1, fontSize=11,
                                     textColor=colors.HexColor('#2C3E50'),
                                     spaceAfter=8)
    body = styles['Normal']

    dossier = paiement.dossier_financier
    etudiant = dossier.etudiant
    profile = getattr(etudiant, 'profile_etudiant', None)

    elements = []
    elements.append(Paragraph(
        "UNIVERSITÉ INTERNATIONALE DES SCIENCES ET TECHNOLOGIES (UIST)",
        title_style,
    ))
    elements.append(Paragraph(f"REÇU DE PAIEMENT N° {paiement.numero_recu}", subtitle_style))
    elements.append(Spacer(1, 0.3 * cm))

    # Encadré étudiant
    filiere = profile.filiere if profile and profile.filiere_id else None
    niveau = profile.niveau_actuel if profile else '—'
    etudiant_rows = [
        ['Étudiant', etudiant.get_full_name() or '—'],
        ['Matricule', etudiant.matricule or '—'],
        ['Filière', filiere.code + ' — ' + filiere.nom if filiere else '—'],
        ['Niveau', niveau or '—'],
    ]
    if etudiant.campus:
        etudiant_rows.append(['Campus', etudiant.campus.nom])

    table_etudiant = Table(etudiant_rows, colWidths=[3.5 * cm, 9.5 * cm])
    table_etudiant.setStyle(TableStyle([
        ('FONT', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('GRID', (0, 0), (-1, -1), 0.3, colors.HexColor('#CCCCCC')),
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#F4F6F8')),
    ]))
    elements.append(table_etudiant)
    elements.append(Spacer(1, 0.4 * cm))

    # Détail paiement
    montant_str = f"{paiement.montant:,.0f}".replace(',', ' ') + ' FCFA'
    solde_str = f"{dossier.solde_restant:,.0f}".replace(',', ' ') + ' FCFA'
    paiement_rows = [
        ['Date', paiement.date_paiement.strftime('%d/%m/%Y à %H:%M')],
        ['Objet du versement', paiement.get_objet_versement_display()],
        ['Mode de paiement', paiement.get_mode_paiement_display()],
        ['Référence transaction', paiement.reference_transaction or '—'],
        ['Montant versé', montant_str],
        ['Reste à solder', solde_str],
    ]
    table_paiement = Table(paiement_rows, colWidths=[4 * cm, 9 * cm])
    table_paiement.setStyle(TableStyle([
        ('FONT', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('FONT', (1, 4), (1, 4), 'Helvetica-Bold'),  # Montant en gras
        ('FONTSIZE', (1, 4), (1, 4), 11),
        ('TEXTCOLOR', (1, 4), (1, 4), colors.HexColor('#1F7D3D')),
        ('TEXTCOLOR', (1, 5), (1, 5), colors.HexColor('#B53A3A')),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('GRID', (0, 0), (-1, -1), 0.3, colors.HexColor('#CCCCCC')),
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#F4F6F8')),
    ]))
    elements.append(table_paiement)
    elements.append(Spacer(1, 0.6 * cm))

    if paiement.commentaire:
        elements.append(Paragraph(
            f"<b>Note :</b> {paiement.commentaire}", body,
        ))
        elements.append(Spacer(1, 0.4 * cm))

    # Pied de page
    encaisse = paiement.encaisse_par.get_full_name() if paiement.encaisse_par else '—'
    elements.append(Paragraph(
        f"<b>Encaissé par :</b> {encaisse}", body,
    ))
    elements.append(Spacer(1, 1.2 * cm))
    elements.append(Paragraph(
        "<i>Signature et cachet de la Comptabilité</i>",
        ParagraphStyle('Foot', parent=body, alignment=2, fontSize=8,
                       textColor=colors.HexColor('#888888')),
    ))

    doc.build(elements)
    buffer.seek(0)

    filename = f"recu_{paiement.numero_recu}.pdf"
    paiement.recu_pdf.save(filename, ContentFile(buffer.read()), save=False)
    paiement.save(update_fields=['recu_pdf'])
    buffer.close()
    return paiement.recu_pdf

def generer_bulletin_pdf(bulletin):
    """
    Génère un PDF pour un bulletin avec ReportLab et le sauvegarde 
    dans le champ fichier_pdf du modèle Bulletin.
    """
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, 
        pagesize=A4, 
        rightMargin=1.5*cm, 
        leftMargin=1.5*cm, 
        topMargin=2*cm, 
        bottomMargin=2*cm
    )
    elements = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'MainTitle', 
        parent=styles['Heading1'], 
        alignment=1, # Center
        fontSize=14,
        spaceAfter=10
    )
    
    subtitle_style = ParagraphStyle(
        'Subtitle', 
        parent=styles['Heading2'], 
        alignment=1, # Center
        fontSize=12,
        textColor=colors.HexColor("#2C3E50")
    )
    
    normal_style = styles['Normal']
    
    # 1. EN-TÊTE
    elements.append(Paragraph("UNIVERSITÉ INTERNATIONALE DES SCIENCES ET TECHNOLOGIES (UIST)", title_style))
    elements.append(Spacer(1, 0.5*cm))
    elements.append(Paragraph(f"BULLETIN DE NOTES - SEMESTRE {bulletin.semestre}", subtitle_style))
    elements.append(Spacer(1, 1*cm))
    
    # 2. INFORMATIONS ÉTUDIANT
    etudiant = bulletin.etudiant
    dossier = bulletin.dossier_academique
    maquette = dossier.maquette_campus.maquette_institutionnelle
    
    info_data = [
        ["Nom et Prénoms :", f"{etudiant.last_name} {etudiant.first_name}", "Matricule :", etudiant.matricule],
        ["Filière :", maquette.filiere.nom, "Niveau :", maquette.niveau.code],
        ["Année Académique :", dossier.annee_academique.libelle, "Campus :", dossier.maquette_campus.campus.nom]
    ]
    
    info_table = Table(info_data, colWidths=[3.5*cm, 6.5*cm, 3.5*cm, 4.5*cm])
    info_table.setStyle(TableStyle([
        ('FONTNAME', (0,0), (-1,-1), 'Helvetica'),
        ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold'),
        ('FONTNAME', (2,0), (2,-1), 'Helvetica-Bold'),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 1*cm))
    
    # 3. TABLEAU DES NOTES
    table_data = [
        ["Unité d'Enseignement (UE)\nÉlément Constitutif (ECUE)", "Crédits", "Moyenne\n/20", "Validation"]
    ]
    
    # On récupère les UEs de la maquette qui correspondent à ce semestre
    ues = dossier.maquette_campus.ues.filter(ue_maquette__semestre=bulletin.semestre).order_by('ue_maquette__ordre_affichage')
    
    from apps.notes.models import Note
    
    for ue in ues:
        # Ligne d'en-tête pour l'UE
        table_data.append([f"UE : {ue.ue_maquette.intitule}", str(ue.credits), "", ""])
        
        # Lignes pour les ECUEs
        for ecue in ue.ecues.all():
            # Trouver les notes validées/publiées pour cet ECUE
            notes_ecue = Note.objects.filter(
                etudiant=etudiant, 
                ecue=ecue, 
                statut__in=['VALIDEE', 'PUBLIEE']
            )
            
            moyenne_ecue_str = "N/A"
            validation_str = "-"
            
            if notes_ecue.exists():
                somme_ponderee = sum(float(n.valeur) * float(n.coefficient) for n in notes_ecue)
                somme_coeff = sum(float(n.coefficient) for n in notes_ecue)
                if somme_coeff > 0:
                    moy_val = somme_ponderee / somme_coeff
                    moyenne_ecue_str = f"{moy_val:.2f}"
                    validation_str = "Acquis" if moy_val >= 10 else "Non Acquis"
            
            table_data.append([
                f"  - {ecue.ecue_maquette.intitule}", 
                str(ecue.credits), 
                moyenne_ecue_str, 
                validation_str
            ])
            
    # Construction du tableau
    notes_table = Table(table_data, colWidths=[9.5*cm, 2.5*cm, 3*cm, 3*cm])
    notes_table.setStyle(TableStyle([
        # Style de base et entête
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#34495E")),
        ('TEXTCOLOR', (0,0), (-1,0), colors.whitesmoke),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('ALIGN', (0,1), (0,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('INNERGRID', (0,0), (-1,-1), 0.25, colors.black),
        ('BOX', (0,0), (-1,-1), 0.25, colors.black),
        ('BOTTOMPADDING', (0,0), (-1,0), 12),
        ('TOPPADDING', (0,0), (-1,0), 12),
    ]))
    
    # Styles spécifiques pour les lignes d'UE
    for i, row in enumerate(table_data):
        if row[0].startswith("UE :"):
            notes_table.setStyle(TableStyle([
                ('BACKGROUND', (0,i), (-1,i), colors.HexColor("#ECF0F1")),
                ('FONTNAME', (0,i), (-1,i), 'Helvetica-Bold'),
                ('TOPPADDING', (0,i), (-1,i), 8),
                ('BOTTOMPADDING', (0,i), (-1,i), 8),
            ]))
            
    elements.append(notes_table)
    elements.append(Spacer(1, 1.5*cm))
    
    # 4. BILAN DU SEMESTRE
    moyenne_semestre = f"{bulletin.moyenne:.2f}/20" if bulletin.moyenne is not None else "N/A"
    
    bilan_data = [
        ["Total Crédits Inscrits :", str(bulletin.credits_total)],
        ["Total Crédits Acquis :", str(bulletin.credits_acquis)],
        ["Moyenne Semestrielle :", moyenne_semestre],
    ]
    
    if bulletin.mention:
        bilan_data.append(["Mention :", bulletin.mention])
        
    bilan_table = Table(bilan_data, colWidths=[5*cm, 4*cm])
    bilan_table.setStyle(TableStyle([
        ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold'),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(bilan_table)
    
    # 5. SIGNATURE
    elements.append(Spacer(1, 2.5*cm))
    signature_style = ParagraphStyle(
        'Signature', 
        parent=normal_style, 
        alignment=2, # Right
        fontName='Helvetica-Bold'
    )
    elements.append(Paragraph("Le Directeur de l'Établissement", signature_style))
    
    # --- BUILD & SAVE ---
    doc.build(elements)
    
    pdf_content = buffer.getvalue()
    buffer.close()
    
    safe_matricule = etudiant.matricule.replace("/", "-")
    filename = f"Bulletin_{safe_matricule}_S{bulletin.semestre}_{dossier.annee_academique.libelle}.pdf"
    
    bulletin.fichier_pdf.save(filename, ContentFile(pdf_content), save=True)
    return True

def generer_pv_jury_pdf(pv):
    """
    Génère le PDF officiel du PV de Jury
    """
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, 
        pagesize=A4, 
        rightMargin=1.5*cm, 
        leftMargin=1.5*cm, 
        topMargin=2*cm, 
        bottomMargin=2*cm
    )
    elements = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('MainTitle', parent=styles['Heading1'], alignment=1, fontSize=14)
    subtitle_style = ParagraphStyle('Subtitle', parent=styles['Heading2'], alignment=1, fontSize=12, textColor=colors.HexColor("#2C3E50"))
    
    # 1. EN-TÊTE
    elements.append(Paragraph("UNIVERSITÉ INTERNATIONALE DES SCIENCES ET TECHNOLOGIES (UIST)", title_style))
    elements.append(Spacer(1, 0.5*cm))
    elements.append(Paragraph(f"PROCÈS-VERBAL DE JURY - SEMESTRE {pv.semestre}", subtitle_style))
    elements.append(Spacer(1, 1*cm))
    
    # 2. INFOS MAQUETTE
    maquette = pv.maquette_campus
    info_data = [
        ["Campus :", maquette.campus.nom, "Année Académique :", maquette.annee_academique.libelle],
        ["Filière :", maquette.maquette_institutionnelle.filiere.nom, "Niveau :", maquette.maquette_institutionnelle.niveau.code],
    ]
    
    info_table = Table(info_data, colWidths=[3.5*cm, 6.5*cm, 3.5*cm, 4.5*cm])
    info_table.setStyle(TableStyle([
        ('FONTNAME', (0,0), (-1,-1), 'Helvetica'),
        ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold'),
        ('FONTNAME', (2,0), (2,-1), 'Helvetica-Bold'),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 1*cm))
    
    # 3. STATISTIQUES
    stats_data = [
        ["Total Étudiants Inscrits :", str(pv.nb_etudiants)],
        ["Étudiants Admis :", f"{pv.nb_admis} ({round((pv.nb_admis/pv.nb_etudiants)*100, 1)}%)" if pv.nb_etudiants else "0"],
        ["Étudiants Ajournés :", f"{pv.nb_ajournes} ({round((pv.nb_ajournes/pv.nb_etudiants)*100, 1)}%)" if pv.nb_etudiants else "0"],
        ["Moyenne Générale :", f"{pv.moyenne_generale:.2f}/20" if pv.moyenne_generale else "N/A"]
    ]
    stats_table = Table(stats_data, colWidths=[6*cm, 5*cm])
    stats_table.setStyle(TableStyle([
        ('FONTNAME', (0,0), (0,-1), 'Helvetica-Bold'),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(stats_table)
    elements.append(Spacer(1, 1.5*cm))
    
    # 4. SIGNATURES (Membres du jury)
    signatures_data = [
        ["Le Président du Jury", "Le Directeur d'Établissement", "La Scolarité"],
        ["", "", ""] # Espaces pour signer
    ]
    sig_table = Table(signatures_data, colWidths=[6*cm, 6*cm, 6*cm])
    sig_table.setStyle(TableStyle([
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('BOTTOMPADDING', (0,1), (-1,1), 50), # Espace de 50pts pour la signature manuscrite
    ]))
    elements.append(sig_table)
    
    doc.build(elements)
    pdf_content = buffer.getvalue()
    buffer.close()
    
    filename = f"PV_Jury_{maquette.campus.code}_{maquette.maquette_institutionnelle.filiere.code}_S{pv.semestre}.pdf"
    pv.fichier_pdf.save(filename, ContentFile(pdf_content), save=True)
    return True
