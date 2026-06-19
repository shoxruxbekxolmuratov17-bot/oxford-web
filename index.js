const path = require('path');
const fs = require('fs');

require('dotenv').config({ path: path.join(__dirname, '.env') });
// Agar .env bo'lmasa, bot.env dan o'qish (xato nom bilan yaratilgan bo'lsa)
if (!process.env.TELEGRAM_BOT_TOKEN) {
  require('dotenv').config({ path: path.join(__dirname, 'bot.env') });
}

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const TelegramBot = require('node-telegram-bot-api');

const storage = require('./storage');
const { buildRegistrationMessage } = require('./telegram');

const PORT = process.env.PORT || 3000;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

const ROOT_CANDIDATES = [
  path.join(__dirname, 'public'),
  path.join(__dirname, '..'),
];
const ROOT = ROOT_CANDIDATES.find((p) => fs.existsSync(path.join(p, 'index.html')))
  || path.join(__dirname, 'public');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const app = express();

app.use(cors({
  origin(origin, callback) {
    // file:// dan ochilganda origin "null" bo'ladi
    if (!origin || origin === 'null' || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('CORS blocked'));
    }
  },
}));

app.use(express.json({ limit: '1mb' }));

app.get('/', (_req, res) => {
  res.sendFile(path.join(ROOT, 'index.html'));
});
app.get('/index.html', (_req, res) => {
  res.sendFile(path.join(ROOT, 'index.html'));
});
app.get('/register.html', (_req, res) => {
  res.sendFile(path.join(ROOT, 'register.html'));
});

app.use(express.static(ROOT));

// ── Health check ──
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    bot: Boolean(TOKEN && TOKEN !== 'YOUR_BOT_TOKEN_HERE'),
    chatConfigured: Boolean(CHAT_ID && CHAT_ID !== 'YOUR_CHAT_ID_HERE'),
  });
});

// ── Web saytdan ro'yxat qabul qilish ──
app.post('/api/register', upload.single('card'), async (req, res) => {
  try {
    if (!TOKEN || TOKEN === 'YOUR_BOT_TOKEN_HERE') {
      return res.status(503).json({ ok: false, error: 'Bot token sozlanmagan (bot/.env faylini tekshiring)' });
    }
    if (!CHAT_ID || CHAT_ID === 'YOUR_CHAT_ID_HERE') {
      return res.status(503).json({ ok: false, error: 'Chat ID sozlanmagan (bot/.env faylini tekshiring)' });
    }
    if (!bot) {
      return res.status(503).json({ ok: false, error: 'Telegram bot ishga tushmagan. Serverni qayta ishga tushiring.' });
    }

    let payload = {};
    if (req.body.data) {
      payload = typeof req.body.data === 'string' ? JSON.parse(req.body.data) : req.body.data;
    } else {
      payload = req.body;
    }

    const required = ['firstName', 'lastName', 'phone', 'testType', 'studentId', 'paymentId'];
    for (const key of required) {
      if (!payload[key]) {
        return res.status(400).json({ ok: false, error: `Maydon yetishmayapti: ${key}` });
      }
    }

    const entry = {
      firstName: payload.firstName,
      lastName: payload.lastName,
      phone: payload.phone,
      email: payload.email || '',
      grade: payload.grade || '',
      testType: payload.testType,
      studentId: payload.studentId,
      paymentId: payload.paymentId,
      amount: payload.amount || 412000,
      isTestMode: Boolean(payload.isTestMode),
      date: payload.date || new Date().toLocaleString('uz-UZ'),
    };

    storage.addRegistration(entry);

    const text = buildRegistrationMessage(entry);
    await bot.sendMessage(CHAT_ID, text, { parse_mode: 'HTML' });

    if (req.file && req.file.buffer) {
      await bot.sendPhoto(CHAT_ID, req.file.buffer, {
        caption: `🎓 <b>${entry.lastName} ${entry.firstName}</b>\n🆔 ${entry.studentId}`,
        parse_mode: 'HTML',
      });
    }

    res.json({ ok: true, message: 'Telegram ga yuborildi' });
  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ ok: false, error: err.message || 'Server xatosi' });
  }
});

// ── Telegram Bot ──
let bot;

