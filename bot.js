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
const idol = require('./lib/idol');
const logger = require('./lib/logger');
const { validate, watchConfig } = require('./lib/config');
const { parseCommandMessage } = require('./lib/command-parser');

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
  idol.startBirthdayScheduler(client);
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

  const parsed = parseCommandMessage(message.content, client.user?.id, config.prefix || '!');
  if (!parsed) return;
  const { cmdName, args } = parsed;

  const command = commandMap.get(cmdName);
  if (!command) {
    return message.reply(`❓ Perintah tidak dikenal. Ketik \`${config.prefix}help\` untuk daftar perintah.`);
  }

  // Periksa izin sebelum cooldown agar pengguna yang ditolak tidak kehilangan cooldown.
  if (!canRun(message, cmdName)) {
    return message.reply(denyMessage(cmdName));
  }

  if (!NO_COOLDOWN.has(cmdName) && isOnCooldown(message.author.id, cmdName)) {
    const wait = Math.ceil(remainingCooldown(message.author.id, cmdName) / 1000);
    return message.reply(`⏳ Tunggu ${wait} detik lagi sebelum memakai \`${cmdName}\`.`);
  }
  if (!NO_COOLDOWN.has(cmdName)) {
    setCooldown(message.author.id, cmdName);
  }

  try {
    const before = stats.get(message.author.id);
    const beforeLevel = stats.level(before.xp || 0);
    await command(message, args);
    const entry = stats.recordCommand(message.author.id, message.member?.joinedTimestamp || null);
    const afterLevel = stats.level(entry.xp || 0);
    if (afterLevel > beforeLevel) {
      try {
        await message.channel.send(
          `🌟 **Level up!** <@${message.author.id}> naik ke **Level ${afterLevel}**! 🎉 Lumi bangga banget sama kamu, Lumina! ✨`
        );
      } catch {
        // abaikan — pengumuman level-up tidak boleh menggagalkan perintah
      }
    }
  } catch (error) {
    logger.error(`Command "${cmdName}" gagal:`, error);
    try {
      await message.reply('⚠️ Terjadi kesalahan saat menjalankan perintah. Coba lagi nanti.');
    } catch (replyError) {
      logger.warn('Gagal mengirim pesan error ke channel:', replyError.message);
    }
  }
});

// Sambutan debut member baru: role Lumina otomatis + embed
client.on('guildMemberAdd', async (member) => {
  try {
    const role = await idol.assignLuminaRole(member);
    if (!config.welcomeChannelId) return;
    const channel = member.guild.channels.cache.get(config.welcomeChannelId);
    if (channel) {
      await channel.send({ embeds: [idol.buildWelcomeEmbed(member, Boolean(role))] });
    }
  } catch (error) {
    logger.error('Welcome error:', error);
  }
});

client.on('error', (error) => logger.error('Client error:', error));
client.on('shardError', (error) => logger.error('Shard error:', error));
client.on('disconnect', () => logger.warn('Terputus dari gateway, mencoba menyambung ulang...'));

process.on('unhandledRejection', (reason) => logger.error('Unhandled rejection:', reason));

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
    idol.loadRequests();
    require('./lib/lumi').loadMemory();
  })
  .catch((error) => {
    logger.error('Gagal login ke Discord:', error);
    process.exit(1);
  });
