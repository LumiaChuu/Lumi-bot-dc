const { config } = require('./config');

// Perintah yang secara default hanya boleh dipakai admin.
// Bisa dioverride lewat ADMIN_ONLY_COMMANDS di .env (pisah koma).
const DEFAULT_ADMIN_ONLY = ['poll', 'remind', 'reminder', 'game', 'games', 'leaderboard', 'dashboard', 'backup'];

function getAdminOnlySet() {
  const custom = config.adminOnlyCommands;
  const list = custom && custom.length > 0 ? custom : DEFAULT_ADMIN_ONLY;
  return new Set(list.map((c) => String(c).toLowerCase()));
}

// Diekspor sebagai Set untuk kompatibilitas; nilai awal dari config saat ini.
const ADMIN_ONLY = getAdminOnlySet();

function hasPermission(member, flag) {
  if (!member) return false;
  const perms = member.permissions;
  if (!perms) return false;
  if (typeof perms.has === 'function') return perms.has(flag);
  if (Array.isArray(perms)) return perms.includes(flag);
  return false;
}

/**
 * Apakah pengirim pesan dianggap admin?
 * - Terdaftar di ADMIN_USER_IDS
 * - Pemilik guild
 * - Punya izin Administrator / ManageGuild / ManageMessages
 */
function isAdmin(message) {
  if (!message || !message.author) return false;
  const userId = message.author.id;

  if ((config.adminUserIds || []).includes(userId)) return true;

  const guild = message.guild;
  if (!guild) return false;
  if (guild.ownerId && guild.ownerId === userId) return true;

  const member = message.member;
  if (!member) return false;
  return (
    hasPermission(member, 'Administrator') ||
    hasPermission(member, 'ManageGuild') ||
    hasPermission(member, 'ManageMessages')
  );
}

/**
 * Bolehkan user menjalankan perintah ini?
 * Perintah di luar daftar admin-only selalu boleh.
 */
function canRun(message, cmdName) {
  if (!cmdName) return true;
  const set = getAdminOnlySet();
  if (!set.has(String(cmdName).toLowerCase())) return true;
  return isAdmin(message);
}

/**
 * Perintah ini admin-only?
 */
function isAdminOnly(cmdName) {
  return getAdminOnlySet().has(String(cmdName || '').toLowerCase());
}

function denyMessage(cmdName) {
  return `🔒 Perintah \`${cmdName}\` khusus admin server. Kamu tidak punya izin untuk menjalankannya.`;
}

module.exports = {
  ADMIN_ONLY,
  DEFAULT_ADMIN_ONLY,
  getAdminOnlySet,
  isAdmin,
  canRun,
  isAdminOnly,
  denyMessage,
};
