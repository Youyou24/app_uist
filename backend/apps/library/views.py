"""
Views Library - Mini-bibliothèque documentaire
URLs: /api/v1/library/
"""

import logging
import shutil
from pathlib import Path

from django.core.files import File
from django.db.models import Q
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import Document, Telechargement
from .serializers import DocumentSerializer, DocumentListSerializer
from .services import convert_to_pdf, extension, PDF_EXTENSIONS
from apps.users.permissions import IsAdministratif

logger = logging.getLogger(__name__)


class DocumentViewSet(viewsets.ModelViewSet):
    queryset = Document.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return DocumentListSerializer
        return DocumentSerializer

    def get_permissions(self):
        if self.action in ['update', 'partial_update', 'destroy', 'publier', 'depublier']:
            return [IsAdministratif()]
        # Enseignants et admins peuvent créer des documents
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        qs = Document.objects.all().select_related('filiere', 'uploade_par', 'annee_academique')

        # Périmètre selon rôle
        if user.role == 'ETUDIANT':
            try:
                filiere = user.profile_etudiant.filiere
                qs = qs.filter(filiere=filiere, est_publie=True)
            except Exception:
                qs = qs.filter(est_publie=True)
        elif user.role == 'PARENT':
            qs = qs.filter(est_publie=True)
        elif user.role == 'ENSEIGNANT':
            qs = qs.filter(Q(est_publie=True) | Q(uploade_par=user))
        # DG, DIRECTEUR, SCOLARITE, etc. voient tout

        # Filtres query params
        p = self.request.query_params
        if p.get('type_document'):
            qs = qs.filter(type_document=p['type_document'])
        if p.get('niveau'):
            qs = qs.filter(niveau=p['niveau'])
        if p.get('acces'):
            qs = qs.filter(acces=p['acces'])
        if p.get('search'):
            qs = qs.filter(
                Q(titre__icontains=p['search']) | Q(description__icontains=p['search'])
            )

        return qs.order_by('-date_upload')

    def perform_create(self, serializer):
        fichier = self.request.FILES.get('fichier')
        if not fichier:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'fichier': 'Le fichier est obligatoire'})
        taille = fichier.size
        fmt = fichier.name.rsplit('.', 1)[-1].upper() if '.' in fichier.name else ''
        document = serializer.save(
            uploade_par=self.request.user,
            taille_fichier=taille,
            format_fichier=fmt,
            est_publie=self.request.user.is_administratif,
        )
        self._generate_pdf_version(document)

    def _generate_pdf_version(self, document: Document) -> None:
        """Génère (ou copie) la version PDF du document via LibreOffice headless."""
        if not document.fichier:
            return
        source_path = Path(document.fichier.path)
        ext = extension(source_path)

        # Cas 1 : déjà un PDF -> on pointe fichier_pdf vers le même fichier
        if ext in PDF_EXTENSIONS:
            with source_path.open('rb') as f:
                document.fichier_pdf.save(source_path.name, File(f), save=False)
            document.conversion_status = Document.ConversionStatus.SKIPPED
            document.save(update_fields=['fichier_pdf', 'conversion_status'])
            return

        # Cas 2 : conversion via LibreOffice
        pdf_tmp = convert_to_pdf(source_path)
        if pdf_tmp is None:
            document.conversion_status = Document.ConversionStatus.FAILED
            document.save(update_fields=['conversion_status'])
            logger.warning("Conversion PDF échouée pour document %s (%s)", document.id, source_path.name)
            return

        try:
            with pdf_tmp.open('rb') as f:
                document.fichier_pdf.save(pdf_tmp.name, File(f), save=False)
            document.conversion_status = Document.ConversionStatus.DONE
            document.save(update_fields=['fichier_pdf', 'conversion_status'])
        finally:
            shutil.rmtree(pdf_tmp.parent, ignore_errors=True)

    @action(detail=True, methods=['post'])
    def publier(self, request, pk=None):
        """POST /api/v1/library/documents/{id}/publier/"""
        doc = self.get_object()
        if not request.user.is_administratif:
            return Response({'error': 'Permission refusée'}, status=status.HTTP_403_FORBIDDEN)
        doc.est_publie = True
        doc.save(update_fields=['est_publie'])
        return Response({'status': 'Document publié', 'est_publie': True})

    @action(detail=True, methods=['post'])
    def depublier(self, request, pk=None):
        """POST /api/v1/library/documents/{id}/depublier/"""
        doc = self.get_object()
        if not request.user.is_administratif:
            return Response({'error': 'Permission refusée'}, status=status.HTTP_403_FORBIDDEN)
        doc.est_publie = False
        doc.save(update_fields=['est_publie'])
        return Response({'status': 'Document dépublié', 'est_publie': False})

    @action(detail=True, methods=['post'])
    def telecharger(self, request, pk=None):
        """POST /api/v1/library/documents/{id}/telecharger/"""
        doc = self.get_object()
        if not doc.est_publie and doc.uploade_par != request.user and not request.user.is_administratif:
            return Response({'error': 'Document non disponible'}, status=status.HTTP_403_FORBIDDEN)

        Telechargement.objects.create(
            document=doc,
            utilisateur=request.user,
            ip_address=request.META.get('REMOTE_ADDR')
        )
        doc.nb_telechargements += 1
        doc.save(update_fields=['nb_telechargements'])

        # Privilégier le PDF converti pour un affichage homogène
        target = doc.fichier_pdf if doc.fichier_pdf else doc.fichier
        url = request.build_absolute_uri(target.url) if target else None
        return Response({
            'url': url,
            'url_original': request.build_absolute_uri(doc.fichier.url) if doc.fichier else None,
            'titre': doc.titre,
            'format': 'PDF' if doc.fichier_pdf else doc.format_fichier,
            'taille': doc.taille_fichier,
            'conversion_status': doc.conversion_status,
        })
