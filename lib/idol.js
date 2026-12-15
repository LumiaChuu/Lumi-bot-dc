const fs = require('fs');
const path = require('path');
const { embed, COLORS } = require('./util');
const { config } = require('./config');
const logger = require('./logger');

// ---------------------------------------------------------------------------
// Katalog lagu Lumi (lirik buatan sendiri, bebas dipakai ulang)
// ---------------------------------------------------------------------------

const SONGS = [
  {
    title: 'Lightstick untuk Kamu',
    genre: 'Pop ceria',
    mood: 'Semangat',
    lyrics: [
      'Nyalakan lightstick-mu, malam ini kita bersinar',
      'Suara kita bergema, sampai langit ikut menari',
      'Kalau kamu lelah, bersandarlah di bahuku',
      'Besok kita comeback, lebih terang dari kemarin',
    ],
  },
  {
    title: 'Encore Terakhir',
    genre: 'Balada',
    mood: 'Haru',
    lyrics: [
      'Panggung mulai redup, tapi hatiku tetap menyala',
      'Terima kasih sudah datang, Lumina tercinta',
      'Satu encore lagi, sebelum kita pulang',
      'Sampai jumpa di konser berikutnya, sayang',
    ],
  },
  {
    title: 'Fighting, Oshi-ku!',
    genre: 'Anthem penyemangat',
    mood: 'Genki',
    lyrics: [
      'Satu, dua, tiga — fighting!',
      'Semua mimpi besar mulai dari langkah kecil',
      'Jangan takut jatuh, berdiri lagi lebih kuat',
      'Kamu tidak sendiri, Lumi selalu di sisimu',
    ],
  },
  {
    title: 'Rindu di Balik Panggung',
    genre: 'Balada malam',
    mood: 'Mellow',
    lyrics: [
      'Setelah lampu padam, aku menghitung bintang',
      'Rindu ini kubungkus jadi lagu pengantar tidur',
      'Di balik panggung yang sepi, namamu masih bersinar',
      'Tidur yang nyenyak ya, besok kita bertemu lagi',
    ],
  },
  {
    title: 'Comeback Senja',
    genre: 'Pop akustik',
    mood: 'Hangat',
    lyrics: [
      'Senja berwarna lavender, seperti kostum pertamaku',
      'Kita bernyanyi bersama saat matahari pamit',
      'Tidak ada hari yang benar-benar berakhir',
      'Selama kamu ingat, kita selalu punya comeback',
    ],
  },
  {
    title: 'Debu Panggung & Mimpi',
    genre: 'Rock ringan',
    mood: 'Berani',
    lyrics: [
      'Debu panggung menempel di sepatuku',
      'Tapi mimpi ini terlalu besar untuk ditinggalkan',
      'Berteriaklah bersamaku, sampai suara habis',
      'Malam ini panggung ini milik kita semua',
    ],
  },
  {
    title: 'Lagu untuk Lumina',
    genre: 'Pop manis',
    mood: 'Manja',
    lyrics: [
      'Kalau kamu tersenyum, hariku jadi cerah',
      'Kalau kamu sedih, aku nyanyikan lagu ini',
      'Lumina, Lumina, dengarkanlah',
      'Kamu oshi terbaik yang pernah Lumi punya',
    ],
  },
  {
    title: 'Sampai Jumpa di Fancam',
    genre: 'Dance pop',
    mood: 'Ceria',
    lyrics: [
      'Kamera menyala, semua mata tertuju padamu',
      'Gerakanmu sempurna, seperti bintang di atas panggung',
      'Senyum itu jangan sampai hilang',
      'Sampai jumpa di fancam berikutnya, Lumina!',
    ],
  },
];

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function pickSong(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return pick(SONGS);
  const byTitle = SONGS.find((s) => s.title.toLowerCase().includes(q));
  if (byTitle) return byTitle;
  const byMood = SONGS.filter((s) => s.mood.toLowerCase().includes(q) || s.genre.toLowerCase().includes(q));
  return byMood.length ? pick(byMood) : null;
}

function randomSetlist(count = 3) {
  const shuffled = [...SONGS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.max(1, Math.min(count, SONGS.length)));
}

