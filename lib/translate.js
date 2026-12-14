const { config } = require('./config');
const logger = require('./logger');

const MYMEMORY_URL = 'https://api.mymemory.translated.net/get';

// cache: key -> { expires, data }
const cache = new Map();

const LANG_ALIASES = {
  id: 'id',
  ind: 'id',
  indonesia: 'id',
  inggris: 'en',
  english: 'en',
  en: 'en',
  jawa: 'jw',
  jepang: 'ja',
  japan: 'ja',
  ja: 'ja',
  korea: 'ko',
  ko: 'ko',
  china: 'zh',
  zh: 'zh',
  prancis: 'fr',
  french: 'fr',
  spanyol: 'es',
  spanish: 'es',
  jerman: 'de',
  german: 'de',
  arab: 'ar',
  arabic: 'ar',
  portugis: 'pt',
  portuguese: 'pt',
  rusia: 'ru',
  russian: 'ru',
  ru: 'ru',
};

const LANG_NAMES = {
  id: 'Bahasa Indonesia',
  en: 'Inggris',
  jw: 'Jawa',
  ja: 'Jepang',
  ko: 'Korea',
  zh: 'Mandarin',
  fr: 'Prancis',
  es: 'Spanyol',
  de: 'Jerman',
  ar: 'Arab',
  pt: 'Portugis',
  ru: 'Rusia',
  it: 'Italia',
  nl: 'Belanda',
  th: 'Thai',
  vi: 'Vietnam',
};

const KNOWN_CODES = new Set(Object.values(LANG_ALIASES));

/**
 * Normalisasi nama/iso bahasa ke kode 2 huruf. Null bila tidak dikenali.
 */
function normalizeLanguage(input) {
  const raw = String(input || '').trim().toLowerCase();
  if (!raw) return null;
  if (LANG_ALIASES[raw]) return LANG_ALIASES[raw];
  if (KNOWN_CODES.has(raw)) return raw;
  return null;
}

function languageName(code) {
  return LANG_NAMES[code] || code.toUpperCase();
}

function cacheGet(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function cacheSet(key, data) {
  cache.set(key, { expires: Date.now() + config.translateCacheMs, data });
  return data;
}

/**
 * Terjemahkan teks ke bahasa target. Return { ok, data } atau { ok: false, error }.
 */
async function translateText(text, targetLang) {
  const source = String(text || '').trim();
  const target = normalizeLanguage(targetLang);

  if (!source) return { ok: false, error: 'Teks tidak boleh kosong.' };
  if (!target) {
    return {
      ok: false,
      error: `Bahasa "${targetLang}" tidak dikenali. Contoh: inggris, jepang, jerman.`,
    };
  }
  if (source.length > 500) {
    return { ok: false, error: 'Teks terlalu panjang (maksimal 500 karakter).' };
  }

  const cacheKey = `${target}:${source.toLowerCase()}`;
  const cached = cacheGet(cacheKey);
  if (cached) return { ok: true, data: cached, cached: true };

  try {
    const url = `${MYMEMORY_URL}?q=${encodeURIComponent(source)}&langpair=autodetect|${target}`;
    const response = await fetch(url, {
      headers: { 'User-Agent': config.userAgent, Accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const translated = data.responseData?.translatedText;
    if (!translated) throw new Error('Respons tanpa teks terjemahan');

    const result = {
      original: source,
      translated,
      target,
      targetName: languageName(target),
      detectedSource: data.responseData?.match?.matchQuality ? data.respondedLanguage : null,
    };
    cacheSet(cacheKey, result);
    return { ok: true, data: result };
  } catch (error) {
    logger.error('MyMemory gagal:', error.message);
    return { ok: false, error: 'Gagal menerjemahkan teks. Coba lagi beberapa saat lagi.' };
  }
}

module.exports = { translateText, normalizeLanguage, languageName };
