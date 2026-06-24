# 🎂 Birthday WhatsApp Bot v2
**24/7 • Persistent Session • Railway Ready**

---

## ✨ What's new in v2

| Feature | v1 | v2 |
|---------|----|----|
| Session persistence | ❌ (rescans QR on restart) | ✅ (Railway Volume) |
| 24/7 uptime | ❌ (needs your PC on) | ✅ (Railway cloud) |
| Auto-reconnect | ❌ | ✅ (exponential backoff) |
| Web dashboard | Basic | Live QR, logs, test sender |
| Keep-alive ping | ❌ | ✅ (self-pings every 4min) |
| Health endpoint | ❌ | ✅ `/health` |
| Send test message | ❌ | ✅ from dashboard |

---

## 🚀 Deploy to Railway (step by step)

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Birthday bot v2"
git remote add origin https://github.com/YOUR_USERNAME/birthday-bot.git
git push -u origin main
```

### 2. Create Railway project
1. Go to [railway.app](https://railway.app) → New Project
2. **Deploy from GitHub repo** → select your repo
3. Railway auto-detects the Dockerfile ✅

### 3. Add a Volume (critical for session persistence)
1. In your Railway service → **Volumes** tab
2. Click **New Volume**
3. Mount path: `/app/session`
4. This stores your WhatsApp session so QR scan only happens ONCE

### 4. Set environment variables
In Railway → Service → **Variables** tab, add:

| Variable | Value | Example |
|----------|-------|---------|
| `TARGET_PHONE` | Her number (country code + number) | `919876543210` |
| `BIRTHDAY_DATE` | MM-DD format | `06-25` |
| `TZ` | Her timezone | `Asia/Kolkata` |
| `ADMIN_PASSWORD` | Dashboard password | `mySecret123` |
| `SESSION_DIR` | Volume mount path | `/app/session` |

### 5. First deploy & QR scan
1. After deploy, open your Railway URL (shown in dashboard)
2. Visit: `https://your-app.railway.app/?pw=YOUR_ADMIN_PASSWORD`
3. You'll see the QR code on the dashboard
4. Scan with WhatsApp → ··· Menu → **Linked Devices** → **Link a Device**
5. ✅ Session saved — bot stays connected even after restarts!

### 6. Add your media
Upload images/videos to Railway via the **Files** tab, or use the Railway CLI:
```bash
railway run -- node -e "
const fs = require('fs');
// Files already in media/ folder from your build
"
```

**Easiest**: include your files in the repo inside `media/images/` and `media/videos/` before pushing. They'll be baked into the Docker image.

---

## 🧪 Testing

### From the dashboard
1. Open `https://your-app.railway.app/?pw=PASSWORD`
2. Click **🧪 Send Test to Her** — sends a test message immediately
3. Click **💌 Send Reason #1** to test a birthday message
4. Type any message in the custom field and send

### From API (curl)
```bash
# Health check
curl https://your-app.railway.app/health

# Send test message
curl -X POST "https://your-app.railway.app/api/test?pw=PASSWORD"

# Send custom message
curl -X POST "https://your-app.railway.app/api/send?pw=PASSWORD" \
  -H "Content-Type: application/json" \
  -d '{"message": "Testing 123 🎂"}'

# View state
curl "https://your-app.railway.app/api/state?pw=PASSWORD"

# View logs
curl "https://your-app.railway.app/api/logs?pw=PASSWORD"
```

---

## 📅 Message Schedule

| Time | What Happens |
|------|-------------|
| **10:00 PM** | "120 minutes until your birthday..." |
| **10:05–10:55 PM** | Every 5 mins countdown (115, 110... 65 min) |
| **11:00 PM** | "ONE HOUR LEFT!" |
| **11:01–11:29 PM** | Minute-by-minute: 59, 58... |
| **11:30 PM** | Special "30 minutes!" message |
| **11:31–11:49 PM** | Continues: 29, 28... |
| **11:50, 11:55, 11:59 PM** | Extra-special bursts |
| **12:00 AM 🎂** | Birthday explosion message |
| **12:00 AM** | Reason #1 immediately |
| **12:05 AM → ~8 AM** | 99 reasons every 5 minutes |
| **12:10 AM+** | Your images every 15 mins |
| **12:20 AM+** | Your videos every 30 mins |

---

## 🗂️ Project Structure

```
birthday-bot/
├── src/
│   ├── index.js      ← Entry point, boots everything
│   ├── config.js     ← Environment config
│   ├── logger.js     ← Structured logging
│   ├── state.js      ← Bot state machine
│   ├── whatsapp.js   ← WA client + auto-reconnect
│   ├── scheduler.js  ← All timing logic
│   ├── messages.js   ← All content (reasons, countdowns)
│   └── server.js     ← Web dashboard + API
├── media/
│   ├── images/       ← Your .jpg .png files
│   └── videos/       ← Your .mp4 .mov files
├── session/          ← Auto-created, mount Railway Volume here
├── Dockerfile
├── railway.toml
├── package.json
└── .env.example
```

---

## 🔧 Local testing

```bash
cp .env.example .env
# Edit .env with your details

npm install
npm start

# Open http://localhost:3000/?pw=birthday2024
```

---

## ❓ FAQ

**Q: Will it work if Railway restarts the container?**
A: Yes! The session is stored in the Railway Volume at `/app/session`. It reconnects automatically without needing a new QR scan.

**Q: What if WhatsApp logs out?**
A: The bot detects this, clears the session, and shows a fresh QR on the dashboard for you to re-scan.

**Q: How do I add more reasons / change messages?**
A: Edit `src/messages.js` — all content is in one place.

**Q: Can I change the schedule?**
A: Yes, edit `src/scheduler.js`. Times use cron format in your `TZ` timezone.

**Q: Free Railway plan — will it sleep?**
A: The bot self-pings every 4 minutes to stay awake. Railway's free tier keeps services alive as long as they respond to requests.
