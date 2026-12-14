const fs = require('fs');
const path = require('path');
const { config } = require('./config');

const MAX_ATTEMPTS = 5;

// Sesi aktif: userId -> { target, attempts, startedAt }
const gameSessions = new Map();

// Leaderboard: userId -> { attempts, totalGames, bestAttempts }
const leaderboard = new Map();

function gameFile() {
  return path.isAbsolute(config.gameFile)
    ? config.gameFile
    : path.join(__dirname, '..', config.gameFile);
}

/**
 * Muat gameSessions dan leaderboard dari disk saat start.
 */
function loadGame() {
  try {
    const target = gameFile();
    if (!fs.existsSync(target)) return 0;
    const raw = JSON.parse(fs.readFileSync(target, 'utf8'));
    if (!Array.isArray(raw)) return 0;

    let restoredSessions = 0;
    for (const item of raw) {
      if (item && item.userId && item.target !== undefined) {
        gameSessions.set(item.userId, {
          target: item.target,
          attempts: item.attempts || 0,
          startedAt: item.startedAt || Date.now(),
        });
        restoredSessions += 1;
      }
    }

    for (const item of raw) {
      if (item && item.userId && item.bestAttempts !== undefined) {
        leaderboard.set(item.userId, {
          attempts: item.attempts ?? null,
          totalGames: item.totalGames || 0,
          bestAttempts: item.bestAttempts,
        });
      }
    }

    if (restoredSessions > 0 || leaderboard.size > 0) {
      console.log(`[game] Memuat data dari ${target} (${restoredSessions} sesi, ${leaderboard.size} pemain)`);
    }
    return restoredSessions;
  } catch (error) {
    console.error('[game] Gagal memuat game data:', error.message);
    return 0;
  }
}

/**
 * Simpan gameSessions dan leaderboard ke disk.
 */
function saveGame() {
  try {
    const target = gameFile();
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const data = [];
    for (const [userId, session] of gameSessions) {
      data.push({
        userId,
        target: session.target,
        attempts: session.attempts,
        startedAt: session.startedAt,
      });
    }
    for (const [userId, value] of leaderboard) {
      data.push({
        userId,
        attempts: value.attempts,
        totalGames: value.totalGames,
        bestAttempts: value.bestAttempts,
      });
    }
    fs.writeFileSync(target, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error('[game] Gagal menyimpan game data:', error.message);
  }
}

/**
 * Start a new guessing session.
 */
function startSession(userId) {
  const target = Math.floor(Math.random() * 100) + 1;
  const session = { target, attempts: 0, startedAt: Date.now() };
  gameSessions.set(userId, session);
  return session;
}

function getSession(userId) {
  return gameSessions.get(userId) || null;
}

function stopSession(userId) {
  return gameSessions.delete(userId);
}

/**
 * Evaluasi tebakan terhadap sesi aktif.
 * Return { status, message } dengan status:
 *  - 'inactive'  : belum ada sesi
 *  - 'invalid'   : tebakan di luar rentang / bukan angka
 *  - 'correct'   : tebakan tepat
 *  - 'gameover'  : batas percobaan habis
 *  - 'hint'      : masih ada kesempatan
 */
function makeGuess(userId, rawGuess) {
  const session = gameSessions.get(userId);
  if (!session) {
    return { status: 'inactive', message: 'Kamu belum memulai game. Ketik `!game start` untuk mulai.' };
  }

  const guess = parseInt(rawGuess, 10);
  if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
    return { status: 'invalid', message: 'Masukkan angka antara 1 sampai 100.' };
  }

  session.attempts += 1;

  if (guess === session.target) {
    recordWin(userId, session.attempts);
    gameSessions.delete(userId);
    return {
      status: 'correct',
      attempts: session.attempts,
      target: session.target,
      message: `🎉 Selamat! Kamu menebak angka ${session.target} dengan benar dalam ${session.attempts} percobaan!`,
    };
  }

  if (session.attempts >= MAX_ATTEMPTS) {
    const target = session.target;
    gameSessions.delete(userId);
    return {
      status: 'gameover',
      attempts: session.attempts,
      target,
      message: `😅 Game over. Angkanya adalah ${target}.`,
    };
  }

  const hint = guess < session.target ? 'lebih besar' : 'lebih kecil';
  return {
    status: 'hint',
    attempts: session.attempts,
    remaining: MAX_ATTEMPTS - session.attempts,
    hint,
    message: `❌ Salah! Coba angka yang ${hint}. (Percobaan ${session.attempts}/${MAX_ATTEMPTS})`,
  };
}

function recordWin(userId, attempts) {
  const entry = leaderboard.get(userId) || { attempts: null, totalGames: 0, bestAttempts: null };
  entry.totalGames += 1;
  if (entry.bestAttempts === null || attempts < entry.bestAttempts) entry.bestAttempts = attempts;
  leaderboard.set(userId, entry);
  saveGame(); // Persist leaderboard & sessions
}

function getStats(userId) {
  return leaderboard.get(userId) || { attempts: null, totalGames: 0, bestAttempts: null };
}

/**
 * Leaderboard terurut dari tebakan terbaik (kecil) ke terburuk.
 */
function getLeaderboard(limit = 10) {
  return [...leaderboard.entries()]
    .filter(([, value]) => value.bestAttempts !== null)
    .sort((a, b) => a[1].bestAttempts - b[1].bestAttempts || a[1].totalGames - b[1].totalGames)
    .slice(0, limit)
    .map(([userId, value]) => ({ userId, ...value }));
}

module.exports = {
  MAX_ATTEMPTS,
  gameSessions,
  leaderboard,
  startSession,
  getSession,
  stopSession,
  makeGuess,
  getStats,
  getLeaderboard,
  loadGame,
  saveGame,
};
