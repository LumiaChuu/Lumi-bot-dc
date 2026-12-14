const fs = require('fs');
const path = require('path');
const { config } = require('./config');
const logger = require('./logger');
const { parseDuration } = require('./util');

// Pengingat aktif: id -> { id, userId, channelId, guildId, text, dueAt, createdAt }
const reminders = new Map();

let timer = null;
let nextId = 1;

function filePath() {
  return path.isAbsolute(config.remindersFile)
    ? config.remindersFile
    : path.join(__dirname, '..', config.remindersFile);
}

function persist() {
  try {
    const target = filePath();
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify([...reminders.values()], null, 2), 'utf8');
  } catch (error) {
    logger.error('Gagal menyimpan pengingat:', error.message);
  }
}

/**
 * Muat pengingat dari disk saat start.
 */
function load() {
  try {
    const target = filePath();
    if (!fs.existsSync(target)) return 0;
    const raw = JSON.parse(fs.readFileSync(target, 'utf8'));
    if (!Array.isArray(raw)) return 0;
    let restored = 0;
    for (const item of raw) {
      if (!item || !item.id || !item.dueAt) continue;
      reminders.set(item.id, item);
      restored += 1;
      nextId = Math.max(nextId, (Number(item.id) || 0) + 1);
    }
    if (restored) logger.info(`Memuat ${restored} pengingat dari ${target}`);
    return restored;
  } catch (error) {
    logger.error('Gagal memuat pengingat:', error.message);
    return 0;
  }
}

/**
 * Buat pengingat baru.
 */
function add({ userId, channelId, guildId, text, dueAt }) {
  const reminder = {
    id: nextId++,
    userId,
    channelId,
    guildId: guildId || null,
    text,
    dueAt,
    createdAt: Date.now(),
  };
  reminders.set(reminder.id, reminder);
  persist();
  return reminder;
}

/**
 * Hapus pengingat berdasarkan id.
 */
function remove(id) {
  const existed = reminders.delete(id);
  if (existed) persist();
  return existed;
}

/**
 * Daftar pengingat milik seorang user.
 */
function listByUser(userId) {
  return [...reminders.values()]
    .filter((r) => r.userId === userId)
    .sort((a, b) => a.dueAt - b.dueAt);
}

function listAll() {
  return [...reminders.values()].sort((a, b) => a.dueAt - b.dueAt);
}

/**
 * Jalankan interval: kirim pengingat yang jatuh tempo lalu bersihkan.
 * callback(userId, reminder) digunakan untuk mengirim pesan.
 */
function start(client, intervalMs = config.reminderIntervalMs) {
  stop();
  const tick = async () => {
    const now = Date.now();
    const due = listAll().filter((r) => r.dueAt <= now);
    for (const reminder of due) {
      let sent = false;
      try {
        const user = await client.users.fetch(reminder.userId).catch(() => null);
        if (user) {
          await user.send(`⏰ **Pengingat:** ${reminder.text}`);
          sent = true;
        }
      } catch (e) {}
      if (!sent && reminder.guildId) {
        try {
          const guild = client.guilds.cache.get(reminder.guildId);
          if (guild) {
            const channel = guild.channels.cache.get(reminder.channelId) ||
              guild.channels.cache.find(ch => ch.isTextBased() && ch.permissionsFor(guild.members.me).has('SendMessages'));
            if (channel) {
              await channel.send(`⏰ **Pengingat:** ${reminder.text} <@${reminder.userId}>`);
              sent = true;
            }
          }
        } catch (e) {}
      }
      if (!sent) {
        logger.warn(`Tidak bisa mengirim pengingat #${reminder.id} ke ${reminder.userId}`);
      }
      reminders.delete(reminder.id);
    }
    if (due.length) persist();
  };

  timer = setInterval(tick, intervalMs);
  if (timer.unref) timer.unref();
  tick().catch(() => {});
  return timer;
}

function stop() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

module.exports = {
  add,
  remove,
  listByUser,
  listAll,
  load,
  persist,
  start,
  stop,
  parseDuration,
  reminders,
};
