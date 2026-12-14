const { embed, COLORS, formatDuration } = require('../lib/util');
const stats = require('../lib/stats');
const { config } = require('../lib/config');

const QUOTES = [
  'Satu-satunya cara untuk melakukan pekerjaan hebat adalah mencintai apa yang kamu lakukan. – Steve Jobs',
  'Percayalah pada dirimu dan kamu sudah setengah jalan. – Theodore Roosevelt',
  'Hidup adalah apa yang terjadi saat kamu sibuk membuat rencana lain. – John Lennon',
  'Moderasi adalah harga yang kita bayar untuk liberalitas kita. – Bernard Shaw',
  'Hidup itu seperti naik sepeda. Untuk menjaga keseimbangan, kamu harus terus bergerak maju. – Albert Einstein',
  'Kamu tidak perlu hebat untuk memulai, tapi kamu perlu mulai untuk jadi hebat. – Zig Ziglar',
  'Tindakan kecil yang dilakukan dengan lebih baik daripada rencana besar yang tidak pernah dimulai. – Virginia Woolf',
];

const JOKES = [
  'Kenapa ilmuwan tidak percaya pada atom? Karena mereka membentuk segalanya! 🔬',
  'Apa jawaban komputer saat minta istirahat? "Tidak masalah!" 💻',
  'Kenapa pelawak jadi ilmuwan? Karena mereka selalu mencari tahu! 🤓',
  'Apa makanan favorit robot? Sirkuit! 🤖',
  'Kenapa buku pelajaran susah tidur? Karena penuh masalah! 📚',
  'Apa yang dilakukan server ke klien yang stress? "Aku juga merasa sedikit lagging." 🖥️',
  'Kenapa ikan bisa dipecat? Karena ketahuan nyontek di kolam! 🐟',
];

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

async function ping(message) {
  const sent = await message.reply('🏓 Mengukur latensi...');
  const roundtrip = sent.createdTimestamp - message.createdTimestamp;
  const ws = Math.round(message.client.ws.ping);
  const builder = embed({
    title: '🏓 Pong!',
    description: 'Lumi masih hidup dan siap membantu! ✨',
    color: COLORS.success,
    fields: [
      { name: 'Round-trip', value: `${roundtrip} ms`, inline: true },
      { name: 'WebSocket', value: `${ws} ms`, inline: true },
      { name: 'Uptime', value: formatDuration(message.client.uptime || 0), inline: true },
    ],
  });
  await sent.edit({ content: null, embeds: [builder] });
}

async function quote(message) {
  await message.channel.send({
    embeds: [
      embed({
        title: '💡 Kutipan Inspiratif',
        description: pick(QUOTES),
        color: COLORS.warning,
      }),
    ],
  });
}

async function joke(message) {
  await message.reply(pick(JOKES));
}

async function botinfo(message) {
  const client = message.client;
  const guildCount = client.guilds?.cache?.size ?? 0;
  const userCount = client.users?.cache?.size ?? 0;
  const wsPing = Math.round(client.ws.ping);
  const builder = embed({
    title: '🤖 Lumi Bot Info',
    color: COLORS.primary,
    description: 'Informasi tentang Lumi Bot',
    fields: [
      { name: 'Uptime', value: formatDuration(client.uptime || 0), inline: true },
      { name: 'Guilds', value: `${guildCount}`, inline: true },
      { name: 'Users', value: `${userCount}`, inline: true },
      { name: 'WebSocket ping', value: `${wsPing} ms`, inline: true },
      { name: 'Node.js', value: process.version, inline: true },
      { name: 'Prefix', value: `\`${config.prefix}\``, inline: true },
      { name: 'Memori AI', value: `${config.lumiMemorySize} pesan/user`, inline: true },
      { name: 'AI', value: config.groq.apiKey ? 'Groq aktif ✅' : 'Fallback lokal ⚠️', inline: true },
    ],
  });
  await message.channel.send({ embeds: [builder] });
}

