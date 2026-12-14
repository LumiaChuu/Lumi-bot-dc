require('dotenv').config();

function num(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const config = {
  token: process.env.DISCORD_TOKEN || '',
  clientId: process.env.CLIENT_ID || '',
  prefix: process.env.PREFIX || '!',
  welcomeChannelId: process.env.WELCOME_CHANNEL_ID || '',

  groq: {
    apiKey: process.env.GROQ_API_KEY || '',
    url: process.env.GROQ_URL || 'https://api.groq.com/openai/v1/chat/completions',
    model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
  },

  cooldownSeconds: num(process.env.COOLDOWN_SECONDS, 5),
  lumiMemorySize: num(process.env.LUMI_MEMORY_SIZE, 10),
  lumiMaxTokens: num(process.env.LUMI_MAX_TOKENS, 500),
  lumiTemperature: num(process.env.LUMI_TEMPERATURE, 0.8),

  weatherCacheMs: num(process.env.WEATHER_CACHE_MS, 10 * 60 * 1000),
  translateCacheMs: num(process.env.TRANSLATE_CACHE_MS, 60 * 60 * 1000),

  reminderIntervalMs: num(process.env.REMINDER_INTERVAL_MS, 30 * 1000),
  remindersFile: process.env.REMINDERS_FILE || 'data/reminders.json',

  userAgent: process.env.USER_AGENT || 'LumiBot/2.0 (+https://github.com/LumiaChuu/Lumi-bot-dc)',
};

const REQUIRED = [
  ['DISCORD_TOKEN', config.token],
];

const missing = REQUIRED.filter(([, value]) => !value).map(([key]) => key);

/**
 * Validasi env wajib. Melempar error dengan pesan yang jelas.
 */
function validate() {
  if (missing.length > 0) {
    throw new Error(
      `Environment variable belum diset: ${missing.join(', ')}. ` +
        'Salin .env.example menjadi .env lalu isi nilainya.'
    );
  }
  return true;
}

module.exports = { config, validate, missing };
