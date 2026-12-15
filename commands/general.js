const { embed, COLORS, formatDuration } = require('../lib/util');
const stats = require('../lib/stats');
const { config } = require('../lib/config');
const idol = require('../lib/idol');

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
    description: 'Lumi on stage dan siap tampil buat para Lumina! ✨',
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
        title: '🎤 Kata Hari Ini dari Panggung Lumi',
        description: pick(QUOTES),
        color: COLORS.warning,
      }),
    ],
  });
}

async function joke(message) {
  await message.reply(pick(JOKES));
}

async function mood(message) {
  const daily = require('../lib/companion').getDailyMood();
  await message.channel.send({
    embeds: [embed({
      title: `🌈 Mood Lumi Hari Ini: ${daily.name}`,
      description: `${daily.emoji} ${daily.description}\n\nLumi akan membawa energi ini ke panggung hari ini, Lumina! ✨`,
      color: COLORS.primary,
      footer: 'Mood berganti setiap hari (UTC) • Lumi on stage!',
    })],
  });
}

async function checkin(message) {
  const result = stats.checkIn(message.author.id);
  if (!result.awarded) {
    return message.reply(`💜 Kamu sudah check-in hari ini, Lumina! Total affinity: **${result.affinity}** • Streak: **${result.streak} hari**. Sampai jumpa besok! ✨`);
  }
  const bond = require('../lib/companion').getBondLevel(result.affinity);
  return message.reply(`🎤 Check-in berhasil! Lumi senang kamu mampir hari ini! **+10 Affinity** 💜\nAffinity: **${result.affinity}** • Bond: **${bond.name}** • Streak: **${result.streak} hari**`);
}

async function bond(message) {
  const result = stats.getBond(message.author.id);
  const level = require('../lib/companion').getBondLevel(result.affinity);
  const next = require('../lib/companion').nextBondLevel(result.affinity);
  const progressText = next
    ? `${result.affinity - level.min}/${next.min - level.min} menuju **${next.name}**`
    : 'Level bond tertinggi tercapai! 🌟';
  return message.channel.send({
    embeds: [embed({
      title: `💜 Bond Lumi & ${message.author.username}`,
      description: `**${level.emoji} ${level.name}**\n${level.description}\n\nAffinity: **${result.affinity}**\nProgress: ${progressText}\nCheck-in streak: **${result.streak} hari**`,
      color: COLORS.primary,
      footer: 'Bond bertambah lewat check-in harian • Lumi on stage!',
    })],
  });
}

async function setlist(message, args) {
  const count = Number.parseInt(args[0], 10);
  const { songs, requested } = idol.buildSetlistFromRequests(Number.isFinite(count) ? count : 3);
  const queueMap = new Map(idol.listRequests().map((r) => [r.title, r]));
  const list = songs
    .map((s, i) => {
      const req = queueMap.get(s.title);
      const tag = req ? ` 🎶 *(request dari <@${req.userId}>)*` : '';
      return `${i + 1}. 🎵 **${s.title}** — ${s.genre}${tag}`;
    })
    .join('\n');
  const note =
    requested > 0
      ? `${requested} lagu dari antrean request Lumina didahulukan! 🎶`
      : 'Belum ada request — request lagu favoritmu dengan `!request` ya!';
  await message.channel.send({
    embeds: [
      embed({
        title: '🎤 Setlist Konser Lumi Malam Ini',
        description: `Lumi akan menyanyikan:\n${list}\n\n${note}\nKetik \`${config.prefix}song\` untuk dengar satu lagu!`,
        color: COLORS.primary,
        footer: 'Lumi on stage! ✨',
      }),
    ],
  });
}

function songEmbed(found) {
  const lyrics = found.lyrics.map((line) => `♪ ${line}`).join('\n');
  return embed({
    title: `🎵 ${found.title}`,
    description: `${lyrics}\n\n— dinyanyikan Lumi untuk para Lumina 💜`,
    color: COLORS.warning,
    fields: [
      { name: 'Genre', value: found.genre, inline: true },
      { name: 'Mood', value: found.mood, inline: true },
    ],
    footer: 'Lumi on stage! ✨',
  });
}

/** Efek lightstick: reaksi emoji berurutan pada pesan lagu (gagal = diam). */
async function lightstickReact(sent) {
  if (!sent || typeof sent.react !== 'function') return;
  for (const emoji of ['✨', '🎤', '💜']) {
    try {
      await sent.react(emoji);
    } catch {
      // abaikan — efek lightstick tidak boleh menggagalkan lagu
    }
  }
}

