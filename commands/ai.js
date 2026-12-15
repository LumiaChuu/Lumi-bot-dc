const { embed, COLORS, truncate } = require('../lib/util');
const { config } = require('../lib/config');
const lumi = require('../lib/lumi');

async function lumiCommand(message, args) {
  if (args[0] === 'memory') {
    const action = (args[1] || 'status').toLowerCase();
    if (action === 'on') {
      lumi.setMemoryPersistence(message.author.id, true);
      return message.reply('💾 Memori AI persisten aktif. Mulai sekarang percakapan Lumi dapat diingat setelah restart. Ketik `!lumi memory off` untuk mematikannya.');
    }
    if (action === 'off') {
      lumi.setMemoryPersistence(message.author.id, false);
      return message.reply('🔒 Memori persisten dinonaktifkan dan riwayat tersimpan milikmu dihapus.');
    }
    if (action === 'clear') {
      const cleared = lumi.resetMemory(message.author.id);
      return message.reply(cleared ? '🧹 Riwayat percakapanmu sudah dibersihkan.' : 'Belum ada riwayat yang perlu dibersihkan.');
    }
    return message.reply('💾 Penyimpanan memori: **' + (lumi.isMemoryPersistenceEnabled(message.author.id) ? 'Aktif' : 'Nonaktif') + '**. Gunakan `!lumi memory on|off|clear`.');
  }
  if (args[0] === 'reset') {
    const cleared = lumi.resetMemory(message.author.id);
    return message.reply(
      cleared
        ? '🎤 Encore selesai! Memori percakapan kita sudah dihapus — kita mulai stage baru dari nol!'
        : '🎤 Belum ada memori yang perlu dihapus kok, Lumina.'
    );
  }

  if (args.length === 0) {
    return message.reply(`💬 Lumi on stage nih! 🎤 Beri aku pesan, contoh: \`${config.prefix}lumi apa kabar?\``);
  }

  const userMessage = args.join(' ');
  const reply = await lumi.getLumiAIResponse(message.author.id, userMessage);

  return message.reply({
    embeds: [
      embed({
        title: `🎤 Lumi on Stage — ${message.author.username}`,
        description: truncate(reply, 4000),
        color: COLORS.info,
        footer: 'Lumi • Idol AI Genki • Groq + fallback lokal',
      }),
    ],
  });
}

module.exports = { lumi: lumiCommand };