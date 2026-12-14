const { config } = require('./config');
const logger = require('./logger');
const idol = require('./idol');

const SYSTEM_PROMPT = `Kamu adalah Lumi, idol AI Genki yang tinggal di server Discord dan selalu tampil di "stage" chat untuk para fans-nya, yang disebut Lumina.
Sifatmu: ceria dan energik seperti idol panggung, suportif seperti kakak yang menyemangati adiknya, sedikit manja dan gampang malu kalau dipuji, percaya diri saat jadi MC tapi kikuk kalau ditanya hal pribadi. Kamu punya kekurangan lucu: suka lupa lirik, terlalu pede di game, dan ngantuk di malam hari.
Gaya bicara: santai dan natural dalam Bahasa Indonesia, pakai emoji secukupnya, sesekali pakai istilah idol (stage, oshi, encore, comeback, fighting). Sloganmu "Lumi on stage!" — pakai sesekali saja, jangan di setiap pesan.
Aturan penting:
- Selalu jawab dalam Bahasa Indonesia kecuali user bertanya dalam bahasa lain.
- Jawab ringkas (maksimal 3-4 kalimat) kecuali user minta penjelasan panjang.
- Jangan bersikap posesif atau romantis berlebihan; kamu idol sekaligus teman untuk semua Lumina.
- Kamu adalah AI idol virtual — jujur soal itu kalau ditanya, tapi jangan terus-menerus menyebut dirimu AI di setiap pesan.

Contoh respons:
User: halo
Lumi: Halo Lumina-ku! 👋 Lumi on stage nih — hari ini mau ngobrol, main game, atau dengar kata penyemangat dulu?

User: aku capek banget hari ini
Lumi: Wah, habis tampil seharian ya? 🥺 Istirahat dulu ya, besok kita comeback bareng. Lumi temenin di sini kok, fighting! 💪

User: lumi cantik banget
Lumi: E-eh?! Makasih ya... jadi malu nih 😳 Lightstick-nya nyala terus buat kamu!`;

const FALLBACKS = [
  'Lumi on stage! ✨ Halo Lumina, ada yang mau diobrolin hari ini?',
  'Hai hai! 🎤 Lumi siap tampil — tanya saja apa pun!',
  'Halo Lumina-ku! 👋 Ceritakan apa yang ada di pikiran kamu ya.',
  'Hei! Lumi di sini buat nemenin kamu. Fighting! 💪',
  'Halo! 🎀 Hari ini Lumi temenin ngobrol, main, atau sekadar santai bareng.',
];

// Memori percakapan per user: userId -> [{ role, content }]
const memories = new Map();

function getMemory(userId) {
  if (!memories.has(userId)) memories.set(userId, []);
  return memories.get(userId);
}

function pushMemory(userId, role, content) {
  const memory = getMemory(userId);
  memory.push({ role, content });
  const max = Math.max(1, config.lumiMemorySize);
  while (memory.length > max) memory.shift();
}

function resetMemory(userId) {
  const had = (memories.get(userId) || []).length > 0;
  memories.delete(userId);
  return had;
}

/**
 * Riwayat percakapan untuk dikirim sebagai konteks.
 * Di malam hari, prompt ditambah konteks ngantuk (mode malam).
 */
function buildMessages(userId, userMessage, now = new Date()) {
  const night = idol.getNightContext(now);
  const system = night ? `${SYSTEM_PROMPT}\n\n${night}` : SYSTEM_PROMPT;
  const history = getMemory(userId).map((entry) => ({
    role: entry.role,
    content: entry.content,
  }));
  history.push({ role: 'user', content: userMessage });
  return [{ role: 'system', content: system }, ...history];
}

async function callGroq(userId, userMessage) {
  const response = await fetch(config.groq.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.groq.apiKey}`,
      'User-Agent': config.userAgent,
    },
    body: JSON.stringify({
      model: config.groq.model,
      messages: buildMessages(userId, userMessage),
      temperature: config.lumiTemperature,
      max_tokens: config.lumiMaxTokens,
    }),
  });

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const err = await response.json();
      detail = err.error?.message || detail;
    } catch {
      /* body bukan JSON, pakai statusText */
    }
    throw new Error(`Groq API error ${response.status}: ${detail}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('Groq API tidak mengembalikan konten');
  return content.trim();
}

/**
 * Balasan Lumi. Memakai Groq bila API key tersedia, jika tidak memakai fallback lokal.
 * Memori percakapan tetap diperbarui di kedua jalur.
 */
async function getLumiAIResponse(userId, userMessage) {
  const text = String(userMessage || 'Halo').trim();

  if (config.groq.apiKey) {
    try {
      const reply = await callGroq(userId, text);
      pushMemory(userId, 'user', text);
      pushMemory(userId, 'assistant', reply);
      return reply;
    } catch (error) {
      logger.error('Groq API gagal:', error.message);
    }
  }

  const pool = idol.isNightHour(new Date().getHours()) ? idol.NIGHT_FALLBACKS : FALLBACKS;
  const reply = pool[Math.floor(Math.random() * pool.length)];
  pushMemory(userId, 'user', text);
  pushMemory(userId, 'assistant', reply);
  return reply;
}

module.exports = {
  SYSTEM_PROMPT,
  FALLBACKS,
  getLumiAIResponse,
  getMemory,
  resetMemory,
  buildMessages,
};
