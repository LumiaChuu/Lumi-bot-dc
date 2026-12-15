const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

function num(value, fallback, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

function parseList(value) {
  if (!value) return [];
  return String(value).split(',').map((item) => item.trim()).filter(Boolean);
}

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
    cooldownSeconds: num(env.COOLDOWN_SECONDS, 5, 0, 3600),
    lumiMemorySize: num(env.LUMI_MEMORY_SIZE, 6, 1, 40),
    lumiMaxTokens: num(env.LUMI_MAX_TOKENS, 350, 32, 4096),
    lumiTemperature: num(env.LUMI_TEMPERATURE, 0.8, 0, 2),
    lumiRequestTimeoutMs: num(env.LUMI_REQUEST_TIMEOUT_MS, 15000, 1000, 60000),
    lumiMaxInputChars: num(env.LUMI_MAX_INPUT_CHARS, 1200, 100, 8000),
    lumiRequestsPerMinute: num(env.LUMI_REQUESTS_PER_MINUTE, 6, 1, 60),
    lumiGlobalRequestsPerMinute: num(env.LUMI_GLOBAL_REQUESTS_PER_MINUTE, 8, 1, 10),
    lumiGlobalRequestsPerDay: num(env.LUMI_GLOBAL_REQUESTS_PER_DAY, 90, 1, 100),
    lumiMinRequestIntervalMs: num(env.LUMI_MIN_REQUEST_INTERVAL_MS, 4000, 0, 60000),
    lumiMaxMemoryUsers: num(env.LUMI_MAX_MEMORY_USERS, 500, 10, 10000),
    lumiMemoryFile: env.LUMI_MEMORY_FILE || 'data/lumi-memory.json',
    nightStartHour: num(env.NIGHT_START_HOUR, 23, 0, 23),
    nightEndHour: num(env.NIGHT_END_HOUR, 5, 0, 23),
    luminaRoleId: env.LUMINA_ROLE_ID || '',
    birthdayAnnounceChannelId: env.BIRTHDAY_ANNOUNCE_CHANNEL_ID || '',
    concertChannelId: env.CONCERT_CHANNEL_ID || '',
    weatherCacheMs: num(env.WEATHER_CACHE_MS, 10 * 60 * 1000, 0),
    translateCacheMs: num(env.TRANSLATE_CACHE_MS, 60 * 60 * 1000, 0),
    reminderIntervalMs: num(env.REMINDER_INTERVAL_MS, 30 * 1000, 1000),
    remindersFile: env.REMINDERS_FILE || 'data/reminders.json',
    reminderMinMs: num(env.REMINDER_MIN_MS, 30 * 1000, 1000),
    statsFile: env.STATS_FILE || 'data/stats.json',
    gameFile: env.GAME_FILE || 'data/game.json',
    requestsFile: env.REQUESTS_FILE || 'data/requests.json',
    adminUserIds: parseList(env.ADMIN_USER_IDS),
    adminOnlyCommands: parseList(env.ADMIN_ONLY_COMMANDS).map((c) => c.toLowerCase()),
    configWatch: env.CONFIG_WATCH !== '0',
    userAgent: env.USER_AGENT || 'LumiBot/2.1 (+https://github.com/LumiaChuu/Lumi-bot-dc)',
  };
}

const config = buildConfig();

function computeMissing(cfg) {
  return [['DISCORD_TOKEN', cfg.token]].filter(([, value]) => !value).map(([key]) => key);
}

let missing = computeMissing(config);

function validate() {
  missing = computeMissing(config);
  if (missing.length) {
    throw new Error(`Environment variable belum diset: ${missing.join(', ')}. Salin .env.example menjadi .env lalu isi nilainya.`);
  }
  return true;
}

function envFilePath() {
  return path.join(__dirname, '..', '.env');
}

function reloadConfig() {
  const before = JSON.stringify(config);
  dotenv.config({ path: envFilePath(), override: true });
  const fresh = buildConfig();
  fresh.token = config.token;
  Object.assign(config, fresh);
  missing = computeMissing(config);
  const previous = JSON.parse(before);
  return Object.keys(fresh).filter((key) => JSON.stringify(fresh[key]) !== JSON.stringify(previous[key]));
}

let watcher = null;
let reloadTimer = null;

function watchConfig(onChange) {
  if (!config.configWatch || watcher) return watcher;
  const target = envFilePath();
  watcher = fs.watchFile(target, { interval: 1000 }, () => {
    if (reloadTimer) clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => {
      try {
        const changed = reloadConfig();
        if (changed.length) {
          console.log(`[config] .env berubah: ${changed.join(', ')}`);
          if (typeof onChange === 'function') onChange(changed);
        }
      } catch (error) {
        console.error('[config] Gagal memuat ulang config:', error.message);
      }
    }, 300);
    reloadTimer.unref?.();
  });
  watcher.unref?.();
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
  config, validate, get missing() { return missing; },
  buildConfig, reloadConfig, watchConfig, unwatchConfig,
};
