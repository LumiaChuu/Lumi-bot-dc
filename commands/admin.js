const { embed, COLORS, formatDuration } = require('../lib/util');
const stats = require('../lib/stats');
const game = require('../lib/game');
const reminders = require('../lib/reminders');
const idol = require('../lib/idol');
const backupService = require('../lib/backup');
const { config } = require('../lib/config');

async function dashboard(message) {
  const guild = message.guild;
  if (!guild) return message.reply('Dashboard hanya tersedia di dalam server.');
  const entries = [...stats.stats.values()];
  const totalXp = entries.reduce((sum, item) => sum + (Number(item.xp) || 0), 0);
  const totalCommands = entries.reduce((sum, item) => sum + (Number(item.commands) || 0), 0);
  const fields = [
    { name: '🏠 Server', value: guild.name, inline: true },
    { name: '👥 Member', value: String(guild.memberCount || guild.members.cache.size), inline: true },
    { name: '🌐 Server bot', value: String(message.client.guilds.cache.size), inline: true },
    { name: '⏱️ Uptime', value: formatDuration(message.client.uptime || 0), inline: true },
    { name: '📡 WebSocket', value: `${Math.round(message.client.ws.ping)} ms`, inline: true },
    { name: '🎮 Game aktif', value: String(game.gameSessions.size), inline: true },
    { name: '🏆 Pemain tercatat', value: String(game.leaderboard.size), inline: true },
    { name: '✨ Pengguna ber-XP', value: String(entries.length), inline: true },
    { name: '⭐ Total XP', value: totalXp.toLocaleString('id-ID'), inline: true },
    { name: '⌨️ Perintah tercatat', value: totalCommands.toLocaleString('id-ID'), inline: true },
    { name: '⏰ Pengingat aktif', value: String(reminders.reminders.size), inline: true },
    { name: '🎶 Request lagu', value: String(idol.requests.length), inline: true },
    { name: '🤖 AI', value: config.groq.apiKey ? 'Groq aktif' : 'Fallback lokal', inline: true },
  ];
  return message.channel.send({ embeds: [embed({ title: '📊 Lumi Bot — Dashboard', description: 'Ringkasan aktivitas dan kesehatan stage Lumi.', color: COLORS.primary, fields, footer: 'Lumi on stage! ✨ • Data agregat dari penyimpanan bot' })] });
}
async function backup(message, args) {
  const action = (args[0] || '').toLowerCase();
  if (action === 'create') {
    const result = backupService.createBackup();
    return message.reply(`💾 Backup berhasil dibuat: \`${result.filename}\`\nXP: ${result.counts.stats} • Game: ${result.counts.game} • Pengingat: ${result.counts.reminders} • Request: ${result.counts.requests}\nFile tersimpan lokal di \`data/backups/\`.`);
  }
  if (action === 'restore') {
    try {
      const counts = backupService.restoreBackup(args[1]);
      return message.reply(`♻️ Pemulihan selesai. XP: ${counts.stats} • Game: ${counts.game} • Pengingat: ${counts.reminders} • Request: ${counts.requests}. Data aktif telah dimuat ulang.`);
    } catch (error) { return message.reply(`❌ Backup tidak dipulihkan: ${error.message}`); }
  }
  const files = backupService.listBackups();
  return message.reply(`Gunakan \`!backup create\` atau \`!backup restore <nama-file>\`.\nBackup tersedia: ${files.length ? files.slice(0, 5).join(', ') : 'belum ada'}`);
}
module.exports = { dashboard, backup };
