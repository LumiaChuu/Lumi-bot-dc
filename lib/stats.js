const fs = require('fs');
const path = require('path');
const { config } = require('./config');

// Statistik pengguna: userId -> { commands, xp, joinedAt, lastActive }
const stats = new Map();

const XP_PER_COMMAND = 5;
const BIRTHDAY_BONUS_XP = 50;
const BIRTHDAY_BADGE = '🎂 Birthday Lumina';
const GAMER_BADGE = '🎮 Gamer Lumina';
const REQUESTER_BADGE = '🎶 Requester Lumina';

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
 * Check-in harian Lumina. Poin kedekatan hanya bisa diperoleh sekali per hari
 * UTC agar tidak bisa difarm dengan mengulang command.
 */
function checkIn(userId, date = new Date()) {
  const entry = ensure(userId);
  const today = date.toISOString().slice(0, 10);
  if (entry.lastCheckInDate === today) {
    return { awarded: false, affinity: entry.affinity || 0, streak: entry.checkInStreak || 0 };
  }
  const previous = entry.lastCheckInDate;
  const yesterday = new Date(date);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);
  entry.checkInStreak = previous === yesterdayKey ? (entry.checkInStreak || 0) + 1 : 1;
  entry.lastCheckInDate = today;
  entry.affinity = (entry.affinity || 0) + 10;
  saveStats();
  return { awarded: true, affinity: entry.affinity, streak: entry.checkInStreak };
}

function getBond(userId) {
  const entry = ensure(userId);
  return { affinity: entry.affinity || 0, streak: entry.checkInStreak || 0, lastCheckInDate: entry.lastCheckInDate || null };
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

/**
 * Daftar Lumina teratas berdasarkan XP (untuk leaderboard fans).
 */
function getTopByXp(limit = 10) {
  return [...stats.entries()]
    .map(([userId, entry]) => ({
      userId,
      xp: entry.xp || 0,
      commands: entry.commands || 0,
      level: level(entry.xp || 0),
    }))
    .filter((row) => row.xp > 0)
    .sort((a, b) => b.xp - a.xp || b.commands - a.commands)
    .slice(0, Math.max(1, limit));
}

/**
 * Simpan tanggal ulang tahun user ({ month, day }) — ikut persisten
 * ke data/stats.json bersama entri statistiknya.
 */
function setBirthday(userId, month, day) {
  const entry = ensure(userId);
  entry.birthday = { month, day };
  saveStats();
  return entry.birthday;
}

function getBirthday(userId) {
  return get(userId)?.birthday || null;
}

/** Daftar userId yang ulang tahunnya jatuh pada tanggal tersebut. */
function getBirthdaysOn(month, day) {
  const ids = [];
  for (const [userId, entry] of stats.entries()) {
    if (entry.birthday && entry.birthday.month === month && entry.birthday.day === day) {
      ids.push(userId);
    }
  }
  return ids;
}

/**
 * Beri bonus XP ulang tahun (+ badge) — hanya sekali per tahun kalender.
 * Mengembalikan { awarded, xp, badge }.
 */
function awardBirthdayBonus(userId, year) {
  const entry = ensure(userId);
  const already = entry.birthdayBonusYear === year;
  if (!already) {
    entry.xp = (entry.xp || 0) + BIRTHDAY_BONUS_XP;
    entry.birthdayBonusYear = year;
    entry.badges = entry.badges || {};
    entry.badges.birthday = true;
    saveStats();
  }
  return { awarded: !already, xp: entry.xp || 0, badge: BIRTHDAY_BADGE };
}

/**
 * Daftar selebran ulang tahun pada tanggal tertentu (default hari ini):
 * [{ userId, username, bonusXp, badge }]. Bila bonus belum pernah
 * diberikan untuk tahun ini, fungsi ini memberikannya (idempoten).
 */
function getBirthdayCelebrants(date = new Date()) {
  return getBirthdaysOn(date.getMonth() + 1, date.getDate()).map((userId) => {
    const entry = ensure(userId);
    const bonus = awardBirthdayBonus(userId, date.getFullYear());
    return {
      userId,
      username: entry.username || userId,
      bonusXp: bonus.awarded ? BIRTHDAY_BONUS_XP : 0,
      badge: bonus.badge,
    };
  });
}

/**
 * Beri badge sekali (idempoten). Mengembalikan true bila badge baru diberikan.
 */
function awardBadge(userId, key) {
  const entry = ensure(userId);
  entry.badges = entry.badges || {};
  if (entry.badges[key]) return false;
  entry.badges[key] = true;
  saveStats();
  return true;
}

module.exports = { recordCommand, get, level, progress, setJoinedAt, getTopByXp, checkIn, getBond, setBirthday, getBirthday, getBirthdaysOn, awardBirthdayBonus, getBirthdayCelebrants, awardBadge, BIRTHDAY_BONUS_XP, BIRTHDAY_BADGE, GAMER_BADGE, REQUESTER_BADGE, stats, XP_PER_COMMAND, loadStats, saveStats };
