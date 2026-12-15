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
    name: '🎤 Lumi AI — Idol Stage',
    commands: [
      ['lumi <pesan>', 'Ngobrol bareng Lumi di stage (mengingat konteks)'],
      ['lumi reset', 'Hapus memori percakapan sementara'],
      ['lumi memory on|off|clear', 'Kelola penyimpanan memori AI persisten milikmu'],
      ['quote', 'Kata penyemangat dari panggung Lumi'],
      ['joke', 'Cerita lucu'],
      ['mood', 'Lihat mood Lumi hari ini'],
      ['checkin', 'Check-in harian (+10 affinity)'],
      ['bond', 'Lihat tingkat kedekatan sebagai Lumina'],
      ['setlist', 'Daftar lagu konser Lumi'],
      ['song [judul/mood]', 'Lumi menyanyikan satu lagu (+ encore)'],
      ['encore', 'Minta lagu penutup encore'],
      ['request <judul/mood>', 'Request lagu ke antrean konser'],
      ['requests', 'Lihat antrean request Lumina'],
      ['birthday [DD-MM|@user]', 'Atur/cek ulang tahun + konser spesial'],
      ['album', 'Semua lagu katalog Lumi'],
      ['concert [jumlah]', 'Umumkan konser dari antrean request'],
      ['lumina', 'Peringkat Lumina berdasarkan XP'],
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
      ['leaderboard', 'Peringkat Lumina tebak angka'],
      ['dashboard', 'Dashboard statistik bot (admin)'],
      ['backup create|restore <file>', 'Backup atau pulihkan data bot (admin)'],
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
    title: `🎤 Lumi Bot — Daftar Perintah`,
    description: `🎤 Lumi on stage! ✨ Lightstick-nya mana, Lumina?\nPrefix aktif: \`${prefix}\`\n🔒 = khusus admin server.\nContoh: \`${prefix}lumi halo\`, \`${prefix}weather Jakarta\`, \`${prefix}remind 10m istirahat\``,
    color: COLORS.primary,
    fields,
  });
}

async function help(message) {
  await message.channel.send({ embeds: [buildHelp(config.prefix)] });
}

module.exports = { help, buildHelp, GROUPS };