async function song(message, args) {
  const query = args.join(' ').trim();
  let found = null;
  let fromRequest = null;

  if (!query) {
    // Tanpa argumen: nyanyikan request terdepan bila ada, selain itu acak.
    fromRequest = idol.dequeueRequest();
    found = fromRequest
      ? idol.SONGS.find((s) => s.title === fromRequest.title) || idol.pickSong('')
      : idol.pickSong('');
  } else {
    found = idol.pickSong(query);
  }

  if (!found) {
    return message.reply(
      `🎤 Lagu "${query}" belum ada di setlist Lumi nih. Coba \`setlist\` atau cari berdasarkan mood, misalnya \`song semangat\`.`
    );
  }

  const requestNote = fromRequest
    ? `\n🎶 Lagu request dari <@${fromRequest.userId}> — sudah dinyanyikan!`
    : '';
  const sent = await message.channel.send({
    embeds: [
      songEmbed(found),
      embed({
        title: '🎉 Encore!',
        description:
          'Penonton berteriak "ENCORE! ENCORE!" 🎤\n' +
          `Lumi membawakan lagu penutup spesial buat kamu, ${message.author.username}!\n\n` +
          `Ketik \`${config.prefix}request <judul/mood>\` untuk request lagu berikutnya, atau \`${config.prefix}setlist\` untuk lihat daftar lagu.${requestNote}`,
        color: COLORS.primary,
        footer: 'Lumi on stage! ✨',
      }),
    ],
  });
  await lightstickReact(sent);
}

async function encore(message) {
  const found = idol.pickEncore();
  await message.channel.send({
    embeds: [
      embed({
        title: '🎉 Encore Diminta!',
        description:
          `Para Lumina meneriakkan "ENCORE!" — Lumi kembali ke panggung membawakan \`"${found.title}"\`! 🎤✨\n` +
          `Ketik \`${config.prefix}request <judul/mood>\` kalau mau request lagu lain.`,
        color: COLORS.primary,
      }),
      songEmbed(found),
    ],
  });
}

async function request(message, args) {
  const query = args.join(' ').trim();
  if (!query) {
    return message.reply(
      `🎤 Request lagu apa, Lumina? Contoh: \`${config.prefix}request semangat\` atau \`${config.prefix}request lightstick\`.`
    );
  }
  const result = idol.addRequest({
    userId: message.author.id,
    username: message.author.username,
    query,
  });
  if (!result.ok) {
    if (result.reason === 'duplicate') {
      return message.reply(
        `🎤 Lagu **"${result.song.title}"** sudah ada di antrean request nih — sabar ya, Lumi pasti menyanyikannya! 🎶`
      );
    }
    return message.reply(
      `🎤 Lagu "${query}" belum ada di katalog Lumi. Coba judul/mood lain, misalnya \`request semangat\`.`
    );
  }
  const queue = idol.listRequests();
  const position = queue.findIndex((r) => r.id === result.request.id) + 1;
  const newBadge = stats.awardBadge(message.author.id, 'requester');
  const badgeNote = newBadge ? ` 🎁 Kamu juga dapat badge baru: ${stats.REQUESTER_BADGE}!` : '';
  return message.reply(
    `🎶 Request diterima! **"${result.song.title}"** masuk antrean ke-${position} dari ${message.author.username}. Lumi akan menyanyikannya di konser berikutnya! 🎤${badgeNote}`
  );
}

async function requests(message) {
  const queue = idol.listRequests();
  if (queue.length === 0) {
    return message.reply(
      `🎤 Antrean request masih kosong. Jadi yang pertama request lagu dengan \`${config.prefix}request <judul/mood>\`!`
    );
  }
  const lines = queue
    .map((r, i) => `${i + 1}. 🎵 **${r.title}** — dari <@${r.userId}>`)
    .join('\n');
  return message.channel.send({
    embeds: [
      embed({
        title: '🎤 Antrean Request Lumina',
        description: lines,
        color: COLORS.primary,
        footer: 'Lumi on stage! ✨',
      }),
    ],
  });
}

