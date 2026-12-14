const { config } = require('./lib/config');
const moderation = require('./lib/moderation');
const game = require('./lib/game');

const general = require('./commands/general');
const helpCmd = require('./commands/help');
const ai = require('./commands/ai');
const util = require('./commands/util');
const gameCmds = require('./commands/game');

// Cooldown per-user: `${userId}:${cmdName}` -> timestamp
const cooldowns = new Map();

const COOLDOWN_MS = Math.max(0, config.cooldownSeconds) * 1000;
const NO_COOLDOWN = new Set(['help', 'ping']);

function isOnCooldown(userId, cmdName) {
  const key = `${userId}:${cmdName}`;
  const last = cooldowns.get(key);
  if (!last) return false;
  return Date.now() - last < COOLDOWN_MS;
}

function setCooldown(userId, cmdName) {
  cooldowns.set(`${userId}:${cmdName}`, Date.now());
}

function remainingCooldown(userId, cmdName) {
  const last = cooldowns.get(`${userId}:${cmdName}`);
  return last ? Math.max(0, COOLDOWN_MS - (Date.now() - last)) : 0;
}

const commandMap = new Map();
commandMap.set('help', helpCmd.help);
commandMap.set('ping', general.ping);
commandMap.set('lumi', ai.lumi);
commandMap.set('quote', general.quote);
commandMap.set('joke', general.joke);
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

// `!reminder list` / `!reminder cancel <id>`
commandMap.set('reminder', async (message, args) => {
  const sub = (args[0] || '').toLowerCase();
  if (sub === 'cancel') return util.reminderCancel(message, args.slice(1));
  return util.reminderList(message, args);
});

module.exports = {
  commandMap,
  badWords: moderation.badWords,
  gameSessions: game.gameSessions,
  cooldowns,
  config,
  containsBadWords: moderation.containsBadWords,
  isOnCooldown,
  setCooldown,
  remainingCooldown,
  NO_COOLDOWN,
};