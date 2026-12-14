require('dotenv').config();
const { Client, IntentsBitField } = require('discord.js');

const {
  commandMap,
  config,
  containsBadWords,
  isOnCooldown,
  setCooldown,
  remainingCooldown,
  NO_COOLDOWN,
} = require('./commands');
const stats = require('./lib/stats');
const reminders = require('./lib/reminders');
const logger = require('./lib/logger');

const client = new Client({
  intents: [
    IntentsBitField.Flags.Guilds,
    IntentsBitField.Flags.GuildMessages,
    IntentsBitField.Flags.MessageContent,
    IntentsBitField.Flags.GuildMembers,
  ],
});

client.once('clientReady', () => {
  logger.info(`✅ Logged in as ${client.user.tag}`);
  logger.info(`Prefix aktif: "${config.prefix}" • cooldown ${config.cooldownSeconds}s • AI: ${config.groq.apiKey ? 'Groq' : 'fallback lokal'}`);
  reminders.start(client);
});

// Auto-moderasi: hapus pesan dengan kata tidak pantos
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  if (containsBadWords(message.content)) {
    try {
      await message.delete();
      await message.author.send('⚠️ Pesan kamu dihapus karena mengandung kata yang tidak pantos.');
    } catch (error) {
      logger.error('Moderation error:', error.message);
    }
    return;
  }

  const prefix = config.prefix || '!';
  const mentionPrefix = `<@${client.user?.id}>`;
  let body = message.content;

  if (body.startsWith(mentionPrefix)) {
    body = body.slice(mentionPrefix.length).trim();
  } else if (body.startsWith(prefix)) {
    body = body.slice(prefix.length).trim();
  } else {
    return;
  }

  const args = body.split(/\s+/).filter(Boolean);
  const cmdName = args.shift().toLowerCase();
  if (!cmdName) return;

  if (!NO_COOLDOWN.has(cmdName) && isOnCooldown(message.author.id, cmdName)) {
    const wait = Math.ceil(remainingCooldown(message.author.id, cmdName) / 1000);
    return message.reply(`⏳ Tunggu ${wait} detik lagi sebelum memakai \`${cmdName}\`.`);
  }
  setCooldown(message.author.id, cmdName);

  const command = commandMap.get(cmdName);
  if (!command) {
    return message.reply(`❓ Perintah tidak dikenal. Ketik \`${config.prefix}help\` untuk daftar perintah.`);
  }

  try {
    await command(message, args);
    stats.recordCommand(message.author.id, message.member?.joinedTimestamp || null);
  } catch (error) {
    logger.error(`Command "${cmdName}" gagal:`, error.message);
    return message.reply('⚠️ Terjadi kesalahan saat menjalankan perintah. Coba lagi nanti.');
  }
});

// Pesan sambutan untuk member baru
client.on('guildMemberAdd', async (member) => {
  try {
    const channel =
      member.guild.channels.cache.get(config.welcomeChannelId) ||
      member.guild.channels.cache.find(
        (ch) => ch.name === 'welcome' || ch.name === 'general' || ch.name === 'umum'
      );
    if (channel) {
      await channel.send(`👋 Selamat datang ${member} di **${member.guild.name}**! Jangan lupa baca aturan ya.`);
    }
  } catch (error) {
    logger.error('Welcome error:', error.message);
  }
});

client.on('error', (error) => logger.error('Client error:', error.message));
client.on('shardError', (error) => logger.error('Shard error:', error.message));
client.on('disconnect', () => logger.warn('Terputus dari gateway, mencoba menyambung ulang...'));

process.on('unhandledRejection', (reason) => logger.error('Unhandled rejection:', String(reason)));

client
  .login(config.token)
  .then(() => reminders.load())
  .catch((error) => {
    logger.error('Gagal login ke Discord:', error.message);
    process.exit(1);
  });