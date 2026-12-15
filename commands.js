const { config } = require('./lib/config');
const game = require('./lib/game');
const permissions = require('./lib/permissions');

const general = require('./commands/general');
const helpCmd = require('./commands/help');
const ai = require('./commands/ai');
const util = require('./commands/util');
const gameCmds = require('./commands/game');
const admin = require('./commands/admin');

// Cooldown per-user: `${userId}:${cmdName}` -> timestamp
const cooldowns = new Map();

const NO_COOLDOWN = new Set(['help', 'ping']);

// Dibaca dinamis agar perubahan COOLDOWN_SECONDS lewat hot-reload langsung berlaku.
function getCooldownMs() {
  return Math.max(0, config.cooldownSeconds) * 1000;
}

function cleanupCooldowns() {
  const now = Date.now();
  const limit = getCooldownMs();
  for (const [key, timestamp] of cooldowns) {
    if (now - timestamp > limit) cooldowns.delete(key);
  }
}
const cleanupTimer = setInterval(cleanupCooldowns, 60 * 1000);
if (cleanupTimer.unref) cleanupTimer.unref();

function isOnCooldown(userId, cmdName) {
  const key = `${userId}:${cmdName}`;
  const last = cooldowns.get(key);
  if (!last) return false;
  return Date.now() - last < getCooldownMs();
}

function setCooldown(userId, cmdName) {
  cooldowns.set(`${userId}:${cmdName}`, Date.now());
}

function remainingCooldown(userId, cmdName) {
  const last = cooldowns.get(`${userId}:${cmdName}`);
  return last ? Math.max(0, getCooldownMs() - (Date.now() - last)) : 0;
}

const commandMap = new Map();
commandMap.set('help', helpCmd.help);
commandMap.set('ping', general.ping);
commandMap.set('lumi', ai.lumi);
commandMap.set('quote', general.quote);
commandMap.set('joke', general.joke);
commandMap.set('mood', general.mood);
commandMap.set('checkin', general.checkin);
commandMap.set('bond', general.bond);
commandMap.set('setlist', general.setlist);
commandMap.set('song', general.song);
commandMap.set('encore', general.encore);
commandMap.set('request', general.request);
commandMap.set('requests', general.requests);
commandMap.set('birthday', general.birthday);
commandMap.set('album', general.album);
commandMap.set('concert', general.concert);
commandMap.set('lumina', general.lumina);
commandMap.set('botinfo', general.botinfo);
commandMap.set('avatar', general.avatar);
commandMap.set('serverinfo', general.serverinfo);
commandMap.set('userinfo', general.userinfo);
commandMap.set('invite', util.invite);
commandMap.set('weather', util.weather);
commandMap.set('translate', util.translate);
commandMap.set('calc', util.calc);
commandMap.set('poll', util.poll);
commandMap.set('remind', util.remind);
commandMap.set('game', gameCmds.game);
commandMap.set('games', gameCmds.games);
commandMap.set('leaderboard', gameCmds.leaderboard);
commandMap.set('dashboard', admin.dashboard);
commandMap.set('backup', admin.backup);

// `!reminder list` / `!reminder cancel <id>`
commandMap.set('reminder', async (message, args) => {
  const sub = (args[0] || '').toLowerCase();
  if (sub === 'cancel') return util.reminderCancel(message, args.slice(1));
  return util.reminderList(message, args);
});

module.exports = {
  commandMap,
  gameSessions: game.gameSessions,
  cooldowns,
  config,
  isOnCooldown,
  setCooldown,
  remainingCooldown,
  getCooldownMs,
  NO_COOLDOWN,
  canRun: permissions.canRun,
  isAdmin: permissions.isAdmin,
  isAdminOnly: permissions.isAdminOnly,
  denyMessage: permissions.denyMessage,
  get ADMIN_ONLY() {
    return permissions.getAdminOnlySet();
  },
};