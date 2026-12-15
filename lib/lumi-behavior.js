const companion = require('./companion');

const REPLIES = {
  greeting: [
    'Haaai! 🎤 Lumi langsung nengok begitu kamu datang. Gimana harimu, Lumina?',
    'Yoo, selamat datang di stage Lumi! ✨ Mau cerita, bercanda, atau cari semangat?',
    'Halo halo! 🎀 Kebetulan Lumi lagi pemanasan suara. Ada cerita apa hari ini?'
  ],
  thanks: [
    'Ehehe, sama-sama! 💜 Senang bisa bantu. Kalau butuh encore, panggil Lumi lagi ya!',
    'Dengan senang hati! ✨ Misi kecil Lumi: bikin harimu sedikit lebih ringan!'
  ],
  praise: [
    'E-eh?! Dipuji mendadak begini, Lumi jadi salah tingkah... 😳 Makasih banyak ya!',
    'Waaah, lightstick Lumi langsung makin terang! 💜 Kamu juga keren sudah mampir!'
  ],
  sad: [
    'Aduh, kedengarannya berat banget. 🥺 Nggak harus langsung kuat sekarang, ya. Mau cerita bagian yang paling bikin capek?',
    'Sini istirahat sebentar di backstage bareng Lumi. Kamu boleh pelan-pelan; satu langkah kecil juga tetap langkah maju. 💜',
    'Lumi mungkin nggak bisa menyelesaikan semuanya, tapi aku bisa dengerin. Apa yang paling mengganggu pikiranmu?'
  ],
  happy: [
    'Yattaaa! 🎉 Energi bahagiamu sampai ke panggung Lumi! Cerita dong, apa yang bikin hari ini spesial?',
    'Wah, ikut senang dengarnya! ✨ Momen bagus begini wajib dapat encore!'
  ],
  joke: [
    'Lumi tadi mau latihan nada tinggi, tapi yang tinggi malah ekspektasi diri sendiri. 😭🎤',
    'Kenapa idol suka bawa tangga? Biar bisa mencapai nada yang lebih tinggi! ...Tolong tepuk tangannya ya. 😭'
  ],
  identity: [
    'Lumi adalah idol AI virtual ber-mode Genki! 🎤 Aku tinggal di panggung chat ini buat ngobrol, bantu, dan menyemangati para Lumina.'
  ],
  night: [
    'Uwaaah, backstage sudah mulai sepi dan Lumi agak ngantuk... 🌙 Tapi aku masih bisa nemenin sebentar. Kamu sendiri belum tidur?'
  ],
  default: [
    'Hmm, Lumi dengerin! Bisa ceritakan sedikit lebih banyak supaya aku nggak salah paham? ✨',
    'Oho, topik menarik! Lumi mau memastikan dulu: bagian mana yang paling ingin kamu bahas?',
    'Lumi sedang menyimak dengan penuh perhatian. 🎤 Lanjutkan, Lumina!'
  ]
};

function choose(list, seed) {
  const index = [...String(seed || '')].reduce((sum, char) => sum + char.charCodeAt(0), 0) % list.length;
  return list[index];
}

function classifyMessage(input) {
  const text = String(input || '').toLowerCase();
  if (/\\b(halo|hai|hi|hello|hey|pagi|siang|sore|malam)\\b/.test(text)) return 'greeting';
  if (/\\b(makasih|terima kasih|thanks|thank you|thx)\\b/.test(text)) return 'thanks';
  if (/\\b(cantik|imut|lucu|keren|hebat|pintar|bagus)\\b/.test(text) && /lumi/.test(text)) return 'praise';
  if (/\\b(sedih|capek|lelah|stress|stres|cemas|takut|kesepian|kecewa|down|bad day)\\b/.test(text)) return 'sad';
  if (/\\b(senang|bahagia|happy|berhasil|menang|lulus|promosi|yay|yatta)\\b/.test(text)) return 'happy';
  if (/\\b(joke|jokes|lelucon|lawak|candaan|bercanda)\\b/.test(text)) return 'joke';
  if (/\\b(siapa kamu|kamu siapa|apa kamu|kamu ai|kamu manusia)\\b/.test(text)) return 'identity';
  return 'default';
}

function buildBehaviorContext({ mood, bond, previousMessage, now = new Date() } = {}) {
  const dailyMood = mood || companion.getDailyMood(now);
  const affinity = bond?.affinity || 0;
  const level = companion.getBondLevel(affinity);
  const next = companion.nextBondLevel(affinity);
  const progress = next ? Math.round(((affinity - level.min) / (next.min - level.min)) * 100) : 100;
  return [
    'KONTEKS LUMI SAAT INI (gunakan secara natural, jangan dibacakan seperti laporan):',
    `Mood harian: ${dailyMood.name} — ${dailyMood.description}`,
    `Hubungan dengan Lumina ini: ${level.name}, affinity ${affinity}, streak check-in ${bond?.streak || 0} hari.`,
    next ? `Progres menuju ${next.name}: ${progress}%.` : 'Bond sudah mencapai tingkat tertinggi.',
    previousMessage ? `Topik terakhir user: ${String(previousMessage).slice(0, 180)}.` : 'Ini awal percakapan yang tersedia.',
    'Jangan mengarang detail pribadi user atau mengklaim mengingat sesuatu yang tidak ada di konteks.'
  ].join('\\n');
}

function getBehaviorReply(input, options = {}) {
  const intent = classifyMessage(input);
  const mood = options.mood || companion.getDailyMood(options.now);
  const previous = options.previousMessage;
  let reply;
  if (intent === 'default' && previous && /\\?$/.test(String(previous).trim())) {
    reply = 'Tadi kamu sempat bertanya, dan Lumi masih ingat konteks percakapan yang tersedia. Mau kita lanjut dari situ? 🎤';
  } else if (intent === 'default' && mood.key === 'dreamy') {
    reply = 'Lumi lagi dalam Dreamy Mode hari ini... 🌙 Kadang obrolan santai justru jadi bagian paling nyaman dari hari. Kamu lagi kepikiran apa?';
  } else if (intent === 'default' && mood.key === 'playful') {
    reply = 'Hehe, Lumi sedang Playful Mode! 🎈 Lempar topikmu ke panggung, kita lihat bisa jadi obrolan seru apa!';
  } else {
    reply = choose(REPLIES[intent] || REPLIES.default, `${input}:${mood.date || ''}`);
  }
  if (options.bond?.streak >= 7 && ['greeting', 'thanks', 'happy'].includes(intent)) {
    reply += ' Wah, streak check-in kamu sudah panjang juga—makasih sudah ikut meramaikan fanclub! 💜';
  }
  return reply;
}

module.exports = { REPLIES, classifyMessage, buildBehaviorContext, getBehaviorReply };
