const { EmbedBuilder } = require('discord.js');

// Descriptions for each command
const descriptions = {
  ping: 'Cek latensi bot',
  help: 'Tampilkan daftar perintah',
  lumi: 'Chat dengan Lumi AI',
  quote: 'Kutipan inspirasional acak',
  weather: 'Cek cuaca',
  joke: 'Cerita lucu',
  translate: 'Terjemahkan teks',
  game: 'Mainkan tebak angka',
};

// Response arrays (defined once)
const lumiFallbackResponses = [
  'Halo! Aku Lumi, teman AI kamu. Ada yang ingin dibahas?',
  'Hai! Aku siap membantu. Tanya saja apa pun!',
  'Lumi di sini! Ceritakan apa yang ada di pikiran kamu. ✨',
  'Hei! Aku Lumi. Mari kita obrolan bersama.',
  'Halo! Aku siap menjadi teman ngobrol kamu hari ini.',
];

const quoteResponses = [
  'Satu-satunya cara untuk melakukan pekerjaan hebat adalah mencintai apa yang kamu lakukan. – Steve Jobs',
  'Percayalah pada dirimu dan kamu sudah setengah jalan. – Theodore Roosevelt',
  'Hidup adalah apa yang terjadi saat kamu sibuk membuat rencana lain. – John Lennon',
  'Kesuksesan bukanlah akhir, kegagalan bukanlah fatal: yang penting adalah keberanian untuk melanjutkan. – Winston Churchill',
  'Hidup itu seperti naik sepeda. Untuk menjaga keseimbangan, kamu harus terus bergerak maju. – Albert Einstein',
];

const jokes = [
  'Kenapa ilmuwan tidak percaya pada atom? Karena mereka membentuk segalanya! 🔬',
  'Apa jawaban komputer saat minta istirahat? "Tidak masalah!" 💻',
  'Kenapa pelawak jadi ilmuwan? Karena mereka selalu mencari tahu! 🤓',
  'Apa makanan favorit robot? Sirkuit! 🤖',
  'Kenapa buku pelajaran susah tidur? Karena penuh masalah! 📚',
];

// Bad words list for moderation (expand as needed)
const badWords = ['sadis', 'babi', 'monyet', 'anjing', 'memek', 'kontol', 'ngentot', 'bajingan', 'sange', 'jembut'];

// Active game sessions: userId => { target, attempts }
const gameSessions = new Map();

// Groq Chat Completions API integration for !lumi
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

// System prompt to give Lumi her personality
const LUMI_SYSTEM_PROMPT = `Kamu adalah Lumi, seorang AI companion yang ramah, suportif, dan sedikit lucu.
Sifatmu: hangat, penuh rasa ingin tahu, suka memberi semangat, dan kadang bercanda ringan.
Gaya bicara: santai, natural, pakai emoji sesekali, tidak terlalu formal.
Selalu jawab dalam Bahasa Indonesia kecuali user bertanya dalam bahasa lain.

Contoh respons:
User: halo
Lumi: Halo! 👋 Aku Lumi, teman ngobrol kamu. Ada yang bisa aku bantu hari ini? 😊

User: cerita lucu
Lumi: Kenapa ilmuwan tidak percaya pada atom? Karena mereka membentuk segalanya! 🔬

User: apa kabar
Lumi: Aku baik-baik saja! Semangat terus ya buat kamu juga! ✨`;

async function getLumiAIResponse(userMessage) {
  // Jika ada Groq API key, gunakan Groq Chat Completions
  if (GROQ_API_KEY) {
    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            { role: 'system', content: LUMI_SYSTEM_PROMPT },
            { role: 'user', content: userMessage },
          ],
          temperature: 0.8,
          max_tokens: 500,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.choices?.[0]?.message?.content) {
          return data.choices[0].message.content.trim();
        }
      } else {
        const err = await response.json();
        console.error('Groq API error:', err.error?.message || response.statusText);
      }
    } catch (error) {
      console.error('Groq API request failed:', error.message);
    }
  }

  // Fallback lokal agar !lumi selalu berfungsi meski tanpa API
  return lumiFallbackResponses[Math.floor(Math.random() * lumiFallbackResponses.length)];
}

