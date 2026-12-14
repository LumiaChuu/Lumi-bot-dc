const { embed, COLORS } = require('../lib/util');
const game = require('../lib/game');
const stats = require('../lib/stats');
const { config } = require('../lib/config');

async function gameCommand(message, args) {
  const sub = (args[0] || '').toLowerCase();

  if (sub === 'start') {
    const session = game.startSession(message.author.id);
    return message.channel.send({
      embeds: [
        embed({
        title: '🎤 Stage Game — Tebak Angka',
        description: `Lumi sudah memilih angka antara **1 sampai 100**! 🎲\nTebak dengan \`${config.prefix}game <angka>\` — maksimal ${game.MAX_ATTEMPTS} percobaan. Fighting, Lumina! 💪`,
          color: COLORS.primary,
        }),
      ],
    });
  }

  if (sub === 'stop') {
    const stopped = game.stopSession(message.author.id);
    return message.reply(stopped ? '🎤 Stage game dihentikan. Sampai jumpa di encore berikutnya!' : '❗ Kamu belum memulai game.');
  }

  if (sub === 'leaderboard') return leaderboardCommand(message);

  const result = game.makeGuess(message.author.id, args[0]);

  if (result.status === 'inactive') {
    return message.reply(
      `❗ ${result.message}\nMulai dengan \`${config.prefix}game start\` atau lihat peringkat dengan \`${config.prefix}game leaderboard\`.`
    );
  }

  if (result.status === 'invalid') return message.reply(`❗ ${result.message}`);

  if (result.status === 'correct') {
    const newBadge = stats.awardBadge(message.author.id, 'gamer');
    const badgeNote = newBadge ? `\n🏅 Badge baru: ${stats.GAMER_BADGE}!` : '';
    return message.channel.send({
      embeds: [
        embed({
          title: '🎉 Encore! Kamu Menang!',
          description: `${result.message}\nTotal permainan kamu: ${game.getStats(message.author.id).totalGames}\nLightstick Lumina menyala terang! ✨${badgeNote}`,
          color: COLORS.success,
        }),
      ],
    });
  }

  if (result.status === 'gameover') {
    return message.channel.send({
      embeds: [
        embed({
        title: '😅 Stage Berakhir...',
        description: result.message,
        color: COLORS.danger,
        footer: 'Jangan menyerah, comeback berikutnya pasti bisa! 💪',
        }),
      ],
    });
  }

  return message.reply(result.message);
}

async function gamesCommand(message) {
  const session = game.getSession(message.author.id);
  if (!session) {
    return message.reply(`❗ Kamu belum memulai game. Ketik \`${config.prefix}game start\` dulu.`);
  }
  const remaining = game.MAX_ATTEMPTS - session.attempts;
  await message.channel.send({
    embeds: [
      embed({
        title: '🎤 Status Stage Game',
        description: `Percobaan: **${session.attempts}/${game.MAX_ATTEMPTS}**\nSisa: **${remaining}** — semangat, Lumina! 💪`,
        color: COLORS.primary,
      }),
    ],
  });
  return message.reply('🎤 Status stage game ditampilkan di atas.');
}

async function leaderboardCommand(message) {
  const rows = game.getLeaderboard(10);
  if (rows.length === 0) {
    return message.reply('🏆 Belum ada Lumina yang memenangkan stage game. Jadilah yang pertama dengan `!game start`!');
  }

  const lines = rows.map((row, index) => {
    const medal = ['🥇', '🥈', '🥉'][index] || `\`${index + 1}.\``;
    return `${medal} <@${row.userId}> — terbaik **${row.bestAttempts}** percobaan (${row.totalGames} menang)`;
  });

  return message.channel.send({
    embeds: [
      embed({
        title: '🏆 Peringkat Lumina — Tebak Angka',
        description: lines.join('\n'),
        color: COLORS.warning,
        footer: 'Diurutkan dari tebakan paling sedikit • Fighting terus, Lumina! 💪',
      }),
    ],
  });
}

module.exports = { game: gameCommand, games: gamesCommand, leaderboard: leaderboardCommand };