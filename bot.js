require('dotenv').config();
const { Client, IntentsBitField, EmbedBuilder } = require('discord.js');
const { commandMap, badWords, gameSessions } = require('./commands');

// Cooldown handling
const cooldowns = new Map();
const COOLDOWN_SECONDS = 5;
function isOnCooldown(cmdName) {
  const now = Date.now();
  const last = cooldowns.get(cmdName);
  return last ? (now - last) < COOLDOWN_SECONDS * 1000 : false;
}
function setCooldown(cmdName) {
  cooldowns.set(cmdName, Date.now());
}

const client = new Client({
  intents: [
    IntentsBitField.Flags.Guilds,
    IntentsBitField.Flags.GuildMessages,
    IntentsBitField.Flags.MessageContent,
    IntentsBitField.Flags.GuildMembers,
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

  // Cooldown check
  if (cooldowns.has(cmdName) && isOnCooldown(cmdName)) {
    return message.reply('⏳ Silakan tunggu beberapa detik sebelum menggunakan perintah ini.');
  }
  setCooldown(cmdName);

  try {
    await command(message, args);
  } catch (error) {
    console.error(error);
    return message.reply('⚠️ Terjadi kesalahan. Coba lagi nanti.');
  }
});

// Welcome message for new members
client.on('guildMemberAdd', async (member) => {
  try {
    const channel = member.guild.channels.cache.find(
      (ch) => ch.name === 'welcome' || ch.name === 'general' || ch.name === 'umum'
    );
    if (channel) {
      channel.send(`👋 Selamat datang ${member} di ${member.guild.name}!`);
    }
  } catch (error) {
    console.error('Welcome error:', error);
  }
});

client.login(process.env.DISCORD_TOKEN);
