// src/index.js — Entry point
'use strict';

const fs     = require('fs');
const path   = require('path');
const config = require('./config');
const logger = require('./logger');

// ─── Ensure dirs exist ────────────────────────────────────────────────────
[config.sessionDir, config.imagesDir, config.videosDir].forEach(dir => {
  fs.mkdirSync(dir, { recursive: true });
});

logger.info('BOOT', '🎂 Birthday Bot v2 starting...');
logger.info('BOOT', `Target phone : ${config.targetPhone}`);
logger.info('BOOT', `Birthday date: ${config.birthdayDate}`);
logger.info('BOOT', `Timezone     : ${config.timezone}`);
logger.info('BOOT', `Session dir  : ${config.sessionDir}`);
logger.info('BOOT', `Port         : ${config.port}`);

// ─── Start HTTP server first (Railway needs a port to bind quickly) ───────
const server = require('./server');
server.start();

// ─── Start WhatsApp client ─────────────────────────────────────────────────
const wa = require('./whatsapp');
wa.init();

// ─── Graceful shutdown ─────────────────────────────────────────────────────
const state = require('./state');
async function shutdown(signal) {
  logger.warn('BOOT', `Received ${signal} — shutting down gracefully`);
  state.cancelAllJobs();
  process.exit(0);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
process.on('uncaughtException',  err => logger.error('CRASH', err.message, err.stack));
process.on('unhandledRejection', err => logger.error('CRASH', String(err)));