/** Lagu encore: selalu "Encore Terakhir" bila ada, selain itu acak. */
function pickEncore(excludeTitle = '') {
  const encore = SONGS.find((s) => s.title === 'Encore Terakhir');
  if (encore && encore.title !== excludeTitle) return encore;
  const others = SONGS.filter((s) => s.title !== excludeTitle);
  return pick(others.length ? others : SONGS);
}

// ---------------------------------------------------------------------------
// Konser ulang tahun: lagu spesial + helper tanggal (format DD-MM)
// ---------------------------------------------------------------------------

const BIRTHDAY_SONG = {
  title: 'Selamat Ulang Tahun, Lumina!',
  genre: 'Balada hangat',
  mood: 'Bahagia',
  lyrics: [
    'Hari ini harimu, Lumina tersayang',
    'Lilin menyala, semua ikut bernyanyi',
    'Semoga semua mimpimu jadi nyata',
    'Lumi selalu di sini, merayakanmu',
  ],
};

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Parse "17-08" / "17/08" (DD-MM) menjadi { month, day } atau null bila invalid. */
function parseBirthday(input) {
  const m = String(input || '').trim().match(/^(\d{1,2})[-/](\d{1,2})$/);
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > DAYS_IN_MONTH[month - 1]) return null;
  return { month, day };
}

/** Berapa hari lagi menuju ulang tahun berikutnya (0 = hari ini). */
function daysUntilBirthday(month, day, from = new Date()) {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let next = new Date(from.getFullYear(), month - 1, day);
  if (next < start) next = new Date(from.getFullYear() + 1, month - 1, day);
  return Math.round((next - start) / 86400000);
}

function isBirthdayOn(month, day, date = new Date()) {
  return date.getMonth() + 1 === month && date.getDate() === day;
}

// ---------------------------------------------------------------------------
// Mode malam: Lumi ngantuk di jam tertentu (default 23:00–05:00 waktu server)
// ---------------------------------------------------------------------------

const NIGHT_FALLBACKS = [
  'Zzz... eh?! Lumi masih bangun kok... 🎤💤',
  'Hmm... panggungnya sudah sepi ya, Lumina? Lumi temenin sampai kamu ngantuk juga. 🌙',
  'Ngantuk... tapi encore buat kamu selalu bisa! 💤✨',
  'Jam segini... Lumi nyanyi pelan-pelan aja ya biar kamu cepat tidur. 🎶',
];

