const MAX_ATTEMPTS = 5;

// Sesi aktif: userId -> { target, attempts, startedAt }
const gameSessions = new Map();

// Leaderboard: userId -> { attempts, totalGames, bestAttempts }
const leaderboard = new Map();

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
};
