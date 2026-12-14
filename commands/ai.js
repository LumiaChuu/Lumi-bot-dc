const { embed, COLORS, truncate } = require('../lib/util');
const lumi = require('../lib/lumi');

async function lumiCommand(message, args) {
  if (args[0] === 'reset') {
    const cleared = lumi.resetMemory(message.author.id);
    return message.reply(
      cleared
        ? '🧹 Memori percakapan kita sudah dihapus. Kita mulai dari nol!'
        : '🧹 Belum ada memori yang perlu dihapus kok.'
    );
  }

  if (args.length === 0) {
    return message.reply('💬 Silakan beri aku pesan, contoh: `!lumi apa kabar?`');
  }

  const userMessage = args.join(' ');
  const reply = await lumi.getLumiAIResponse(message.author.id, userMessage);

  return message.reply({
    embeds: [
      embed({
        title: `💬 Lumi — ${message.author.username}`,
        description: truncate(reply, 4000),
        color: COLORS.info,
        footer: 'Lumi AI • Groq + fallback lokal',
      }),
    ],
  });
}

module.exports = { lumi: lumiCommand };