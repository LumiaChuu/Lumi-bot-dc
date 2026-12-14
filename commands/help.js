const { embed, COLORS } = require('../lib/util');
const { config } = require('../lib/config');
const { isAdminOnly } = require('../lib/permissions');

const GROUPS = [
  {
    name: '🤖 Umum',
    commands: [
      ['help', 'Tampilkan daftar perintah'],
      ['ping', 'Cek latensi bot'],
      ['botinfo', 'Info bot'],
      ['serverinfo', 'Info server'],
      ['userinfo', 'Info user (level & XP)'],
      ['avatar', 'Tampilkan avatar user'],
      ['invite', 'Link invite bot'],
    ],
  },
  {
    name: '✨ AI',
    commands: [
      ['lumi <pesan>', 'Chat dengan Lumi AI (mengingat konteks)'],
      ['lumi reset', 'Hapus memori percakapan Lumi'],
      ['quote', 'Kutipan inspiratif acak'],
      ['joke', 'Cerita lucu'],
    ],
  },
  {
    name: '🛠️ Utilitas',
    commands: [
      ['weather <kota>', 'Cek cuaca terkini'],
      ['translate <teks> <bahasa>', 'Terjemahkan teks'],
      ['calc <ekspresi>', 'Kalkulator sederhana'],
      ['poll <pertanyaan>', 'Buat poll'],
      ['remind <durasi> <teks>', 'Pengingat via DM'],
      ['reminder list', 'Lihat daftar pengingat'],
      ['reminder cancel <id>', 'Batalkan pengingat'],
    ],
  },
  {
    name: '🎮 Game',
    commands: [
      ['game start', 'Mulai game tebak angka'],
      ['game <angka>', 'Tebak angka'],
      ['game stop', 'Hentikan game'],
      ['games', 'Cek status game'],
      ['leaderboard', 'Peringkat tebak angka'],
    ],
  },
];

function buildHelp(prefix) {
  const fields = GROUPS.map((group) => ({
    name: group.name,
    value: group.commands
      .map(([cmd, desc]) => {
        const base = cmd.split(' ')[0];
        const lock = isAdminOnly(base) ? ' 🔒' : '';
        return `\`${prefix}${cmd}\` — ${desc}${lock}`;
      })
      .join('\n'),
    inline: false,
  }));

  return embed({
    title: `🤖 Lumi Bot — Daftar Perintah`,
    description: `Prefix aktif: \`${prefix}\`\n🔒 = khusus admin server.\nContoh: \`${prefix}lumi halo\`, \`${prefix}weather Jakarta\`, \`${prefix}remind 10m istirahat\``,
    color: COLORS.primary,
    fields,
  });
}

async function help(message) {
  await message.channel.send({ embeds: [buildHelp(config.prefix)] });
}

module.exports = { help, buildHelp, GROUPS };