/**
 * Configuration PM2 pour UIST-2ITS
 *
 * Usage :
 *   pm2 start ecosystem.config.cjs
 *   pm2 logs              # voir les logs
 *   pm2 status            # état des process
 *   pm2 stop all          # arrêter
 *   pm2 restart all       # relancer
 *   pm2 delete all        # supprimer de PM2
 *
 * Backend  : Django runserver (ASGI via Channels) sur :8000
 * Frontend : Vite dev server sur :5173
 */

const path = require('path');

const PYTHON = path.join(__dirname, 'backend', 'env', 'Scripts', 'python.exe');
const VITE = path.join(__dirname, 'frontend', 'node_modules', 'vite', 'bin', 'vite.js');

module.exports = {
  apps: [
    {
      name: 'uist-backend',
      cwd: path.join(__dirname, 'backend'),
      script: 'manage.py',
      args: 'runserver 0.0.0.0:8000',
      interpreter: PYTHON,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        PYTHONUNBUFFERED: '1',
        DJANGO_SETTINGS_MODULE: 'config.settings',
      },
      out_file: './logs/pm2-backend-out.log',
      error_file: './logs/pm2-backend-error.log',
      merge_logs: true,
      time: true,
    },
    {
      name: 'uist-frontend',
      cwd: path.join(__dirname, 'frontend'),
      script: VITE,
      args: '--host 0.0.0.0 --port 5173',
      interpreter: 'node',
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      out_file: './logs/pm2-frontend-out.log',
      error_file: './logs/pm2-frontend-error.log',
      merge_logs: true,
      time: true,
    },
  ],
};
