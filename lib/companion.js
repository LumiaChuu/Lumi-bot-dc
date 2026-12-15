const MOODS = [
  { key: 'genki', name: 'Genki Mode', emoji: '☀️', description: 'Penuh energi, semangat, dan siap menyebarkan keceriaan!' },
  { key: 'dreamy', name: 'Dreamy', emoji: '🌙', description: 'Lembut dan sedikit melamun. Hari yang pas untuk menikmati musik.' },
  { key: 'playful', name: 'Playful', emoji: '🎈', description: 'Jahil kecil, suka bercanda, dan ingin bermain bersama Lumina.' },
  { key: 'focused', name: 'Stage Focus', emoji: '🎤', description: 'Sedang fokus latihan agar penampilan berikutnya makin bersinar.' },
  { key: 'cozy', name: 'Cozy', emoji: '🧸', description: 'Santai dan hangat. Yuk istirahat sejenak sambil ngobrol.' },
  { key: 'sparkly', name: 'Sparkly', emoji: '✨', description: 'Kreatif dan penuh ide baru untuk dibagikan di panggung!' },
];

const BOND_LEVELS = [
  { min: 0, name: 'New Lumina', emoji: '🌱', description: 'Baru bergabung dengan fanclub Lumi.' },
  { min: 50, name: 'Regular Lumina', emoji: '💜', description: 'Sering hadir dan ikut meramaikan panggung.' },
  { min: 150, name: 'Devoted Lumina', emoji: '🌟', description: 'Dukunganmu membuat panggung Lumi semakin bersinar.' },
  { min: 300, name: 'Super Lumina', emoji: '🎀', description: 'Salah satu pendukung paling aktif di fanclub.' },
  { min: 600, name: 'Shining Star', emoji: '👑', description: 'Bintang fanclub yang selalu membawa energi positif.' },
];

function getDailyMood(date = new Date()) {
  const key = date.toISOString().slice(0, 10);
  const index = [...key].reduce((sum, char) => sum + char.charCodeAt(0), 0) % MOODS.length;
  return { ...MOODS[index], date: key };
}

function getBondLevel(affinity = 0) {
  const points = Math.max(0, Number(affinity) || 0);
  return [...BOND_LEVELS].reverse().find((level) => points >= level.min) || BOND_LEVELS[0];
}

function nextBondLevel(affinity = 0) {
  return BOND_LEVELS.find((level) => level.min > Math.max(0, Number(affinity) || 0)) || null;
}

module.exports = { MOODS, BOND_LEVELS, getDailyMood, getBondLevel, nextBondLevel };