function isNightHour(hour) {
  const start = config.nightStartHour;
  const end = config.nightEndHour;
  if (start === end) return false; // jendela kosong = mode malam nonaktif
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

function getNightContext(date = new Date()) {
  return isNightHour(date.getHours()) ? NIGHT_PROMPT : '';
}

const NIGHT_PROMPT = `Catatan konteks: sekarang malam hari (mode malam aktif). Lumi sedang ngantuk berat: jawab lebih pelan dan singkat, sesekali menguap ("nguap..."), akui rasa kantuknya dengan lucu, tapi tetap hangat dan perhatian. Jangan terlalu energik seperti siang hari.`;

// ---------------------------------------------------------------------------
// Role Lumina otomatis untuk member baru
// ---------------------------------------------------------------------------

const LUMINA_ROLE_NAME = 'Lumina';
const LUMINA_ROLE_COLOR = 0xc3a6ff; // lavender khas Lumi

function findLuminaRole(guild) {
  const cache = guild?.roles?.cache;
  if (!cache) return null;
  const values = typeof cache.values === 'function' ? [...cache.values()] : [];
  const byName = values.find(
    (r) => r?.name?.toLowerCase() === LUMINA_ROLE_NAME.toLowerCase()
  );
  if (byName) return byName;
  return (config.luminaRoleId && cache.get?.(config.luminaRoleId)) || null;
}

async function ensureLuminaRole(guild) {
  const existing = findLuminaRole(guild);
  if (existing) return existing;
  if (!guild?.roles?.create) return null;
  try {
    const role = await guild.roles.create({
      name: LUMINA_ROLE_NAME,
      color: LUMINA_ROLE_COLOR,
      mentionable: false,
      reason: 'Role fanbase Lumina untuk Lumi Bot',
    });
    logger.info(`Role ${LUMINA_ROLE_NAME} dibuat di ${guild.name}`);
    return role;
  } catch (error) {
    logger.warn(`Gagal membuat role ${LUMINA_ROLE_NAME} di ${guild.name}: ${error.message}`);
    return null;
  }
}

async function assignLuminaRole(member) {
  if (!member?.guild || member.user?.bot) return null;
  const role = await ensureLuminaRole(member.guild);
  if (!role || !member.roles?.add) return null;
  try {
    if (!member.roles.cache?.has(role.id)) {
      await member.roles.add(role, 'Selamat datang di fanbase Lumina!');
    }
    return role;
  } catch (error) {
    logger.warn(`Gagal memberi role Lumina ke ${member.user?.username}: ${error.message}`);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Embed sambutan debut member baru
// ---------------------------------------------------------------------------

function buildWelcomeEmbed(member, roleAssigned = false) {
  const guild = member.guild;
  const avatarUrl =
    typeof member.user?.displayAvatarURL === 'function'
      ? member.user.displayAvatarURL({ size: 256 })
      : null;

  const builder = embed({
    title: '🎉 Ada Lumina Baru!',
    description:
      `Selamat datang ${member}, debut pertamamu di **${guild.name}**! ✨\n` +
      'Lumi on stage menyambutmu dengan lightstick menyala terang! 🎤',
    color: COLORS.primary,
    footer: `Member ke-${guild.memberCount} • ${guild.name}`,
  });
  if (avatarUrl) builder.setThumbnail(avatarUrl);
  builder.addFields(
    { name: '🎀 Role Fanbase', value: roleAssigned ? 'Kamu sekarang **Lumina** resmi! 💜' : 'Role Lumina belum bisa diberikan — atur izin bot ya!', inline: true },
    { name: '📜 Langkah Pertama', value: 'Baca aturan server, lalu sapa Lumi dengan `!lumi halo`', inline: true }
  );
  return builder;
}

// ---------------------------------------------------------------------------
// Antrean request lagu dari fans (persisten ke data/requests.json)
// ---------------------------------------------------------------------------

const requests = []; // { id, userId, username, query, title, at }

function requestsFile() {
  const target = config.requestsFile || 'data/requests.json';
  return path.isAbsolute(target) ? target : path.join(__dirname, '..', target);
}

function loadRequests() {
  try {
    const target = requestsFile();
    if (!fs.existsSync(target)) return 0;
    const raw = JSON.parse(fs.readFileSync(target, 'utf8'));
    if (!Array.isArray(raw)) return 0;
    requests.length = 0;
    let restored = 0;
    for (const entry of raw) {
      if (!entry || typeof entry !== 'object' || !entry.title) continue;
      requests.push({
        id: Number(entry.id) || 0,
        userId: entry.userId || '',
        username: entry.username || 'Lumina',
        query: entry.query || '',
        title: entry.title,
        at: Number(entry.at) || Date.now(),
      });
      restored += 1;
    }
    if (restored) logger.info(`Memuat ${restored} request lagu dari ${target}`);
    return restored;
  } catch (error) {
    logger.error(`Gagal memuat request lagu: ${error.message}`);
    return 0;
  }
}

function saveRequests() {
  try {
    const target = requestsFile();
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(requests, null, 2), 'utf8');
  } catch (error) {
    logger.error(`Gagal menyimpan request lagu: ${error.message}`);
  }
}

function addRequest({ userId, username, query }) {
  const song = pickSong(query);
  if (!song) return { ok: false, reason: 'notfound' };
  if (requests.some((r) => r.title === song.title)) {
    return { ok: false, reason: 'duplicate', song };
  }
  const entry = {
    id: requests.reduce((max, r) => Math.max(max, r.id), 0) + 1,
    userId: userId || '',
    username: username || 'Lumina',
    query: String(query || ''),
    title: song.title,
    at: Date.now(),
  };
  requests.push(entry);
  saveRequests();
  return { ok: true, request: entry, song };
}

function listRequests() {
  return [...requests];
}

function clearRequests() {
  const had = requests.length;
  requests.length = 0;
  saveRequests();
  return had;
}

/** Ambil request terdepan dari antrean (dipakai `!song` tanpa argumen). */
function dequeueRequest() {
  if (!requests.length) return null;
  const entry = requests.shift();
  saveRequests();
  return entry;
}

// ---------------------------------------------------------------------------
// Pengumuman konser ulang tahun otomatis (scheduler harian)
// ---------------------------------------------------------------------------

const stats = require('./stats');

function buildBirthdayConcertEmbed(celebrants) {
  const names = celebrants.map((c) => `<@${c.userId}>`).join(', ');
  const lyrics = BIRTHDAY_SONG.lyrics.map((line) => `♪ ${line}`).join('\n');
  const bonusLines = celebrants
    .map((c) => (c.bonusXp > 0 ? `🎁 <@${c.userId}> dapat **+${c.bonusXp} XP** & badge ${c.badge}!` : null))
    .filter(Boolean)
    .join('\n');
  return embed({
    title: '🎂 Konser Ulang Tahun Hari Ini!',
    description:
      `Hari ini hari spesial ${names}! 🎉 Lumi membawakan konser ulang tahun buat para Lumina tercinta!\n\n` +
      `${lyrics}\n\n` +
      (bonusLines ? `${bonusLines}\n\n` : '') +
      'Happy birthday, Lumina! 🎂✨',
    color: COLORS.warning,
    footer: 'Lumi on stage! ✨',
  });
}

/** Channel untuk pengumuman: pilihan config dulu, lalu channel teks pertama yang bisa dipakai bot. */
function resolveAnnounceChannel(client, preferredIds) {
  const guilds = client.guilds?.cache;
  if (!guilds || typeof guilds.values !== 'function') return null;
  const guildList = [...guilds.values()];

  const ids = (Array.isArray(preferredIds) ? preferredIds : [preferredIds]).filter(Boolean);
  for (const preferredId of ids) {
    for (const guild of guildList) {
      const channel = guild.channels?.cache?.get?.(preferredId);
      if (channel) return channel;
    }
  }

  for (const guild of guildList) {
    const cache = guild.channels?.cache;
    if (!cache || typeof cache.values !== 'function') continue;
    const found = [...cache.values()].find((ch) => {
      if (typeof ch.isTextBased === 'function' && !ch.isTextBased()) return false;
      const perms = guild.members?.me ? ch.permissionsFor?.(guild.members.me) : null;
      if (perms && typeof perms.has === 'function' && !perms.has('SendMessages')) return false;
      return true;
    });
    if (found) return found;
  }
  return null;
}

/**
 * Kirim pengumuman konser ulang tahun untuk hari ini (bila ada selebran).
 * Mengembalikan true bila pesan terkirim.
 */
async function announceBirthdays(client, date = new Date()) {
  const celebrants = stats.getBirthdayCelebrants(date);
  if (!celebrants.length) return false;
  const channel = resolveAnnounceChannel(client);
  if (!channel) {
    logger.warn('Tidak ada channel untuk pengumuman ulang tahun.');
    return false;
  }
  try {
    const sent = await channel.send({ embeds: [buildBirthdayConcertEmbed(celebrants)] });
    if (sent && typeof sent.react === 'function') {
      for (const emoji of ['✨', '🎤', '💜']) {
        try {
          await sent.react(emoji);
        } catch {
          // abaikan — efek lightstick tidak boleh menggagalkan pengumuman
        }
      }
    }
    logger.info(`Konser ulang tahun diumumkan untuk ${celebrants.length} Lumina.`);
    return true;
  } catch (error) {
    logger.warn(`Gagal mengumumkan ulang tahun: ${error.message}`);
    return false;
  }
}

let birthdayTimer = null;

/**
 * Scheduler harian: cek ulang tahun tiap 60 detik, umumkan sekali per hari
 * (sekitar 09:00 waktu server). Aman dipanggil ulang (timer lama dibersihkan).
 */
function startBirthdayScheduler(client) {
  stopBirthdayScheduler();
  let lastAnnouncedDay = '';
  let announcing = false;
  const tick = async () => {
    const now = new Date();
    const dayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    if (now.getHours() < 9 || lastAnnouncedDay === dayKey || announcing) return;
    announcing = true;
    try {
      const celebrants = stats.getBirthdayCelebrants(now);
      if (!celebrants.length) {
        lastAnnouncedDay = dayKey;
        return;
      }
      const sent = await announceBirthdays(client, now);
      if (sent) lastAnnouncedDay = dayKey;
    } catch (error) {
      logger.warn(`Scheduler ulang tahun gagal: ${error.message}`);
    } finally {
      announcing = false;
    }
  };
  birthdayTimer = setInterval(tick, 60 * 1000);
  if (birthdayTimer.unref) birthdayTimer.unref();
  tick();
  return birthdayTimer;
}

function stopBirthdayScheduler() {
  if (birthdayTimer) {
    clearInterval(birthdayTimer);
    birthdayTimer = null;
  }
}

/**
 * Umumkan konser terjadwal: setlist dari antrean request (didahulukan)
 * + lagu acak, dikirim ke channel pengumuman konser. Dipakai `!concert`.
 * Mengembalikan { ok, songs, requested, channelId } atau { ok: false, reason }.
 */
async function announceConcert(client, count = 3) {
  const { songs, requested } = buildSetlistFromRequests(count);
  const channel = resolveAnnounceChannel(client, [
    config.concertChannelId,
    config.birthdayAnnounceChannelId,
    config.welcomeChannelId,
  ]);
  if (!channel) return { ok: false, reason: 'nochannel' };

  const queueMap = new Map(requests.map((r) => [r.title, r]));
  const lines = songs
    .map((s, i) => {
      const req = queueMap.get(s.title);
      const tag = req ? ` 🎶 *(request dari <@${req.userId}>)*` : '';
      return `${i + 1}. 🎵 **${s.title}** — ${s.genre}${tag}`;
    })
    .join('\n');
  const note =
    requested > 0
      ? `${requested} lagu dari antrean request Lumina dibawakan malam ini! 🎶`
      : 'Malam ini Lumi membawakan setlist pilihan! 🎤';

  try {
    const sent = await channel.send({
      embeds: [
        embed({
          title: '🎤 Konser Lumi Malam Ini!',
          description:
            `Lumi on stage! ✨ Konser dimulai — setlist malam ini:\n${lines}\n\n${note}\n` +
            'Siapkan lightstick-mu, Lumina! 💜',
          color: COLORS.primary,
          footer: 'Lumi on stage! ✨',
        }),
      ],
    });
    if (sent && typeof sent.react === 'function') {
      for (const emoji of ['✨', '🎤', '💜']) {
        try {
          await sent.react(emoji);
        } catch {
          // abaikan — efek lightstick tidak boleh menggagalkan konser
        }
      }
    }
    logger.info(`Konser diumumkan: ${songs.length} lagu (${requested} dari request).`);
    return { ok: true, songs, requested, channelId: channel.id };
  } catch (error) {
    logger.warn(`Gagal mengumumkan konser: ${error.message}`);
    return { ok: false, reason: 'sendfailed' };
  }
}
function buildSetlistFromRequests(count = 3) {
  const target = Math.max(1, count);
  const queued = requests
    .map((r) => SONGS.find((s) => s.title === r.title))
    .filter(Boolean);
  const songs = [...queued].slice(0, target);
  if (songs.length < target) {
    const rest = SONGS.filter((s) => !songs.includes(s)).sort(() => Math.random() - 0.5);
    for (const song of rest) {
      if (songs.length >= target) break;
      songs.push(song);
    }
  }
  return { songs, requested: songs.filter((s) => queued.includes(s)).length };
}

module.exports = {
  SONGS,
  BIRTHDAY_SONG,
  parseBirthday,
  daysUntilBirthday,
  isBirthdayOn,
  buildBirthdayConcertEmbed,
  resolveAnnounceChannel,
  announceBirthdays,
  announceConcert,
  startBirthdayScheduler,
  stopBirthdayScheduler,
  pickSong,
  randomSetlist,
  pickEncore,
  requests,
  loadRequests,
  saveRequests,
  addRequest,
  listRequests,
  clearRequests,
  dequeueRequest,
  buildSetlistFromRequests,
  isNightHour,
  getNightContext,
  NIGHT_PROMPT,
  NIGHT_FALLBACKS,
  LUMINA_ROLE_NAME,
  findLuminaRole,
  ensureLuminaRole,
  assignLuminaRole,
  buildWelcomeEmbed,
};
