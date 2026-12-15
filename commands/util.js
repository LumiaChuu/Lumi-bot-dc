const { embed, COLORS, formatDuration } = require('../lib/util');
const { config } = require('../lib/config');
const weather = require('../lib/weather');
const translate = require('../lib/translate');
const reminders = require('../lib/reminders');

async function weatherCommand(message, args) {
  const city = args.join(' ');
  if (!city) return message.reply('❗ Penggunaan: `!weather <kota>`');

  const result = await weather.getWeather(city);
  if (!result.ok) return message.reply(`❌ ${result.error}`);

  const data = result.data;
  const forecastValue = data.forecast.length
    ? data.forecast.map((f) => `${f.date} → ${f.max}°C / ${f.min}°C`).join('\n')
    : 'Tidak tersedia';

  const builder = embed({
    title: `🎤 Laporan Panggung — Cuaca ${data.place}`,
    description:
      `Selamat pagi, Lumina! ☀️ Hari ini di ${data.place}:\n` +
      `${data.emoji} **${data.description}**\n` +
      `🌡️ Suhu: ${data.temperature}°C (terasa ${data.feelsLike}°C)\n` +
      `💧 Kelembapan: ${data.humidity}%\n` +
      `💨 Angin: ${data.wind} m/s`,
    color: COLORS.success,
    fields: [{ name: 'Prediksi 3 hari', value: forecastValue, inline: false }],
    footer: `Sumber: Open-Meteo${data.region ? ` • ${data.region}` : ''}`,
  });
  await message.channel.send({ embeds: [builder] });
}

async function translateCommand(message, args) {
  if (args.length < 2) return message.reply('❗ Penggunaan: `!translate <teks> <bahasa>`');

  const text = args.slice(0, -1).join(' ');
  const target = args[args.length - 1];

  const result = await translate.translateText(text, target);
  if (!result.ok) return message.reply(`❌ ${result.error}`);

  const { original, translated, targetName } = result.data;
  await message.channel.send({
    embeds: [
      embed({
        title: '🔤 Terjemahan',
        description: `**Asli:** ${original}\n**Terjemahan (${targetName}):** ${translated}`,
        color: COLORS.primary,
        footer: 'Sumber: MyMemory',
      }),
    ],
  });
}

async function calcCommand(message, args) {
  if (!args.length) return message.reply('❗ Penggunaan: `!calc <ekspresi>`');
  const expr = args.join(' ');
  try {
    const sanitized = expr.replace(/[^\d+\-*/().\s]/g, '');
    if (!/^[\d\s+\-*/().]+$/.test(sanitized)) {
      return message.reply('❌ Ekspresi tidak valid.');
    }
    const result = Function('"use strict";return (' + sanitized + ')')();
    return message.reply(`🧮 ${expr} = ${result}`);
  } catch (e) {
    return message.reply('❌ Ekspresi tidak valid.');
  }
}

async function remindCommand(message, args) {
  const durationStr = args[0];
  const text = args.slice(1).join(' ');

  if (!durationStr || !text) {
    return message.reply('❗ Penggunaan: `!remind <durasi> <teks>` — contoh: `!remind 10m istirahat`, `!remind 2h meeting`');
  }

  const ms = reminders.parseDuration(durationStr);
  if (ms === null) {
    return message.reply('❌ Durasi tidak valid. Pakai format `10m`, `2h`, `1d30m`, atau angka menit.');
  }

  const MAX = 30 * 24 * 60 * 60 * 1000; // 30 hari
  const MIN = config.reminderMinMs;
  if (ms < MIN) return message.reply(`❌ Durasi minimal ${Math.ceil(MIN / 1000)} detik.`);
  if (ms > MAX) return message.reply('❌ Durasi maksimal 30 hari.');

  const reminder = reminders.add({
    userId: message.author.id,
    channelId: message.channel.id,
    guildId: message.guild?.id || null,
    text,
    dueAt: Date.now() + ms,
  });

  await message.reply(
    `⏰ Jadwal latihan Lumi dicatat! 🎤 Aku akan mengingatkan kamu dalam **${formatDuration(ms)}** lewat DM.\n` +
      `ID pengingat: \`#${reminder.id}\` — batalkan dengan \`!reminder cancel ${reminder.id}\``
  );
}

async function reminderListCommand(message) {
  const list = reminders.listByUser(message.author.id);
  if (list.length === 0) return message.reply('📭 Kamu belum punya pengingat aktif.');

  const lines = list.map(
    (r) => `\`#${r.id}\` — <t:${Math.floor(r.dueAt / 1000)}:R> — ${r.text}`
  );
  await message.channel.send({
    embeds: [
      embed({
        title: '⏰ Jadwal Latihan Lumi',
        description: lines.join('\n'),
        color: COLORS.info,
        footer: `${list.length} pengingat`,
      }),
    ],
  });
  return message.reply(`📋 Menampilkan ${list.length} pengingat aktif.`);
}

async function reminderCancelCommand(message, args) {
  const id = Number(args[0]);
  if (!Number.isInteger(id)) return message.reply('❗ Penggunaan: `!reminder cancel <id>`');

  const removed = reminders.remove(id, message.author.id);
  if (!removed) return message.reply(`❓ Pengingat \`#${id}\` tidak ditemukan.`);
  return message.reply(`🛑 Pengingat \`#${id}\` dibatalkan.`);
}

async function pollCommand(message, args) {
  const question = args.join(' ');
  if (!question) return message.reply('❗ Penggunaan: `!poll <pertanyaan>`');

  const sent = await message.channel.send({
    embeds: [
      embed({
        title: '🎤 Voting Lumina',
        description: question,
        color: COLORS.primary,
        footer: `Dibuat oleh ${message.author.username} • Pilih oshi-mu!`,
      }),
    ],
  });
  await sent.react('👍').catch(() => {});
  await sent.react('👎').catch(() => {});
  await sent.react('🤔').catch(() => {});
}

async function inviteCommand(message) {
  const clientId = config.clientId || message.client.application?.id;
  if (!clientId) return message.reply('❗ CLIENT_ID belum diset di `.env`.');
  const link = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&permissions=8&scope=bot`;
  await message.reply(`🎤 Undang Lumi ke stage server kamu, Lumina! ✨\n${link}`);
}

module.exports = {
  weather: weatherCommand,
  translate: translateCommand,
  calc: calcCommand,
  poll: pollCommand,
  invite: inviteCommand,
  remind: remindCommand,
  reminderList: reminderListCommand,
  reminderCancel: reminderCancelCommand,
};