async function avatar(message, args) {
  let user = message.mentions?.users?.first();
  if (!user && args[0]) {
    // args[0] bisa berupa user ID atau mention string
    const id = String(args[0]).replace(/<@!?|>/g, '');
    // Fallback: coba ambil dari data pesan jika ada, atau dari message.author
    if (message.mentions?.users?.size > 0) {
      user = message.mentions.users.first();
    } else if (message.mentions?.users?.map(u => u.id).includes(id)) {
      // coba cari di daftar mention jika ada
      const mentionedIds = message.mentions.users.map(u => u.id);
      user = message.client.users.cache.get(id) || message.author;
    } else {
      user = message.author;
    }
  } else if (!user) {
    user = message.author;
  }
  const builder = embed({
    title: `🖼️ Avatar ${user.username}`,
    color: COLORS.primary,
    description: `Avatar dari ${user.username}`,
    footer: `Requested by ${message.author.username}`,
  });
  const avatarUrl =
    typeof user.displayAvatarURL === 'function'
      ? user.displayAvatarURL({ size: 512 })
      : user.avatarURL || user.displayAvatarURL || 'https://cdn.discordapp.com/embed/avatars/0.png';
  if (!avatarUrl) throw new Error('Tidak bisa dapat avatar URL');
  builder.setImage(avatarUrl);
  await message.channel.send({ embeds: [builder] });
}

async function serverinfo(message) {
  const guild = message.guild;
  if (!guild) return message.reply('❗ Perintah ini hanya bisa dipakai di server.');
  const online = guild.members.cache.filter((m) => !m.user.bot).size;
  const bots = guild.members.cache.filter((m) => m.user.bot).size;
  const builder = embed({
    title: `🏠 ${guild.name}`,
    color: COLORS.primary,
    fields: [
      { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true },
      { name: 'Members', value: `${guild.memberCount}`, inline: true },
      { name: 'Channel', value: `${guild.channels.cache.size}`, inline: true },
      { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
      { name: 'Emoji', value: `${guild.emojis.cache.size}`, inline: true },
      { name: 'Online (cache)', value: `${online}`, inline: true },
      { name: 'Bot', value: `${bots}`, inline: true },
      { name: 'Dibuat', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`, inline: true },
      { name: 'Boost level', value: `${guild.premiumTier}`, inline: true },
    ],
  });
  await message.channel.send({ embeds: [builder] });
}

async function userinfo(message, args) {
  const user = message.mentions?.users?.first() || message.author;
  const member = message.guild?.members?.cache?.get(user.id);
  const entry = stats.get(user.id);
  const prog = stats.progress(entry.xp);

  const builder = embed({
    title: `👤 ${user.username}`,
    color: COLORS.info,
    description: `Profil ${user.username}`,
    fields: [
      { name: 'Level', value: `${prog.level}`, inline: true },
      { name: 'XP', value: `${prog.xp}`, inline: true },
      { name: 'Perintah', value: `${entry.commands}`, inline: true },
      {
        name: 'Progress',
        value: `${prog.current}/${prog.needed} XP (${prog.percent}%)`,
        inline: true,
      },
      { name: 'Bergabung', value: member?.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>` : 'Tidak diketahui', inline: true },
      { name: 'Akun dibuat', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F>`, inline: true },
    ],
  });
  const avatarUrl =
    typeof user.displayAvatarURL === 'function'
      ? user.displayAvatarURL({ size: 256 })
      : user.avatarURL || user.displayAvatarURL || 'https://cdn.discordapp.com/embed/avatars/0.png';
  if (!avatarUrl) throw new Error('Tidak bisa dapat avatar URL');
  builder.setThumbnail(avatarUrl);
  await message.channel.send({ embeds: [builder] });
}

module.exports = { ping, quote, joke, botinfo, avatar, serverinfo, userinfo, QUOTES, JOKES };
