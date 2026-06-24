// src/whatsapp.js — WhatsApp client with persistent session + auto-reconnect
'use strict';

const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const QRCode  = require('qrcode');
const path    = require('path');
const fs      = require('fs');

const config = require('./config');
const logger = require('./logger');
const state  = require('./state');

// ─── Retry config ─────────────────────────────────────────────────────────
const RECONNECT_DELAYS = [5000, 10000, 30000, 60000, 120000]; // ms between retries
let reconnectAttempt = 0;
let reconnectTimer   = null;
let client           = null;

// ─── Create client ────────────────────────────────────────────────────────
function createClient() {
  return new Client({
    authStrategy: new LocalAuth({
      clientId:   'birthday-bot',
      dataPath:   config.sessionDir,   // persisted on Railway volume
    }),
    puppeteer: {
      headless:  true,
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-crashpad',
        '--no-first-run',
        '--no-zygote',
        '--single-process',      // critical for Railway/Docker
        '--disable-gpu',
        '--disable-extensions',
        '--disable-background-networking',
      ],
    },
  });
}

// ─── Attach all event listeners ───────────────────────────────────────────
function attachEvents(c) {

  c.on('qr', async (qr) => {
    logger.info('WA', 'QR code generated — scan with WhatsApp');
    qrcode.generate(qr, { small: true });

    // Generate data URL for web dashboard
    try {
      const dataUrl = await QRCode.toDataURL(qr, { width: 300, margin: 2 });
      state.setQR(qr, dataUrl);
    } catch (err) {
      state.setQR(qr, null);
    }
  });

  c.on('loading_screen', (percent, message) => {
    logger.info('WA', `Loading ${percent}% — ${message}`);
  });

  c.on('authenticated', () => {
    logger.info('WA', '✅ Authenticated! Session saved.');
    reconnectAttempt = 0; // reset retry counter on success
  });

  c.on('auth_failure', (msg) => {
    logger.error('WA', `Auth failed: ${msg}`);
    state.setStatus('error');
    // Clear corrupted session so next restart gets a fresh QR
    clearSession();
  });

  c.on('ready', () => {
    logger.info('WA', `✅ WhatsApp ready! Target: ${config.targetPhone}`);
    state.setConnected();
    reconnectAttempt = 0;

    // Trigger scheduler
    const scheduler = require('./scheduler');
    scheduler.start(c);
  });

  c.on('disconnected', (reason) => {
    logger.warn('WA', `Disconnected: ${reason}`);
    state.setDisconnected();

    // Stop scheduler
    state.cancelAllJobs();

    // Schedule reconnect
    scheduleReconnect();
  });

  c.on('message', async (msg) => {
    logger.debug('WA', `Incoming message from ${msg.from}`);
    if (msg.fromMe) return;
    if (msg.from !== config.targetPhone) return;
    if (!msg.body || !msg.body.trim()) return;

    try {
      const chatbot = require('./chatbot');
      const reply = await chatbot.generateReply(msg.body);
      if (reply) {
        await sendText(reply);
      }
    } catch (err) {
      logger.error('CHAT', `Failed to generate reply: ${err.message}`);
    }
  });
}

// ─── Reconnect with exponential backoff ───────────────────────────────────
function scheduleReconnect() {
  if (reconnectTimer) return; // already scheduled

  const delay = RECONNECT_DELAYS[Math.min(reconnectAttempt, RECONNECT_DELAYS.length - 1)];
  reconnectAttempt++;

  logger.info('WA', `Reconnecting in ${delay / 1000}s (attempt #${reconnectAttempt})...`);

  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    await init();
  }, delay);
}

// ─── Clear session (on auth failure) ─────────────────────────────────────
function clearSession() {
  try {
    const sessionPath = path.join(config.sessionDir, 'session-birthday-bot');
    if (fs.existsSync(sessionPath)) {
      fs.rmSync(sessionPath, { recursive: true, force: true });
      logger.warn('WA', 'Cleared corrupt session — will show fresh QR on restart');
    }
  } catch (err) {
    logger.error('WA', `Failed to clear session: ${err.message}`);
  }
}

// ─── Init / destroy cycle ─────────────────────────────────────────────────
async function init() {
  logger.info('WA', 'Initializing WhatsApp client...');
  state.setStatus('starting');

  if (client) {
    try { await client.destroy(); } catch(_) {}
    client = null;
  }

  client = createClient();
  attachEvents(client);

  try {
    await client.initialize();
  } catch (err) {
    logger.error('WA', `Init error: ${err.message}`);
    state.setStatus('error');
    scheduleReconnect();
  }
}

// ─── Public send helpers ──────────────────────────────────────────────────
async function sendText(message, target = config.targetPhone) {
  if (!state.isConnected || !client) {
    logger.warn('SEND', 'Not connected — queuing failed, message dropped');
    state.recordError();
    return false;
  }
  try {
    await client.sendMessage(target, message);
    state.recordSent('text', message);
    logger.bot('SEND', `Text sent: ${message.substring(0, 60)}...`);
    return true;
  } catch (err) {
    logger.error('SEND', `Text failed: ${err.message}`);
    state.recordError();
    return false;
  }
}

async function sendMedia(filePath, caption = '', target = config.targetPhone) {
  if (!state.isConnected || !client) {
    logger.warn('SEND', 'Not connected — media dropped');
    state.recordError();
    return false;
  }
  if (!fs.existsSync(filePath)) {
    logger.warn('MEDIA', `File not found: ${filePath}`);
    return false;
  }
  try {
    const media = MessageMedia.fromFilePath(filePath);
    await client.sendMessage(target, media, { caption });
    state.recordSent('media', caption || path.basename(filePath), true);
    logger.media('SEND', `Media sent: ${path.basename(filePath)}`);
    return true;
  } catch (err) {
    logger.error('SEND', `Media failed: ${err.message}`);
    state.recordError();
    return false;
  }
}

module.exports = { init, sendText, sendMedia };
