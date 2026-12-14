const { config } = require('./config');
const logger = require('./logger');

const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

// cache: key -> { expires, data }
const cache = new Map();

function cacheGet(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function cacheSet(key, data, ttl = config.weatherCacheMs) {
  cache.set(key, { expires: Date.now() + ttl, data });
  return data;
}

const WMO_CODES = {
  0: ['Cerah', '☀️'],
  1: ['Cerah berawan', '🌤️'],
  2: ['Berawan Sebagian', '⛅'],
  3: ['Berawan mendung', '☁️'],
  45: ['Berkabut', '🌫️'],
  48: ['Kabut beku', '🌫️'],
  51: ['Gerimis ringan', '🌦️'],
  53: ['Gerimis', '🌦️'],
  55: ['Gerimis lebat', '🌧️'],
  61: ['Hujan ringan', '🌦️'],
  63: ['Hujan sedang', '🌧️'],
  65: ['Hujan lebat', '🌧️'],
  71: ['Salju ringan', '🌨️'],
  73: ['Salju', '🌨️'],
  75: ['Salju lebat', '❄️'],
  80: ['Hujan lokal', '🌦️'],
  81: ['Hujan lokal sedang', '🌧️'],
  82: ['Hujan lokal deras', '⛈️'],
  95: ['Badai petir', '⛈️'],
  96: ['Badai petir + es', '⛈️'],
  99: ['Badai petir kuat', '⛈️'],
};

function describeWeather(code) {
  const entry = WMO_CODES[code] || ['Tidak diketahui', '🌡️'];
  return { text: entry[0], emoji: entry[1] };
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': config.userAgent, Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/**
 * Cari koordinat kota via Open-Meteo geocoding.
 */
async function geocode(city) {
  const key = `geo:${city.toLowerCase()}`;
  const cached = cacheGet(key);
  if (cached) return cached;

  const url = `${GEOCODE_URL}?name=${encodeURIComponent(city)}&count=1&language=id&format=json`;
  const data = await fetchJson(url);
  const place = data.results?.[0];
  if (!place) return null;

  const result = {
    name: place.name,
    region: [place.admin1, place.country].filter(Boolean).join(', '),
    latitude: place.latitude,
    longitude: place.longitude,
  };
  cacheSet(key, result);
  return result;
}

/**
 * Ambil cuaca saat ini untuk sebuah kota.
 * Return { ok, data } atau { ok: false, error }.
 */
async function getWeather(city = 'Jakarta') {
  const query = String(city).trim() || 'Jakarta';
  const cacheKey = `weather:${query.toLowerCase()}`;

  const cached = cacheGet(cacheKey);
  if (cached) return { ok: true, data: cached, cached: true };

  try {
    const place = await geocode(query);
    if (!place) {
      return { ok: false, error: `Kota "${query}" tidak ditemukan. Coba nama kota lain.` };
    }

    const url =
      `${FORECAST_URL}?latitude=${place.latitude}&longitude=${place.longitude}` +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=3';

    const data = await fetchJson(url);
    const current = data.current || {};
    const desc = describeWeather(current.weather_code);
    const daily = data.daily || {};

    const forecast = (daily.time || []).slice(0, 3).map((date, index) => ({
      date,
      max: daily.temperature_2m_max?.[index],
      min: daily.temperature_2m_min?.[index],
      code: daily.weather_code?.[index],
    }));

    const result = {
      place: place.name,
      region: place.region,
      temperature: current.temperature_2m,
      feelsLike: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      wind: current.wind_speed_10m,
      description: desc.text,
      emoji: desc.emoji,
      forecast,
    };

    cacheSet(cacheKey, result);
    return { ok: true, data: result };
  } catch (error) {
    logger.error('Open-Meteo gagal:', error.message);
    return { ok: false, error: 'Gagal mengambil data cuaca. Coba lagi beberapa saat lagi.' };
  }
}

module.exports = { getWeather, geocode, describeWeather };
