"""
Configuration Django - UIST-2ITS Backend
Basé sur: architecture-v2.md Section 2 et 3
"""

import os
from pathlib import Path
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = os.getenv('SECRET_KEY', 'django-insecure-change-in-production')

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = os.getenv('DEBUG', 'True').lower() == 'true'

ALLOWED_HOSTS = os.getenv('ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',')

# Application definition
DJANGO_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    # Note: django.contrib.postgres retiré - on utilise MySQL via WAMP
]

THIRD_PARTY_APPS = [
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'corsheaders',
    'django_filters',
    'channels',
    'drf_spectacular',  # Documentation API
    # storages retiré - on utilise le stockage local en dev
]

# Apps UIST-2ITS - Ordre important pour dépendances
LOCAL_APPS = [
    'apps.core',
    'apps.users',
    'apps.maquettes',     # Gestion maquettes et crédits
    'apps.credits',         # Suivi crédits étudiants
    'apps.academic',        # Structure académique
    'apps.notes',           # Workflow notes
    'apps.scheduling',      # EDT et disponibilités
    'apps.finance',         # Frais et paiements
    'apps.reporting',       # Bulletins et PV
    'apps.library',         # Mini-bibliothèque
    'apps.notifications',   # WebSocket et push
    'apps.audit',           # Traçabilité
]

INSTALLED_APPS = DJANGO_APPS + THIRD_PARTY_APPS + LOCAL_APPS

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',  # En premier
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'apps.audit.middleware.AuditLogMiddleware',  # Traçage requêtes
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

# ASGI pour Channels (WebSocket)
ASGI_APPLICATION = 'config.asgi.application'

# WSGI
WSGI_APPLICATION = 'config.wsgi.application'

# Database - MySQL via XAMPP/WAMP/phpMyAdmin (par défaut) ou SQLite (USE_SQLITE=1)
# Pré-requis Django 5 : MariaDB >= 10.5 ou MySQL >= 8.0
# Si XAMPP < 8.2.12, son MariaDB intégré (10.4) ne suffit pas — voir README.
if os.getenv('USE_SQLITE', '0') == '1':
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
        }
    }
else:
    DATABASES = {
        'default': {
            # Backend MariaDB 10.4-compatible (XAMPP < 8.2.12).
            # Pour MariaDB >= 10.5 / MySQL >= 8.0, repasser à 'django.db.backends.mysql'.
            'ENGINE': 'config.db_backends.mariadb104',
            'NAME': os.getenv('DB_NAME', 'uist2its'),
            'USER': os.getenv('DB_USER', 'root'),
            'PASSWORD': os.getenv('DB_PASSWORD', ''),
            'HOST': os.getenv('DB_HOST', '127.0.0.1'),
            'PORT': os.getenv('DB_PORT', '3306'),
            'OPTIONS': {
                # utf8mb4 = vrai UTF-8 (émojis, caractères africains, accents).
                # Le charset ici est utilisé par PyMySQL/mysqlclient pour SET NAMES
                # côté driver — pas besoin de SET NAMES manuel dans init_command.
                'charset': 'utf8mb4',
                # init_command ne supporte qu'UN seul statement (PyMySQL n'accepte
                # pas les multi-statements par défaut).
                'init_command': "SET sql_mode='STRICT_TRANS_TABLES'",
            },
        }
    }

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
        'OPTIONS': {'min_length': 8}
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

# Modèle utilisateur custom
AUTH_USER_MODEL = 'users.Utilisateur'

# Internationalization
LANGUAGE_CODE = 'fr-fr'
TIME_ZONE = 'Africa/Abidjan'  # Côte d'Ivoire
USE_I18N = True
USE_TZ = True

# Static files (CSS, JavaScript, Images)
STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

# Media files (uploads utilisateurs)
MEDIA_URL = 'media/'
MEDIA_ROOT = BASE_DIR / 'media'

# Default primary key field type
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# ============================================
# DJANGO REST FRAMEWORK CONFIGURATION
# ============================================

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ],
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
    ],
    'DEFAULT_PARSER_CLASSES': [
        'rest_framework.parsers.JSONParser',
        'rest_framework.parsers.MultiPartParser',
        'rest_framework.parsers.FormParser',
    ],
}

# ============================================
# JWT CONFIGURATION (architecture-v2.md)
# Access: 15 minutes, Refresh: 7 days
# ============================================

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=int(os.getenv('JWT_ACCESS_MINUTES', 15))),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=int(os.getenv('JWT_REFRESH_DAYS', 7))),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
    'VERIFYING_KEY': None,
    'AUTH_HEADER_TYPES': ('Bearer',),
    'AUTH_HEADER_NAME': 'HTTP_AUTHORIZATION',
    'USER_ID_FIELD': 'id',
    'USER_ID_CLAIM': 'user_id',
    'USER_AUTHENTICATION_RULE': 'rest_framework_simplejwt.authentication.default_user_authentication_rule',
    'AUTH_TOKEN_CLASSES': ('rest_framework_simplejwt.tokens.AccessToken',),
    'TOKEN_TYPE_CLAIM': 'token_type',
    'TOKEN_USER_CLASS': 'rest_framework_simplejwt.models.TokenUser',
    'JTI_CLAIM': 'jti',
}

