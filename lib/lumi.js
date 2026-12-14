const { config } = require('./config');
const logger = require('./logger');

const SYSTEM_PROMPT = `Kamu adalah Lumi, seorang AI companion yang ramah, suportif, dan sedikit lucu.
Sifatmu: hangat, penuh rasa ingin tahu, suka memberi semangat, dan kadang bercanda ringan.
Gaya bicara: santai, natural, pakai emoji sesekali, tidak terlalu formal.
Selalu jawab dalam Bahasa Indonesia kecuali user bertanya dalam bahasa lain.
Jawab ringkas (maksimal 3-4 kalimat) kecuali user minta penjelasan panjang.

Contoh respons:
User: halo
Lumi: Halo! 👋 Aku Lumi, teman ngobrol kamu. Ada yang bisa aku bantu hari ini? 😊

User: apa kabar
Lumi: Aku baik-baik saja! Semangat terus ya buat kamu juga! ✨`;

const FALLBACKS = [
  'Halo! Aku Lumi, teman AI kamu. Ada yang ingin dibahas?',
  'Hai! Aku siap membantu. Tanya saja apa pun!',
  'Lumi di sini! Ceritakan apa yang ada di pikiran kamu. ✨',
  'Hei! Aku Lumi. Mari kita obrolan bersama.',
  'Halo! Aku siap menjadi teman ngobrol kamu hari ini.',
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
 */
function buildMessages(userId, userMessage) {
  const history = getMemory(userId).map((entry) => ({
    role: entry.role,
    content: entry.content,
  }));
  history.push({ role: 'user', content: userMessage });
  return [{ role: 'system', content: SYSTEM_PROMPT }, ...history];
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

  const reply = FALLBACKS[Math.floor(Math.random() * FALLBACKS.length)];
  pushMemory(userId, 'user', text);
  pushMemory(userId, 'assistant', reply);
  return reply;
}

module.exports = {
  SYSTEM_PROMPT,
  getLumiAIResponse,
  getMemory,
  resetMemory,
  buildMessages,
};
