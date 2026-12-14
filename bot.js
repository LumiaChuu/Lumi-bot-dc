require('dotenv').config();
const { Client, IntentsBitField } = require('discord.js');

const {
  commandMap,
  config,
  isOnCooldown,
  setCooldown,
  remainingCooldown,
  NO_COOLDOWN,
  canRun,
  denyMessage,
} = require('./commands');
const stats = require('./lib/stats');
const game = require('./lib/game');
const reminders = require('./lib/reminders');
const logger = require('./lib/logger');
const { validate, watchConfig } = require('./lib/config');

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
  if (config.configWatch) {
    watchConfig((changed) => {
      logger.info(`Config dimuat ulang: ${changed.join(', ')} (prefix sekarang "${config.prefix}")`);
    });
    logger.info('Hot-reload .env aktif — perubahan .env langsung diterapkan tanpa restart.');
  }
});

// Tidak ada sensor kata — semua pesan bebas diproses
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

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
  if (!NO_COOLDOWN.has(cmdName) && commandMap.has(cmdName)) {
    setCooldown(message.author.id, cmdName);
  }

  const command = commandMap.get(cmdName);
  if (!command) {
    return message.reply(`❓ Perintah tidak dikenal. Ketik \`${config.prefix}help\` untuk daftar perintah.`);
  }

  if (!canRun(message, cmdName)) {
    return message.reply(denyMessage(cmdName));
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
  if (!config.welcomeChannelId) return;
  try {
    const channel = member.guild.channels.cache.get(config.welcomeChannelId);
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

try {
  validate();
} catch (error) {
  logger.error(error.message);
  process.exit(1);
}

client
  .login(config.token)
  .then(() => {
    reminders.load();
    stats.loadStats();
    game.loadGame();
  })
  .catch((error) => {
    logger.error('Gagal login ke Discord:', error.message);
    process.exit(1);
  });