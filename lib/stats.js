// Statistik pengguna: userId -> { commands, xp, joinedAt, lastActive }
const stats = new Map();

const XP_PER_COMMAND = 5;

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
  return entry;
}

module.exports = { recordCommand, get, level, progress, setJoinedAt, stats, XP_PER_COMMAND };