if (!TOKEN || TOKEN === 'YOUR_BOT_TOKEN_HERE') {
  console.warn('⚠️  TELEGRAM_BOT_TOKEN topilmadi!');
  console.warn('    bot/.env faylini yarating (bot.env emas, aynan .env)');
  console.warn('    Namuna: bot/.env.example ni nusxalab to\'ldiring\n');
} else {
  bot = new TelegramBot(TOKEN, { polling: true });
  console.log('✅ Telegram bot ishga tushdi');
  console.log(`   Chat ID: ${CHAT_ID || '(sozlanmagan!)'}`);

  bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, `
🎓 <b>Oxford Learning Center Bot</b>

Bu bot web saytdan kelgan mock test ro'yxatlarini qabul qiladi.

<b>Buyruqlar:</b>
/myid — Chat ID ni ko'rish
/stats — Bugungi ro'yxatlar soni
/recent — Oxirgi 5 ta ro'yxat
/help — Yordam
`.trim(), { parse_mode: 'HTML' });
  });

  bot.onText(/\/help/, async (msg) => {
    await bot.sendMessage(msg.chat.id, `
📋 <b>Yordam</b>

1. @BotFather dan bot yarating
2. Token ni <code>bot/.env</code> ga yozing
3. Botni guruhga admin qilib qo'shing
4. Guruhda <code>/myid</code> yuboring
5. Chat ID ni <code>TELEGRAM_CHAT_ID</code> ga yozing
6. Serverni ishga tushiring: <code>npm start</code>

Web sayt: <code>http://localhost:${PORT}</code>
`.trim(), { parse_mode: 'HTML' });
  });

  bot.onText(/\/myid/, async (msg) => {
    const chat = msg.chat;
    const type = chat.type || 'private';
    await bot.sendMessage(msg.chat.id, `
🆔 <b>Chat ID:</b> <code>${chat.id}</code>
📌 <b>Turi:</b> ${type}
${chat.title ? `\n📛 <b>Nomi:</b> ${chat.title}` : ''}

Agar bu guruh bo'lsa, shu ID ni <code>TELEGRAM_CHAT_ID</code> ga qo'ying.
`.trim(), { parse_mode: 'HTML' });
  });

  bot.onText(/\/stats/, async (msg) => {
    const today = storage.countToday();
    const total = storage.loadAll().length;
    await bot.sendMessage(msg.chat.id, `
📊 <b>Statistika</b>
Bugun: <b>${today}</b> ta ro'yxat
Jami saqlangan: <b>${total}</b> ta
`.trim(), { parse_mode: 'HTML' });
  });

  bot.onText(/\/recent/, async (msg) => {
    const list = storage.getRecent(5);
    if (!list.length) {
      return bot.sendMessage(msg.chat.id, 'Hali ro\'yxatlar yo\'q.');
    }

    const lines = list.map((r, i) => {
      const name = `${r.lastName} ${r.firstName}`;
      const test = r.testType;
      const id = r.studentId;
      const flag = r.isTestMode ? ' 🧪' : '';
      return `${i + 1}. <b>${name}</b>${flag}\n   ${test} — <code>${id}</code>`;
    });

    await bot.sendMessage(msg.chat.id, `📋 <b>Oxirgi ro'yxatlar</b>\n\n${lines.join('\n\n')}`, {
      parse_mode: 'HTML',
    });
  });

  bot.on('polling_error', (err) => {
    console.error('Polling xato:', err.message);
  });
}

const server = app.listen(PORT, '0.0.0.0', () => {
  const indexOk = fs.existsSync(path.join(ROOT, 'index.html'));
  console.log(`\n📁 Static papka: ${ROOT} ${indexOk ? '✅' : '❌ index.html yo\'q!'}`);
  console.log(`\n🌐 Server: http://localhost:${PORT}`);
  console.log(`📄 Bosh sahifa: http://localhost:${PORT}/`);
  console.log(`📝 Ro'yxat: http://localhost:${PORT}/register.html`);
  console.log(`🔌 API: http://localhost:${PORT}/api/register\n`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ Port ${PORT} band — server allaqachon ishlayapti!`);
    console.error('   Yechim 1: Eski terminalni yoping (Ctrl+C) yoki start.bat ni ishlating');
    console.error(`   Yechim 2: PowerShell: Get-NetTCPConnection -LocalPort ${PORT} | %% { Stop-Process -Id $_.OwningProcess -Force }`);
    console.error(`   Yechim 3: .env da PORT=3001 qilib boshqa port ishlating\n`);
    process.exit(1);
  }
  throw err;
});