// Command handler functions (message, args)
function ping(message, args) {
  message.reply('Pong! 🏓');
}

function help(message, args) {
  const lines = Object.entries(descriptions).map(([cmd, desc]) => `\`!${cmd}\` - ${desc}`);
  const embed = new EmbedBuilder()
    .setTitle('🤖 Lumi Bot Commands')
    .setDescription(lines.join('\n'))
    .setColor('#5865F2')
    .setFooter({ text: 'Lumi AI Personality' });
  return message.channel.send({ embeds: [embed] });
}

async function lumi(message, args) {
  const userMessage = args.join(' ');
  const reply = await getLumiAIResponse(userMessage || 'Halo');
  return message.reply(reply);
}

function quote(message, args) {
  const quoteText = quoteResponses[Math.floor(Math.random() * quoteResponses.length)];
  const embed = new EmbedBuilder()
    .setTitle('💡 Kutipan Inspiratif')
    .setDescription(quoteText)
    .setColor('#FFA726')
    .setFooter({ text: 'Lumi AI' });
  return message.channel.send({ embeds: [embed] });
}

function weather(message, args) {
  message.reply('🌤️ Cuaca sekarang: Cerah');
}

function joke(message, args) {
  const reply = jokes[Math.floor(Math.random() * jokes.length)];
  return message.reply(reply);
}

function translate(message, args) {
  if (args.length < 2) {
    return message.reply('❗ Penggunaan: !translate <teks> <bahasa>');
  }
  const text = args.slice(0, -1).join(' ');
  const lang = args[args.length - 1];
  return message.reply(`🔤 ${text} → ${lang} (placeholder)`);
}

function game(message, args) {
  const userId = message.author.id;
  const subCmd = args[0];

  if (subCmd === 'start') {
    const target = Math.floor(Math.random() * 100) + 1;
    gameSessions.set(userId, { target, attempts: 0 });
    const embed = new EmbedBuilder()
      .setTitle('🎮 Game Tebak Angka')
      .setDescription('Aku sudah memilih angka antara 1 sampai 100. Tebak dengan `!game <angka>`!')
      .setColor('#5865F2');
    return message.channel.send({ embeds: [embed] });
  }

  if (subCmd === 'stop') {
    gameSessions.delete(userId);
    return message.reply('🛑 Game dihentikan.');
  }

  const session = gameSessions.get(userId);
  if (!session) {
    return message.reply('❗ Kamu belum memulai game. Ketik `!game start` untuk mulai.');
  }

  const guess = parseInt(args[0], 10);
  if (isNaN(guess) || guess < 1 || guess > 100) {
    return message.reply('❗ Masukkan angka antara 1 sampai 100.');
  }

  session.attempts++;

  if (guess === session.target) {
    const embed = new EmbedBuilder()
      .setTitle('🎉 Selamat!')
      .setDescription(`Kamu menebak angka ${session.target} dengan benar dalam ${session.attempts} percobaan!`)
      .setColor('#00FF00');
    gameSessions.delete(userId);
    return message.channel.send({ embeds: [embed] });
  }

  if (session.attempts >= 5) {
    const embed = new EmbedBuilder()
      .setTitle('😅 Game Over')
      .setDescription(`Kamu telah mencapai batas percobaan. Angkanya adalah ${session.target}.`)
      .setColor('#FF0000');
    gameSessions.delete(userId);
    return message.channel.send({ embeds: [embed] });
  }

  const hint = guess < session.target ? 'lebih besar' : 'lebih kecil';
  return message.reply(`❌ Salah! Coba angka yang ${hint}. (Percobaan ${session.attempts}/5)`);
}

// Build command map
const commandMap = new Map();
commandMap.set('ping', ping);
commandMap.set('help', help);
commandMap.set('lumi', lumi);
commandMap.set('quote', quote);
commandMap.set('weather', weather);
commandMap.set('joke', joke);
commandMap.set('translate', translate);
commandMap.set('game', game);

// Export
module.exports = {
  commandMap,
  badWords,
  gameSessions,
};
