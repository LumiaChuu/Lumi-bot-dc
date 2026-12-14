const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

function num(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseList(value) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Bangun objek config dari env (murni, mudah diuji).
 */
function buildConfig(env = process.env) {
  return {
    token: env.DISCORD_TOKEN || '',
    clientId: env.CLIENT_ID || '',
    prefix: env.PREFIX || '!',
    welcomeChannelId: env.WELCOME_CHANNEL_ID || '',

    groq: {
      apiKey: env.GROQ_API_KEY || '',
      url: env.GROQ_URL || 'https://api.groq.com/openai/v1/chat/completions',
      model: env.GROQ_MODEL || 'openai/gpt-oss-120b',
    },

    cooldownSeconds: num(env.COOLDOWN_SECONDS, 5),
    lumiMemorySize: num(env.LUMI_MEMORY_SIZE, 10),
    lumiMaxTokens: num(env.LUMI_MAX_TOKENS, 500),
    lumiTemperature: num(env.LUMI_TEMPERATURE, 0.8),

    // Mode malam Lumi (jam lokal server bot): default 23:00–05:00.
    // Samakan kedua jam untuk menonaktifkan.
    nightStartHour: num(env.NIGHT_START_HOUR, 23),
    nightEndHour: num(env.NIGHT_END_HOUR, 5),

    // Role otomatis untuk member baru (kosong = cari/buat role "Lumina")
    luminaRoleId: env.LUMINA_ROLE_ID || '',

    // Channel pengumuman konser ulang tahun otomatis (scheduler harian).
    // Kosong = pakai WELCOME_CHANNEL_ID, lalu fallback channel teks pertama.
    birthdayAnnounceChannelId: env.BIRTHDAY_ANNOUNCE_CHANNEL_ID || '',

    // Channel pengumuman konser terjadwal (!concert). Kosong = pakai
    // BIRTHDAY_ANNOUNCE_CHANNEL_ID, lalu WELCOME_CHANNEL_ID, lalu channel teks pertama.
    concertChannelId: env.CONCERT_CHANNEL_ID || '',

    weatherCacheMs: num(env.WEATHER_CACHE_MS, 10 * 60 * 1000),
    translateCacheMs: num(env.TRANSLATE_CACHE_MS, 60 * 60 * 1000),

    reminderIntervalMs: num(env.REMINDER_INTERVAL_MS, 30 * 1000),
    remindersFile: env.REMINDERS_FILE || 'data/reminders.json',
    reminderMinMs: num(env.REMINDER_MIN_MS, 30 * 1000),
    statsFile: env.STATS_FILE || 'data/stats.json',
    gameFile: env.GAME_FILE || 'data/game.json',
    requestsFile: env.REQUESTS_FILE || 'data/requests.json',

    // Izin admin-only
    adminUserIds: parseList(env.ADMIN_USER_IDS),
    adminOnlyCommands: parseList(env.ADMIN_ONLY_COMMANDS).map((c) => c.toLowerCase()),
    configWatch: env.CONFIG_WATCH !== '0',

    userAgent: env.USER_AGENT || 'LumiBot/2.0 (+https://github.com/LumiaChuu/Lumi-bot-dc)',
  };
}

// Objek config diekspor sebagai referensi yang sama; reload memutasinya
// in-place agar semua modul yang sudah require melihat nilai terbaru.
const config = buildConfig();

function computeMissing(cfg) {
  const required = [['DISCORD_TOKEN', cfg.token]];
  return required.filter(([, value]) => !value).map(([key]) => key);
}

let missing = computeMissing(config);

/**
 * Validasi env wajib. Melempar error dengan pesan yang jelas.
 */
function validate() {
  missing = computeMissing(config);
  if (missing.length > 0) {
    throw new Error(
      `Environment variable belum diset: ${missing.join(', ')}. ` +
        'Salin .env.example menjadi .env lalu isi nilainya.'
    );
  }
  return true;
}

function envFilePath() {
  return path.join(__dirname, '..', '.env');
}

/**
 * Baca ulang .env dari disk dan terapkan ke objek config (in-place).
 * Mengembalikan daftar kunci yang berubah, atau [] bila tidak ada perubahan.
 * Token Discord tidak ikut berubah demi keamanan (sudah login).
 */
function reloadConfig() {
  const before = JSON.stringify(config);
  dotenv.config({ path: envFilePath(), override: true });
  const fresh = buildConfig();
  fresh.token = config.token; // token tidak diganti saat runtime
  Object.assign(config, fresh);
  missing = computeMissing(config);

  const changed = [];
  const after = JSON.stringify(config);
  if (before !== after) {
    for (const key of Object.keys(fresh)) {
      if (JSON.stringify(fresh[key]) !== JSON.stringify(JSON.parse(before)[key])) {
        changed.push(key);
      }
    }
  }
  return changed;
}

let watcher = null;
let reloadTimer = null;

/**
 * Pantau file .env; saat berubah, reload config secara otomatis.
 * Debounce 300ms untuk menghindari reload beruntun saat file sedang ditulis.
 */
function watchConfig(onChange) {
  if (!config.configWatch) return null;
  if (watcher) return watcher;

  const target = envFilePath();
  watcher = fs.watchFile(target, { interval: 1000 }, () => {
    if (reloadTimer) clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => {
      try {
        const changed = reloadConfig();
        if (changed.length > 0) {
          const msg = `[config] .env berubah, config dimuat ulang: ${changed.join(', ')}`;
          console.log(msg);
          if (typeof onChange === 'function') onChange(changed);
        }
      } catch (error) {
        console.error('[config] Gagal memuat ulang config:', error.message);
      }
    }, 300);
    if (reloadTimer.unref) reloadTimer.unref();
  });
  if (watcher.unref) watcher.unref();
  return watcher;
}

function unwatchConfig() {
  if (watcher) {
    fs.unwatchFile(envFilePath(), watcher);
    watcher = null;
  }
  if (reloadTimer) {
    clearTimeout(reloadTimer);
    reloadTimer = null;
  }
}

module.exports = {
  config,
  validate,
  get missing() {
    return missing;
  },
  buildConfig,
  reloadConfig,
  watchConfig,
  unwatchConfig,
};
