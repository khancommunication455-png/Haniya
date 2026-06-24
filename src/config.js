// src/config.js — Central configuration
'use strict';

require('dotenv').config();
const path = require('path');

function required(key) {
  const val = process.env[key];
  if (!val || val === key) {
    console.error(`\n❌ Missing required env var: ${key}`);
    console.error(`   Copy .env.example to .env and fill it in.\n`);
    process.exit(1);
  }
  return val;
}

module.exports = {
  // WhatsApp target
  targetPhone: `${required('TARGET_PHONE')}@c.us`,

  // Birthday date MM-DD
  birthdayDate: process.env.BIRTHDAY_DATE || '06-25',

  // Timezone
  timezone: process.env.TZ || 'Asia/Karachi',

  // HTTP server
  port: parseInt(process.env.PORT || '3000', 10),

  // Admin password for dashboard
  adminPassword: process.env.ADMIN_PASSWORD || 'birthday2024',

  // Session storage path (persists across Railway restarts via volume)
  sessionDir: path.resolve(process.env.SESSION_DIR || './session'),

  // Media paths
  imagesDir: path.resolve('./media/images'),
  videosDir: path.resolve('./media/videos'),

  // Scheduling flags (can disable for testing)
  enableScheduler: process.env.DISABLE_SCHEDULER !== 'true',
};