async function birthday(message, args) {
  const sub = (args[0] || '').toLowerCase();
  const target =
    message.mentions?.users?.first() ||
    (args[0] && /^\d{17,20}$/.test(args[0]) ? { id: args[0], username: args[0] } : null);

  // !birthday <DD-MM> — atur ulang tahun sendiri
  if (!target && args.length > 0) {
    const parsed = idol.parseBirthday(args.join(' '));
    if (!parsed) {
      return message.reply(
        `🎂 Formatnya \`DD-MM\`, misalnya \`${config.prefix}birthday 17-08\`.`
      );
    }
    stats.setBirthday(message.author.id, parsed.month, parsed.day);
    const days = idol.daysUntilBirthday(parsed.month, parsed.day);
    const countdown =
      days === 0
        ? 'Hari ini! 🎉'
        : days === 1
          ? 'Besok! 🎈'
          : `${days} hari lagi.`;
    return message.reply(
      `🎂 Siap! Ulang tahun ${message.author.username} dicatat: **${parsed.day}-${String(parsed.month).padStart(2, '0')}**. Konser spesial Lumi menunggumu ${countdown}`
    );
  }

  // !birthday [@user] — konser ulang tahun
  const user = target || message.author;
  const bday = stats.getBirthday(user.id);
  if (!bday) {
    return message.reply(
      target
        ? `🎂 ${user.username} belum mengatur ulang tahunnya. Suruh dia ketik \`${config.prefix}birthday <DD-MM>\` dulu ya!`
        : `🎂 Kamu belum mengatur ulang tahun. Ketik \`${config.prefix}birthday <DD-MM>\`, misalnya \`${config.prefix}birthday 17-08\`.`
    );
  }

  const today = new Date();
  const isToday = idol.isBirthdayOn(bday.month, bday.day, today);
  const days = idol.daysUntilBirthday(bday.month, bday.day, today);
  const dateStr = `${bday.day}-${String(bday.month).padStart(2, '0')}`;

  if (isToday) {
    const bonus = stats.awardBirthdayBonus(user.id, today.getFullYear());
    const bonusNote = bonus.awarded
      ? `🎁 Kamu dapat **+${stats.BIRTHDAY_BONUS_XP} XP** dan badge ${stats.BIRTHDAY_BADGE}!`
      : `🎁 Bonus ulang tahunmu tahun ini sudah pernah diterima — badge ${stats.BIRTHDAY_BADGE} tetap milikmu!`;
    const sent = await message.channel.send({
      embeds: [
        embed({
          title: `🎂 Selamat Ulang Tahun, ${user.username}!`,
          description:
            `Hari ini hari spesial <@${user.id}>! 🎉 Lumi membawakan konser ulang tahun khusus buat kamu!\n\n` +
            idol.BIRTHDAY_SONG.lyrics.map((line) => `♪ ${line}`).join('\n') +
            `\n\n${bonusNote}`,
          color: COLORS.warning,
          footer: 'Happy birthday, Lumina! 🎂✨',
        }),
      ],
    });
    await lightstickReact(sent);
    return;
  }

  const countdown =
    days === 1 ? 'Besok! 🎈' : days === 0 ? 'Hari ini! 🎉' : `${days} hari lagi.`;
  return message.reply(
    `🎂 Ulang tahun ${user.username}: **${dateStr}** — ${countdown} Siapkan lightstick-mu, Lumi akan konser spesial! 🎤`
  );
}

async function album(message) {
  const lines = idol.SONGS.map(
    (s, i) => `${i + 1}. 🎵 **${s.title}** — ${s.genre} • mood: ${s.mood}`
  );
  await message.channel.send({
    embeds: [
      embed({
        title: '📀 Album Lumi — Semua Lagu',
        description:
          `${lines.join('\n')}\n\n` +
          `Plus lagu spesial 🎂 **${idol.BIRTHDAY_SONG.title}** (genre: ${idol.BIRTHDAY_SONG.genre})!\n` +
          `Ketik \`${config.prefix}song <judul/mood>\` untuk dengar, atau \`${config.prefix}request <judul/mood>\` untuk pesan lagu.`,
        color: COLORS.primary,
        footer: 'Lumi on stage! ✨',
      }),
    ],
  });
}

