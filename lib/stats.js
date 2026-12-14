const fs = require('fs');
const path = require('path');
const { config } = require('./config');

// Statistik pengguna: userId -> { commands, xp, joinedAt, lastActive }
const stats = new Map();

const XP_PER_COMMAND = 5;

function statsFile() {
  return path.isAbsolute(config.statsFile)
    ? config.statsFile
    : path.join(__dirname, '..', config.statsFile);
}

/**
 * Muat statistik dari disk saat start.
 */
function loadStats() {
  try {
    const target = statsFile();
    if (!fs.existsSync(target)) return 0;
    const raw = JSON.parse(fs.readFileSync(target, 'utf8'));
    if (!Array.isArray(raw)) return 0;
    let restored = 0;
    for (const pair of raw) {
      if (!Array.isArray(pair) || pair.length !== 2) continue;
      const [userId, value] = pair;
      if (!userId) continue;
      stats.set(userId, value);
      restored += 1;
    }
    if (restored) console.log(`[stats] Memuat ${restored} entri dari ${target}`);
    return restored;
  } catch (error) {
    console.error('[stats] Gagal memuat statistik:', error.message);
    return 0;
  }
}

/**
 * Simpan statistik ke disk.
 */
function saveStats() {
  try {
    const target = statsFile();
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify([...stats.entries()], null, 2), 'utf8');
  } catch (error) {
    console.error('[stats] Gagal menyimpan statistik:', error.message);
  }
}

function ensure(userId) {
  if (!stats.has(userId)) {
    stats.set(userId, { commands: 0, xp: 0, joinedAt: null, lastActive: null });
  }
  return stats.get(userId);
}

/**
 * Catat penggunaan perintah dan tambahkan XP.
 */
function recordCommand(userId, joinedAt = null) {
  const entry = ensure(userId);
  entry.commands += 1;
  entry.xp += XP_PER_COMMAND;
  entry.lastActive = Date.now();
  if (joinedAt && !entry.joinedAt) entry.joinedAt = joinedAt;
  saveStats();
  return entry;
}

function get(userId) {
  return ensure(userId);
}

/**
 * Level dari total XP (1 + floor(sqrt(xp/100))).
 */
function level(xp) {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
}

function progress(xp) {
  const currentLevel = level(xp);
  const currentBase = (currentLevel - 1) ** 2 * 100;
  const nextBase = currentLevel ** 2 * 100;
  const needed = nextBase - currentBase;
  const done = xp - currentBase;
  return {
    level: currentLevel,
    xp,
    current: done,
    needed,
    percent: Math.min(100, Math.round((done / needed) * 100)),
  };
}

function setJoinedAt(userId, joinedAt) {
  const entry = ensure(userId);
  entry.joinedAt = joinedAt;
  saveStats();
  return entry;
}

module.exports = { recordCommand, get, level, progress, setJoinedAt, stats, XP_PER_COMMAND, loadStats, saveStats };
