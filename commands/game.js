const { embed, COLORS } = require('../lib/util');
const game = require('../lib/game');
const { config } = require('../lib/config');

async function gameCommand(message, args) {
  const sub = (args[0] || '').toLowerCase();

  if (sub === 'start') {
    const session = game.startSession(message.author.id);
    return message.channel.send({
      embeds: [
        embed({
          title: '🎮 Game Tebak Angka',
          description: `Aku sudah memilih angka antara **1 sampai 100**.\nTebak dengan \`${config.prefix}game <angka>\` — maksimal ${game.MAX_ATTEMPTS} percobaan!`,
          color: COLORS.primary,
        }),
      ],
    });
  }

  if (sub === 'stop') {
    const stopped = game.stopSession(message.author.id);
    return message.reply(stopped ? '🛑 Game dihentikan.' : '❗ Kamu belum memulai game.');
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
    return message.channel.send({
      embeds: [
        embed({
          title: '🎉 Selamat!',
          description: `${result.message}\nTotal permainan kamu: ${game.getStats(message.author.id).totalGames}`,
          color: COLORS.success,
        }),
      ],
    });
  }

  if (result.status === 'gameover') {
    return message.channel.send({
      embeds: [
        embed({
          title: '😅 Game Over',
          description: result.message,
          color: COLORS.danger,
          footer: 'Coba lagi ya!',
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
        title: '🎮 Status Game',
        description: `Percobaan: **${session.attempts}/${game.MAX_ATTEMPTS}**\nSisa: **${remaining}**`,
        color: COLORS.primary,
      }),
    ],
  });
  return message.reply('🎮 Status game ditampilkan di atas.');
}

async function leaderboardCommand(message) {
  const rows = game.getLeaderboard(10);
  if (rows.length === 0) {
    return message.reply('🏆 Belum ada yang memenangkan game. Jadilah yang pertama dengan `!game start`!');
  }

  const lines = rows.map((row, index) => {
    const medal = ['🥇', '🥈', '🥉'][index] || `\`${index + 1}.\``;
    return `${medal} <@${row.userId}> — terbaik **${row.bestAttempts}** percobaan (${row.totalGames} menang)`;
  });

  return message.channel.send({
    embeds: [
      embed({
        title: '🏆 Leaderboard Tebak Angka',
        description: lines.join('\n'),
        color: COLORS.warning,
        footer: 'Diurutkan dari tebakan paling sedikit',
      }),
    ],
  });
}

module.exports = { game: gameCommand, games: gamesCommand, leaderboard: leaderboardCommand };