async function concert(message, args) {
  const count = Number.parseInt(args[0], 10);
  const result = await idol.announceConcert(message.client, Number.isFinite(count) ? count : 3);
  if (!result.ok) {
    return message.reply(
      result.reason === 'nochannel'
        ? '🎤 Lumi belum menemukan channel pengumuman konser. Atur `CONCERT_CHANNEL_ID` atau `WELCOME_CHANNEL_ID` di `.env` ya!'
        : '🎤 Maaf, konser gagal diumumkan. Coba lagi nanti ya!'
    );
  }
  const where =
    result.channelId && message.channel?.id && result.channelId !== message.channel.id
      ? ` Pengumuman konser dikirim ke <#${result.channelId}>.`
      : '';
  return message.reply(
    `🎤 Konser malam ini diumumkan! 🎶 ${result.songs.length} lagu dibawakan (${result.requested} dari request Lumina).${where}`
  );
}

async function lumina(message) {
  const rows = stats.getTopByXp(10);
  if (rows.length === 0) {
    return message.reply(
      '🏆 Belum ada Lumina yang tercatat. Pakai perintah apa pun untuk mulai mengumpulkan XP!'
    );
  }
  const lines = rows.map((row, index) => {
    const medal = ['🥇', '🥈', '🥉'][index] || `\`${index + 1}.\``;
    const badges = stats.get(row.userId)?.badges || {};
    const badgeText = [
      badges.birthday ? stats.BIRTHDAY_BADGE : null,
      badges.gamer ? stats.GAMER_BADGE : null,
      badges.requester ? stats.REQUESTER_BADGE : null,
    ]
      .filter(Boolean)
      .join(' ');
    return `${medal} <@${row.userId}> — Lv.${row.level} • **${row.xp} XP** (${row.commands} perintah)${badgeText ? ` ${badgeText}` : ''}`;
  });
  return message.channel.send({
    embeds: [
      embed({
        title: '🏆 Peringkat Lumina — Fans Teratas',
        description: lines.join('\n'),
        color: COLORS.warning,
        footer: 'Setiap perintah = +5 XP • Fighting terus, Lumina! 💪',
      }),
    ],
  });
}

async function botinfo(message) {
  const client = message.client;
  const guildCount = client.guilds?.cache?.size ?? 0;
  const userCount = client.users?.cache?.size ?? 0;
  const wsPing = Math.round(client.ws.ping);
  const builder = embed({
    title: '🎤 Lumi Bot Info',
    color: COLORS.primary,
    description: 'Idol AI Genki kesayangan para Lumina ✨',
    fields: [
      { name: 'Uptime', value: formatDuration(client.uptime || 0), inline: true },
      { name: 'Guilds', value: `${guildCount}`, inline: true },
      { name: 'Users', value: `${userCount}`, inline: true },
      { name: 'WebSocket ping', value: `${wsPing} ms`, inline: true },
      { name: 'Node.js', value: process.version, inline: true },
      { name: 'Prefix', value: `\`${config.prefix}\``, inline: true },
      { name: 'Memori AI', value: `${config.lumiMemorySize} pesan/user`, inline: true },
      { name: 'AI', value: config.groq.apiKey ? 'Groq aktif ✅' : 'Fallback lokal ⚠️', inline: true },
      { name: 'Persona', value: '🎤 Genki Idol — Lumi on stage!', inline: true },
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
      { name: '💜 Affinity', value: `${stats.getBond(user.id).affinity} • ${require('../lib/companion').getBondLevel(stats.getBond(user.id).affinity).name}`, inline: true },
      {
        name: 'Progress',
        value: `${prog.current}/${prog.needed} XP (${prog.percent}%)`,
        inline: true,
      },
      { name: 'Bergabung', value: member?.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>` : 'Tidak diketahui', inline: true },
      { name: 'Akun dibuat', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F>`, inline: true },
      {
        name: '🎂 Ulang Tahun',
        value: entry.birthday
          ? `${entry.birthday.day}-${String(entry.birthday.month).padStart(2, '0')}`
          : 'Belum diatur',
        inline: true,
      },
      {
        name: '🏅 Badge',
        value:
          [
            entry.badges?.birthday ? stats.BIRTHDAY_BADGE : null,
            entry.badges?.gamer ? stats.GAMER_BADGE : null,
            entry.badges?.requester ? stats.REQUESTER_BADGE : null,
          ]
            .filter(Boolean)
            .join('\n') || 'Belum ada',
        inline: true,
      },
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

module.exports = { ping, quote, joke, mood, checkin, bond, setlist, song, encore, request, requests, birthday, album, concert, lumina, botinfo, avatar, serverinfo, userinfo, QUOTES, JOKES };
