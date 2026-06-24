// src/scheduler.js — Birthday scheduling engine
'use strict';

const schedule = require('node-schedule');
const path     = require('path');
const fs       = require('fs');

const config   = require('./config');
const logger   = require('./logger');
const state    = require('./state');
const messages = require('./messages');

let wa = null; // set on start()

// ─── Helpers ──────────────────────────────────────────────────────────────
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function getMediaFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => exts.some(ext => f.toLowerCase().endsWith(ext)))
    .sort()
    .map(f => path.join(dir, f));
}

function scheduleJob(cronExpr, label, fn) {
  const job = schedule.scheduleJob({ rule: cronExpr, tz: config.timezone }, async () => {
    logger.sched('JOB', `Running: ${label}`);
    try {
      await fn();
    } catch (err) {
      logger.error('JOB', `Failed [${label}]: ${err.message}`);
    }
  });
  if (job) {
    state.registerJob(job);
    logger.sched('REG', `Registered: ${label} → [${cronExpr}]`);
  } else {
    logger.warn('REG', `Could not register: ${label} — cron: ${cronExpr}`);
  }
  return job;
}

// ─── Birthday date check ─────────────────────────────────────────────────
function isBirthdayToday() {
  const now = new Date();
  const mm  = String(now.getMonth() + 1).padStart(2, '0');
  const dd  = String(now.getDate()).padStart(2, '0');
  return `${mm}-${dd}` === config.birthdayDate;
}

function isBirthdayEve() {
  // Check if tomorrow is the birthday (for 10 PM–midnight portion)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const dd = String(tomorrow.getDate()).padStart(2, '0');
  return `${mm}-${dd}` === config.birthdayDate;
}