# ============================================
# CHANNELS (WebSocket) - InMemory pour dev (pas besoin de Redis)
# ============================================

CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels.layers.InMemoryChannelLayer',
    },
}

# ============================================
# CELERY - Tâches asynchrones (désactivé en dev local)
# ============================================

CELERY_BROKER_URL = os.getenv('CELERY_BROKER_URL', 'memory://')
CELERY_RESULT_BACKEND = os.getenv('CELERY_RESULT_BACKEND', 'cache+memory://')
CELERY_ACCEPT_CONTENT = ['json']
CELERY_TASK_SERIALIZER = 'json'
CELERY_RESULT_SERIALIZER = 'json'
CELERY_TIMEZONE = TIME_ZONE

# ============================================
# CACHES - Mémoire locale (dev sans Redis)
# ============================================

CACHES = {
    'default': {
        'BACKEND': 'django.core.cache.backends.locmem.LocMemCache',
        'LOCATION': 'uist2its-cache',
    }
}

SESSION_ENGINE = 'django.contrib.sessions.backends.db'

# ============================================
# CORS - Frontend React
# ============================================

# En développement: autoriser toutes les origines locales
CORS_ALLOW_ALL_ORIGINS = DEBUG  # True en dev, False en prod

CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]

CORS_ALLOW_CREDENTIALS = True

CORS_ALLOW_HEADERS = [
    'accept',
    'accept-encoding',
    'authorization',
    'content-type',
    'dnt',
    'origin',
    'user-agent',
    'x-csrftoken',
    'x-requested-with',
]

CORS_ALLOW_METHODS = [
    'DELETE',
    'GET',
    'OPTIONS',
    'PATCH',
    'POST',
    'PUT',
]

# Force trailing slashes for DRF router consistency
APPEND_SLASH = True

# ============================================
# FILE STORAGE - Local (dev avec WAMP)
# En production: passer à MinIO/S3
# ============================================

DEFAULT_FILE_STORAGE = 'django.core.files.storage.FileSystemStorage'
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# ============================================
# EMAIL CONFIGURATION (pour notifications)
# ============================================

EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = os.getenv('EMAIL_HOST', 'smtp.gmail.com')
EMAIL_PORT = int(os.getenv('EMAIL_PORT', 587))
EMAIL_USE_TLS = os.getenv('EMAIL_USE_TLS', 'True').lower() == 'true'
EMAIL_HOST_USER = os.getenv('EMAIL_HOST_USER', '')
EMAIL_HOST_PASSWORD = os.getenv('EMAIL_HOST_PASSWORD', '')
DEFAULT_FROM_EMAIL = os.getenv('DEFAULT_FROM_EMAIL', 'noreply@uist.ci')

# ============================================
# LOGGING
# ============================================

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'verbose': {
            'format': '{levelname} {asctime} {module} {message}',
            'style': '{',
        },
    },
    'handlers': {
        'file': {
            'level': 'INFO',
            'class': 'logging.FileHandler',
            'filename': BASE_DIR / 'logs' / 'django.log',
            'formatter': 'verbose',
        },
        'console': {
            'level': 'DEBUG',
            'class': 'logging.StreamHandler',
            'formatter': 'verbose',
        },
    },
    'loggers': {
        'django': {
            'handlers': ['file', 'console'],
            'level': 'INFO',
            'propagate': True,
        },
        'apps': {
            'handlers': ['file', 'console'],
            'level': 'DEBUG',
            'propagate': True,
        },
    },
}

# ============================================
# SPECTACULAR - Documentation API
# ============================================

SPECTACULAR_SETTINGS = {
    'TITLE': 'UIST-2ITS API',
    'DESCRIPTION': 'API du Système de Gestion Universitaire UIST-2ITS',
    'VERSION': '2.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
}

# ============================================
# UIST-2ITS SPECIFIC SETTINGS
# ============================================

# Seuil crédits CAMES Côte d'Ivoire (30 CECT / semestre)
UIST_CREDITS_MIN_SEMESTRE = 30
UIST_CREDITS_PASSAGE_AVEC_DETTES = 0.80  # 80% des crédits annuels
UIST_SEUIL_VALIDATION_UE = 10.00

# Seuil d'ajournement : < 48 crédits annuels sur 60 = Ajourné
UIST_SEUIL_AJOURNEMENT_ANNUEL = 48

# Mentions CAMES Côte d'Ivoire (du plus haut au plus bas)
UIST_MENTIONS = {
    'EXCELLENTE': {'min': 20.0, 'label': 'Excellente'},
    'TRES_BIEN': {'min': 16.0, 'label': 'Très Bien'},
    'BIEN': {'min': 14.0, 'label': 'Bien'},
    'ASSEZ_BIEN': {'min': 12.0, 'label': 'Assez Bien'},
    'PASSABLE': {'min': 10.0, 'label': 'Passable'},
    'AJOURNE': {'min': 0.0, 'label': 'Ajourné'},
}
