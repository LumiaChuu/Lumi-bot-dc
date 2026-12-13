require('dotenv').config();
const { Client, IntentsBitField, EmbedBuilder } = require('discord.js');
const { commandMap, badWords, gameSessions } = require('./commands');

const client = new Client({
  intents: [
    IntentsBitField.Flags.Guilds,
    IntentsBitField.Flags.GuildMessages,
    IntentsBitField.Flags.MessageContent,
  ],
});

client.once('clientReady', () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
});

// Moderation: filter bad words
function containsBadWords(content) {
  const lower = content.toLowerCase();
  return badWords.some((word) => lower.includes(word));
}

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  // Auto-moderation
  if (containsBadWords(message.content)) {
    try {
      await message.delete();
      await message.author.send('⚠️ Pesan Anda dihapus karena mengandung kata yang tidak pantas.');
      return;
    } catch (error) {
      console.error('Moderation error:', error);
    }
  }

  const prefix = '!';
  if (!message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/\s+/);
  const cmdName = args.shift().toLowerCase();

  const command = commandMap.get(cmdName);
  if (!command) {
    return message.reply('❓ Perintah tidak dikenal. Ketik `!help` untuk daftar.');
  }

  try {
    await command(message, args);
  } catch (error) {
    console.error(error);
    return message.reply('⚠️ Terjadi kesalahan. Coba lagi nanti.');
  }
});

client.login(process.env.DISCORD_TOKEN);
