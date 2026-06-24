// src/messages.js — All birthday message content
'use strict';

// ─── 99 REASONS ──────────────────────────────────────────────────────────────
const REASONS = [
  "1. Your smile lights up every room you walk into 🌟",
  "2. The way you laugh at your own jokes before finishing them 😂",
  "3. Your incredible kindness to everyone around you 💝",
  "4. How you make every ordinary moment feel magical ✨",
  "5. Your strength when things get tough 💪",
  "6. The warmth in your eyes when you're happy 👀",
  "7. The way you care about people so deeply ❤️",
  "8. Your beautiful, unique way of seeing the world 🌍",
  "9. How you remember the little things that matter 🌸",
  "10. Your passion for everything you love 🔥",
  "11. The sound of your voice — my favorite sound 🎵",
  "12. How you make me want to be a better person every day 🌱",
  "13. Your silly dance moves when no one's watching 💃",
  "14. The courage you show, even when you're scared 🦁",
  "15. How you light up when talking about things you love 💡",
  "16. Your random, wonderful thoughts at 2 AM 🌙",
  "17. The way you hug — like you really mean it 🤗",
  "18. Your ability to find beauty in small things 🌺",
  "19. How patient you are with me 😇",
  "20. Your honesty, even when it's hard 🪞",
  "21. The way your face scrunches when you're thinking 🤔",
  "22. How you make every place feel like home 🏠",
  "23. Your stubborn commitment to doing what's right ⚖️",
  "24. The sparkle in your eyes when you're excited ✨",
  "25. How you forgive so gracefully 🕊️",
  "26. Your taste in music that always matches the mood 🎶",
  "27. The way you say my name 🥰",
  "28. Your perfectly imperfect way of doing things 🌈",
  "29. How you show up for people you love 💼",
  "30. Your curiosity about everything 🔍",
  "31. The way you handle tough days with grace 🌊",
  "32. Your generous heart that gives without expecting 🎁",
  "33. How your presence makes everything better 🌤️",
  "34. The warmth of your smile first thing in the morning ☀️",
  "35. Your ability to make anyone feel welcome 🤝",
  "36. How fiercely you protect those you love 🛡️",
  "37. Your sense of humor that catches me off guard every time 😄",
  "38. The way you roll your eyes (even that I love) 😏",
  "39. How you turn ordinary days into memories 📸",
  "40. Your ambition and drive that inspires me 🚀",
  "41. The way you get excited about your favorite things 🎉",
  "42. How you never give up, even when it's hard 🏆",
  "43. Your soft side that you only show to those you trust 🦋",
  "44. The way you smell — like home and happiness 🌸",
  "45. How you make me feel seen and understood 👁️",
  "46. Your creativity that surprises me constantly 🎨",
  "47. The way you overthink things (it shows how much you care) 💭",
  "48. How you've grown and evolved — I've watched and I'm in awe 🌻",
  "49. Your voice when you sing along to songs 🎤",
  "50. The way you hold my hand — like you won't let go 🤝",
  "51. How you make everything fun, even the boring stuff 🎲",
  "52. Your intelligence — it amazes me every day 🧠",
  "53. The way you blush when you get a compliment 🌹",
  "54. How you love animals and they love you back 🐾",
  "55. Your kindness to strangers 🌍",
  "56. The way you get lost in a good story 📖",
  "57. How your eyes tell stories your words don't 👁️",
  "58. Your ability to make difficult things look easy 💫",
  "59. The way you comfort people in pain 🤍",
  "60. How you handle change so gracefully 🌊",
  "61. Your morning energy (even when I don't have any) ☕",
  "62. The way you dress — effortlessly beautiful every time 👗",
  "63. How food tastes better when I share it with you 🍽️",
  "64. Your way of calming me down when I'm stressed 🧘",
  "65. The way you dream big and believe it can happen 🌠",
  "66. How you remember birthdays, anniversaries, little dates 📅",
  "67. Your voice on the phone — the first thing I want to hear 📞",
  "68. The way you get competitive in the cutest way 🏅",
  "69. How you talk about your dreams with fire in your eyes 🔥",
  "70. Your loyalty — once you love someone, it's forever 💎",
  "71. The way you say sorry — genuinely, from the heart 💙",
  "72. How you find silver linings in every storm 🌈",
  "73. Your warmth that reaches people from across the room 🕯️",
  "74. The way you pick me up when I'm feeling low 🫂",
  "75. How you make me laugh harder than anyone else 😂",
  "76. Your quiet confidence — you don't need to announce it 👑",
  "77. The way your face softens when you're around kids 👶",
  "78. How you listen — really, truly listen 👂",
  "79. Your ability to keep secrets and be trusted 🔐",
  "80. The way you celebrate other people's wins 🎊",
  "81. How you take care of yourself — it shows self-love 💆",
  "82. Your taste in movies — always just right 🎬",
  "83. The way you love deeply and completely 💗",
  "84. How you make the world a better place just by being in it 🌎",
  "85. Your ability to start over after falling 🌱",
  "86. The way you find humor in hard situations 😄",
  "87. How you trust your instincts — and they're always right 🧭",
  "88. Your wild, wonderful imagination 💭",
  "89. The way you look when you're focused on something 🎯",
  "90. How you believe in me even when I don't 🙏",
  "91. Your handwriting — it's so perfectly you ✍️",
  "92. The way you decorate your space — it shows who you are 🏡",
  "93. How you make time for the people who matter 🕰️",
  "94. Your sensitivity — it's a superpower, not a weakness 💎",
  "95. The way you grow from every experience 🌿",
  "96. How you fight for what you believe in ⚡",
  "97. Your beautiful, complicated, wonderful mind 🧠",
  "98. The way you make me feel like the luckiest person alive 🍀",
  "99. Everything you are, everything you've been, everything you'll become — I love all of it. Happy Birthday, my love! 🎂❤️🎉",
];

