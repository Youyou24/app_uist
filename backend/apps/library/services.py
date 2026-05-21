"""
Services Library — conversion en PDF via LibreOffice headless.

Le binaire utilisé est `soffice` par défaut (configurable via settings.LIBREOFFICE_BIN).
Sur Windows : C:\\Program Files\\LibreOffice\\program\\soffice.exe
Sur Linux : /usr/bin/libreoffice ou /usr/bin/soffice
"""

import logging
import shutil
import subprocess
import tempfile
from pathlib import Path

from django.conf import settings

logger = logging.getLogger(__name__)


PDF_EXTENSIONS = {'pdf'}
# Formats que LibreOffice sait convertir vers PDF
CONVERTIBLE_EXTENSIONS = {
    'doc', 'docx', 'odt', 'rtf', 'txt',
    'ppt', 'pptx', 'odp',
    'xls', 'xlsx', 'ods', 'csv',
    'html', 'htm', 'epub',
    'jpg', 'jpeg', 'png', 'bmp', 'gif', 'tiff',
}


def get_libreoffice_bin() -> str:
    """Renvoie le binaire LibreOffice à exécuter (settings ou par défaut)."""
    return getattr(settings, 'LIBREOFFICE_BIN', 'soffice')


def extension(path: str | Path) -> str:
    return Path(path).suffix.lstrip('.').lower()


def convert_to_pdf(source_path: str | Path, timeout: int = 120) -> Path | None:
    """
    Convertit `source_path` en PDF via LibreOffice headless.
    Renvoie le chemin du PDF généré (fichier temporaire — l'appelant doit le déplacer)
    ou None si la conversion échoue.
    """
    source = Path(source_path)
    if not source.exists():
        logger.warning("convert_to_pdf: source introuvable %s", source)
        return None

    ext = extension(source)
    if ext in PDF_EXTENSIONS:
        # Déjà PDF : on copie tel quel dans le dossier temp pour homogénéité
        tmp_dir = Path(tempfile.mkdtemp(prefix='lib_pdf_'))
        dest = tmp_dir / source.name
        shutil.copy2(source, dest)
        return dest

    if ext not in CONVERTIBLE_EXTENSIONS:
        logger.info("convert_to_pdf: extension non supportée %s", ext)
        return None

    tmp_dir = Path(tempfile.mkdtemp(prefix='lib_pdf_'))
    bin_ = get_libreoffice_bin()
    try:
        result = subprocess.run(
            [bin_, '--headless', '--norestore', '--convert-to', 'pdf',
             '--outdir', str(tmp_dir), str(source)],
            capture_output=True,
            timeout=timeout,
            check=False,
        )
    except FileNotFoundError:
        logger.error("convert_to_pdf: binaire LibreOffice introuvable (%s)", bin_)
        return None
    except subprocess.TimeoutExpired:
        logger.error("convert_to_pdf: timeout sur %s", source.name)
        return None

    if result.returncode != 0:
        logger.error("convert_to_pdf: échec rc=%s stderr=%s",
                     result.returncode, result.stderr.decode('utf-8', errors='ignore')[:500])
        return None

    pdf_path = tmp_dir / (source.stem + '.pdf')
    if not pdf_path.exists():
        logger.error("convert_to_pdf: PDF non généré pour %s", source.name)
        return None

    return pdf_path
