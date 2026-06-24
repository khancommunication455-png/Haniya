// src/logger.js — Structured logger with timestamps
'use strict';

const levels = { INFO: '✅', WARN: '⚠️ ', ERROR: '❌', DEBUG: '🔍', BOT: '🤖', SCHED: '📅', MEDIA: '📸' };

function log(level, tag, msg, data) {
  const ts = new Date().toISOString().replace('T', ' ').split('.')[0];
  const icon = levels[level] || '  ';
  const line = `[${ts}] ${icon} [${tag}] ${msg}`;
  if (data) {
    console.log(line, typeof data === 'object' ? JSON.stringify(data) : data);
  } else {
    console.log(line);
  }
  // Store last 500 log lines in memory for dashboard
  logger._logs.push({ ts, level, tag, msg, data: data ? String(data) : undefined });
  if (logger._logs.length > 500) logger._logs.shift();
}

const logger = {
  _logs: [],
  info:  (tag, msg, data) => log('INFO',  tag, msg, data),
  warn:  (tag, msg, data) => log('WARN',  tag, msg, data),
  error: (tag, msg, data) => log('ERROR', tag, msg, data),
  debug: (tag, msg, data) => log('DEBUG', tag, msg, data),
  bot:   (tag, msg, data) => log('BOT',   tag, msg, data),
  sched: (tag, msg, data) => log('SCHED', tag, msg, data),
  media: (tag, msg, data) => log('MEDIA', tag, msg, data),
  getLogs: (n = 100) => logger._logs.slice(-n),
};

module.exports = logger;