// ─── The main scheduler ───────────────────────────────────────────────────
function start(waClient) {
  wa = waClient;

  if (!config.enableScheduler) {
    logger.warn('SCHED', 'Scheduler disabled via DISABLE_SCHEDULER=true');
    return;
  }

  logger.sched('START', `Scheduling birthday messages for ${config.birthdayDate} (TZ: ${config.timezone})`);

  // ── 10:00 PM — "120 minutes left" — night BEFORE birthday ───────────────
  scheduleJob('0 22 * * *', '10:00 PM – 120min message', async () => {
    if (!isBirthdayEve()) return;
    await wa.sendText(messages.SPECIAL_MESSAGES[120]);
  });

  // ── 10:05–10:55 PM — Every 5 mins ────────────────────────────────────────
  for (let min = 5; min <= 55; min += 5) {
    const minsLeft = 120 - min - 5; // at 10:05 = 115, at 10:55 = 65
    const m = minsLeft;
    scheduleJob(`${min} 22 * * *`, `10:${String(min).padStart(2,'0')} PM – ${m}min`, async () => {
      if (!isBirthdayEve()) return;
      if (m === 60) {
        await wa.sendText(messages.SPECIAL_MESSAGES[60]);
      } else {
        await wa.sendText(messages.countdown5min(m));
      }
    });
  }

  // ── 11:00 PM — Switch to per-minute ──────────────────────────────────────
  scheduleJob('0 23 * * *', '11:00 PM – 60min special', async () => {
    if (!isBirthdayEve()) return;
    await wa.sendText(messages.SPECIAL_MESSAGES[60]);
  });

  // ── 11:01–11:59 PM — Every minute ─────────────────────────────────────────
  for (let min = 1; min <= 59; min++) {
    const minsLeft = 60 - min; // at 11:01 = 59, at 11:59 = 1
    const m = minsLeft;
    scheduleJob(`${min} 23 * * *`, `11:${String(min).padStart(2,'0')} PM – ${m}min`, async () => {
      if (!isBirthdayEve()) return;
      const special = messages.SPECIAL_MESSAGES[m];
      if (special) {
        await wa.sendText(special);
      } else {
        await wa.sendText(messages.countdown1min(m));
      }
    });
  }

  // ── 12:00 AM — BIRTHDAY EXPLOSION 🎂 ───────────────────────────────────
  scheduleJob('0 0 * * *', '12:00 AM – BIRTHDAY!', async () => {
    if (!isBirthdayToday()) return;
    await wa.sendText(messages.BIRTHDAY_OPENING);
    await delay(3000);
    // Reason #1 immediately
    await wa.sendText(messages.REASONS[0]);
  });

  // ── 12:05 AM → 8:15 AM — 99 reasons every 5 mins ─────────────────────
  // Reason index 1–98 (index 0 sent at midnight)
  for (let i = 1; i < messages.REASONS.length; i++) {
    const totalMins = i * 5;                          // 5, 10, 15...495
    const hh  = Math.floor(totalMins / 60);           // 0, 0, 0...8
    const mm  = totalMins % 60;                       // 5, 10, 15...15
    const idx = i;

    scheduleJob(`${mm} ${hh} * * *`, `Reason #${i + 1} at ${hh}:${String(mm).padStart(2,'0')}`, async () => {
      if (!isBirthdayToday()) return;
      await wa.sendText(messages.REASONS[idx]);
    });
  }

  // ── Birthday morning/evening reminders — cute love notes on birthday ─────────────────
  scheduleJob('0 9 * * *', 'Birthday morning reminder', async () => {
    if (!isBirthdayToday()) return;
    await wa.sendText(messages.getCuteReminder());
  });

  scheduleJob('0 18 * * *', 'Birthday evening reminder', async () => {
    if (!isBirthdayToday()) return;
    await wa.sendText(messages.getCuteReminder());
  });

  // ── Images — every 15 mins starting 12:10 AM ─────────────────────────
  const images = getMediaFiles(config.imagesDir, ['.jpg', '.jpeg', '.png', '.gif', '.webp']);
  logger.media('SCHED', `Found ${images.length} images`);

  images.forEach((imgPath, i) => {
    const totalMins = 10 + (i * 15);
    const hh = Math.floor(totalMins / 60);
    const mm = totalMins % 60;

    scheduleJob(`${mm} ${hh} * * *`, `Image #${i + 1}`, async () => {
      if (!isBirthdayToday()) return;
      await wa.sendMedia(imgPath, `💕 This photo reminded me of you...`);
    });
  });

  // ── Videos — every 30 mins starting 12:20 AM ─────────────────────────
  const videos = getMediaFiles(config.videosDir, ['.mp4', '.mov', '.avi', '.mkv', '.webm']);
  logger.media('SCHED', `Found ${videos.length} videos`);

  videos.forEach((vidPath, i) => {
    const totalMins = 20 + (i * 30);
    const hh = Math.floor(totalMins / 60);
    const mm = totalMins % 60;

    scheduleJob(`${mm} ${hh} * * *`, `Video #${i + 1}`, async () => {
      if (!isBirthdayToday()) return;
      await wa.sendMedia(vidPath, `🎬 Saved this for your birthday 💗`);
    });
  });

  // Update next events list for dashboard
  updateNextEvents();
  setInterval(updateNextEvents, 60_000); // refresh every minute

  logger.sched('START', `✅ Scheduler ready — ${state._scheduledJobs?.length || 0} jobs`);
}

function updateNextEvents() {
  const now  = new Date();
  const jobs = schedule.scheduledJobs;
  const upcoming = Object.entries(jobs)
    .map(([name, job]) => {
      const next = job.nextInvocation();
      return next ? { time: next.toISOString(), label: name, diff: next - now } : null;
    })
    .filter(Boolean)
    .filter(e => e.diff > 0)
    .sort((a, b) => a.diff - b.diff)
    .slice(0, 15)
    .map(e => ({ time: e.time, label: e.label }));
  state.setNextEvents(upcoming);
}

// ─── TEST HELPER — sends one message immediately ──────────────────────────
async function sendTestMessage(waClient) {
  logger.info('TEST', 'Sending test message...');
  await waClient.sendText(
    `🧪 *Birthday Bot Test* ✅\n\nBot is alive and connected!\nScheduled for: ${config.birthdayDate}\nTimezone: ${config.timezone}\nMedia: images=${getMediaFiles(config.imagesDir,['.jpg','.jpeg','.png','.gif','.webp']).length}, videos=${getMediaFiles(config.videosDir,['.mp4','.mov','.avi','.mkv']).length}\n\nEverything looks good! 🎂`
  );
}

module.exports = { start, sendTestMessage, isBirthdayToday, isBirthdayEve };
