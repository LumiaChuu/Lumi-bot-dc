const { EmbedBuilder } = require('discord.js');

const COLORS = {
  primary: '#5865F2',
  success: '#2ECC71',
  warning: '#F1C40F',
  danger: '#E74C3C',
  info: '#3498DB',
};

/**
 * Embed standar Lumi dengan footer konsisten.
 */
function embed({ title, description, color = COLORS.primary, fields, footer, timestamp = true }) {
  const builder = new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setFooter({ text: footer || 'Lumi AI' });
  // discord.js menolak description string kosong; hanya set bila ada isi.
  if (description) builder.setDescription(description);
  if (fields && fields.length) builder.addFields(fields);
  if (timestamp) builder.setTimestamp();
  return builder;
}

/**
 * Potong teks dengan aman di batas kata.
 */
function truncate(text, max = 2000) {
  const str = String(text ?? '');
  if (str.length <= max) return str;
  return `${str.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Parse durasi ringkas: "10m", "2h", "1d30m", "45s", atau angka polos (menit).
 * Return milidetik, atau null bila tidak valid.
 */
function parseDuration(input) {
  if (input === undefined || input === null) return null;
  const raw = String(input).trim().toLowerCase();
  if (!raw) return null;

  if (/^\d+$/.test(raw)) return Number(raw) * 60 * 1000;

  const units = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  const re = /(\d+)\s*(s|m|h|d)/g;
  let total = 0;
  let matched = false;
  let m;
  while ((m = re.exec(raw)) !== null) {
    matched = true;
    total += Number(m[1]) * units[m[2]];
  }
  if (!matched) return null;

  // tolak input bercampur huruf lain, mis. "10mxyz"
  const stripped = raw.replace(re, '').trim();
  if (stripped.length > 0) return null;
  return total;
}

/**
 * Format milidetik menjadi bahasa manusia: "1 hari 2 jam 5 menit".
 */
function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '0 detik';
  const units = [
    ['hari', 24 * 60 * 60 * 1000],
    ['jam', 60 * 60 * 1000],
    ['menit', 60 * 1000],
    ['detik', 1000],
  ];
  const parts = [];
  let rest = Math.floor(ms);
  for (const [name, size] of units) {
    const value = Math.floor(rest / size);
    if (value > 0) {
      parts.push(`${value} ${name}`);
      rest -= value * size;
    }
  }
  return parts.length ? parts.join(' ') : '0 detik';
}

/**
 * Timestamp relatif Discord untuk waktu unix (ms) atau objek Date.
 */
function relativeTime(input) {
  const ms = input instanceof Date ? input.getTime() : input;
  return `<t:${Math.floor(ms / 1000)}:R>`;
}

/**
 * Ambil argumen terakhir sebagai nilai, sisanya sebagai teks gabungan.
 */
function splitLast(args) {
  const list = [...args];
  const last = list.pop();
  return { value: last ?? '', rest: list.join(' ') };
}

/**
 * Batasi jumlah elemen array.
 */
function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

module.exports = {
  COLORS,
  embed,
  truncate,
  parseDuration,
  formatDuration,
  relativeTime,
  splitLast,
  chunk,
};