// ─── COUNTDOWN TEMPLATES ─────────────────────────────────────────────────────
function countdown5min(mins) {
  const hearts = ['💕', '💗', '💝', '💖', '💞'];
  const h = hearts[Math.floor(Math.random() * hearts.length)];
  return `⏰ *${mins} minutes* until your birthday...\n\nI'm counting every second, thinking only of you ${h}\n\nGet ready for something special tonight 🌙`;
}

function countdown1min(mins) {
  if (mins > 30)  return `🕐 *${mins} minutes* to go...\n💫 Getting closer... I wish I could be there with you right now 💗`;
  if (mins > 10)  return `⚡ *${mins} minutes!!*\n🔥 Can you feel it? Almost time!! 🎂`;
  if (mins > 5)   return `🚨 *${mins} MINUTES!!*\nI'm SO excited for you!! 🎉 Get ready...`;
  return `💥 *${mins} minute${mins !== 1 ? 's' : ''}!!*\nALMOST THERE!!! 🎂🎉🎊`;
}

const CUTE_REMINDERS = [
  '💕 Good morning meri jaan — don\'t forget to smile today. Your happiness is my favorite memory in the making.',
  '✨ A little sweet reminder: you are beautiful, loved, and the most special person in my world.',
  '🌸 Don\'t skip your favorite chai today — I wish I could make it for you right now. Every sip should remind you of my love.',
  '💌 Tumhari khushi mere liye sab kuch hai. Aaj ka din tumhare liye chamkega, main hamesha tumhare saath hoon.',
];

const ROMANTIC_FALLBACKS = [
  'Tumhari yaad aaj bhi mere dil ko halke se chhoo gayi. Bahut pyaar karta hoon tumse.',
  'G Meri jawn, tumhari har baat mujhe khush kar deti hai. Tum bohat khoobsurat ho.',
  'Har subah tumhara naam lene se din shuru hota hai. Tum dreamy ho, aur main tumhara fan hoon.',
  'Aaj ka reminder: tum ho, main hoon, pyaar hai, aur sab thik hai. ☀️',
];

function getCuteReminder() {
  return CUTE_REMINDERS[Math.floor(Math.random() * CUTE_REMINDERS.length)];
}

function getRomanticReply() {
  return ROMANTIC_FALLBACKS[Math.floor(Math.random() * ROMANTIC_FALLBACKS.length)];
}

const SPECIAL_MESSAGES = {
  120: `🌙 *Hey beautiful...*\n\nExactly 2 hours until it's YOUR day 🎂\n\nI have something special ready just for you. Stay up — it's worth it 💌\n\nI love you more than you know 💕`,

  60: `🎯 *ONE HOUR LEFT!!*\n\n60 minutes until you officially become a year older (and even more beautiful 😍)\n\nMidnight is so close... I hope you're feeling all the love I'm sending your way 💝\n\nStay awake!! 🌙`,

  30: `✨ *30 MINUTES!!*\n\nHalf an hour until it's your birthday! 🎂\n\nYou mean everything to me. Tonight is all about you. I've got 99 reasons why I love you lined up... ready to be delivered 💌\n\n#getexcited 🥳`,

  10: `⚡ *10 MINUTES!!*\n\nI'm literally shaking with excitement for you!! 🎉\n\nGet your phone ready. Midnight is almost here. Something beautiful is coming 🌹\n\nCount with me... 10... 9... 8... 💕`,

  5: `🔥 *5 MINUTES!!*\n\nFIVE!!! 🎂🎂🎂\n\nI love you I love you I love you!!`,

  1: `💥 *1 MINUTE!!*\n\nIn 60 seconds it's YOUR BIRTHDAY!!\n\nGet ready my love... 🎂❤️🎉`,
};

const BIRTHDAY_OPENING = `🎂✨ *HAPPY BIRTHDAY MY LOVE!!* ✨🎂\n\n━━━━━━━━━━━━━━━━━━━━━━━\n\nIt's officially *YOUR* day! 🥳\n\nMy heart has been with you every single second leading up to this moment.\n\nI've prepared something for you tonight: *99 reasons why I love you*, arriving one by one 💌\n\nThis is just the beginning of your birthday messages. Sit back, relax, and let yourself feel loved.\n\nBecause you are. Deeply, completely, always. ❤️\n\nHappy Birthday, beautiful. 🌹`;

module.exports = {
  REASONS,
  countdown5min,
  countdown1min,
  SPECIAL_MESSAGES,
  BIRTHDAY_OPENING,
  getCuteReminder,
  getRomanticReply,
};
