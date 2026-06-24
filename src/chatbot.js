'use strict';

const logger = require('./logger');
const messages = require('./messages');

const FREEGROQ_API_URL = process.env.FREEGROQ_API_URL || 'https://api.freegroq.com/v1/chat/completions';
const FREEGROQ_MODEL = process.env.FREEGROQ_MODEL || 'groq-1.1-mini';
const FREEGROQ_API_KEY = process.env.FREEGROQ_API_KEY || '';

function isKado(text) {
  return /\bkado\b/i.test(text);
}

function buildSystemContent() {
  return [
    'You are a warm, romantic assistant writing as a loving partner to someone in Pakistan.',
    'Speak with soft Urdu/Hinglish touches, gentle romance, and affectionate reassurance.',
    'Do not mention any illness or that the sender is sick.',
    'When she says "kado", reply with "G Meri jawn" and then add a loving follow-up.',
    'If she asks a greeting, wish her a beautiful day and remind her she is cherished.',
    'If she asks about birthday plans or wishes, answer with excitement and tenderness.',
    'Keep replies short, sincere, and romantic. Use cute reminders naturally when it feels right.',
  ].join(' ');
}

function buildChatPayload(incomingText) {
  return {
    model: FREEGROQ_MODEL,
    messagepushs: [
      { role: 'system', content: buildSystemContent() },
      { role: 'user', content: incomingText },
    ],
    max_tokens: 140,
    temperature: 0.8,
    top_p: 0.95,
  };
}

async function callFreegroq(incomingText) {
  if (!FREEGROQ_API_KEY) {
    logger.warn('CHATBOT', 'FREEGROQ_API_KEY not set; falling back to built-in reply');
    return null;
  }

  try {
    const response = await fetch(FREEGROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${FREEGROQ_API_KEY}`,
      },
      body: JSON.stringify(buildChatPayload(incomingText)),
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('CHATBOT', `FreeGROQ API failed: ${response.status} ${errorText}`);
      return null;
    }

    const payload = await response.json();
    const choice = payload?.choices?.[0];
    const text = choice?.message?.content || choice?.text;
    if (!text) {
      logger.warn('CHATBOT', 'FreeGROQ response missing text');
      return null;
    }

    return String(text).trim();
  } catch (err) {
    logger.error('CHATBOT', `FreeGROQ request error: ${err.message}`);
    return null;
  }
}

function buildFallbackReply(incomingText) {
  if (isKado(incomingText)) {
    return 'G Meri jawn... tumhara kado mere dil mein hai, aur main tumhare saath mahsoos hoon har pal.';
  }

  const normalized = incomingText.trim().toLowerCase();
  if (/(good morning|morning|salam|hello|hi|hey|assalam)/i.test(normalized)) {
    return 'Good morning meri jaan 🌞\nTumhari muskurahat mere din ko noor bana deti hai. Pakistan mein bhi tum bahut khoobsurat lagti ho.';
  }
  if (/(happy birthday|birthday|bday)/i.test(normalized)) {
    return 'Happy birthday meray pyaar 🎂❤️\nMere dil ka har dhadkan tumhare liye hai, aur Pakistan ki har khushi tumhare naam.';
  }
  if (/(miss you|miss u|missing you)/i.test(normalized)) {
    return 'Main bhi tumhein bahut yaad karta hoon ❤️\nHar pal tumhare saath hone ka ehsaas ho raha hai, chahe door hi kyun na ho.';
  }

  return messages.getRomanticReply();
}

async function generateReply(incomingText) {
  const cleaned = String(incomingText || '').trim();
  if (!cleaned) return null;

  if (isKado(cleaned)) {
    return buildFallbackReply(cleaned);
  }

  const aiReply = await callFreegroq(cleaned);
  if (aiReply) return aiReply;

  return buildFallbackReply(cleaned);
}

module.exports = {
  generateReply,
};
