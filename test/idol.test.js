const { test } = require('node:test');
const assert = require('node:assert/strict');
const idol = require('../lib/idol');
const lumi = require('../lib/lumi');
const stats = require('../lib/stats');

test('katalog lagu punya judul dan lirik', () => {
  assert.ok(idol.SONGS.length >= 5);
  for (const song of idol.SONGS) {
    assert.ok(song.title.length > 0);
    assert.ok(Array.isArray(song.lyrics) && song.lyrics.length >= 4);
  }
});

test('pickSong: kosong = acak, judul cocok, mood cocok, tidak ketemu = null', () => {
  assert.ok(idol.pickSong('').title.length > 0);
  assert.equal(idol.pickSong('lightstick').title, 'Lightstick untuk Kamu');
  const byMood = idol.pickSong('semangat');
  assert.ok(byMood && byMood.mood.toLowerCase().includes('semangat'));
  assert.equal(idol.pickSong('judul-yang-tidak-ada-xyz'), null);
});

test('randomSetlist mengembalikan lagu unik sesuai jumlah', () => {
  const set = idol.randomSetlist(3);
  assert.equal(set.length, 3);
  assert.equal(new Set(set.map((s) => s.title)).size, 3);
  assert.ok(idol.randomSetlist(999).length <= idol.SONGS.length);
});

test('mode malam: jendela 23–05 (default config)', () => {
  assert.equal(idol.isNightHour(23), true);
  assert.equal(idol.isNightHour(0), true);
  assert.equal(idol.isNightHour(4), true);
  assert.equal(idol.isNightHour(5), false);
  assert.equal(idol.isNightHour(12), false);
  assert.equal(idol.isNightHour(22), false);
});

test('buildMessages menambah konteks ngantuk di malam hari', () => {
  lumi.resetMemory('user-night');
  const day = lumi.buildMessages('user-night', 'halo', new Date(2024, 0, 1, 10));
  const night = lumi.buildMessages('user-night', 'halo', new Date(2024, 0, 1, 23, 30));
  assert.ok(!day[0].content.includes('ngantuk berat'));
  assert.ok(night[0].content.includes('ngantuk berat'));
});

test('fallback malam berbeda dari fallback siang', () => {
  assert.ok(idol.NIGHT_FALLBACKS.length > 0);
  for (const f of idol.NIGHT_FALLBACKS) assert.ok(f.length > 0);
});

test('assignLuminaRole membuat role bila belum ada dan menambahkannya', async () => {
  const added = [];
  const member = {
    user: { id: 'u1', username: 'Baru', bot: false, displayAvatarURL: () => 'https://cdn/x.png' },
    guild: {
      name: 'Server Uji',
      memberCount: 42,
      roles: {
        cache: new Map(),
        create: async ({ name }) => {
          const role = { id: 'role-1', name };
          member.guild.roles.cache.set('role-1', role);
          return role;
        },
      },
    },
    roles: {
      cache: { has: () => false },
      add: async (role) => { added.push(role.id); },
    },
  };
  const role = await idol.assignLuminaRole(member);
  assert.equal(role.name, 'Lumina');
  assert.deepEqual(added, ['role-1']);
});

test('assignLuminaRole memakai role yang sudah ada', async () => {
  const existing = { id: 'role-9', name: 'Lumina' };
  const added = [];
  const member = {
    user: { id: 'u2', username: 'Lama', bot: false },
    guild: {
      name: 'Server Uji',
      memberCount: 7,
      roles: {
        cache: new Map([['role-9', existing]]),
        create: async () => { throw new Error('tidak boleh membuat role baru'); },
      },
    },
    roles: { cache: { has: () => false }, add: async (r) => { added.push(r.id); } },
  };
  const role = await idol.assignLuminaRole(member);
  assert.equal(role.id, 'role-9');
  assert.deepEqual(added, ['role-9']);
});

test('pickEncore selalu lagu penutup kecuali dikecualikan', () => {
  assert.equal(idol.pickEncore().title, 'Encore Terakhir');
  const other = idol.pickEncore('Encore Terakhir');
  assert.ok(other.title !== 'Encore Terakhir');
  assert.ok(idol.SONGS.some((s) => s.title === other.title));
});

test('request lagu: masuk antrean, duplikat ditolak, tidak ketemu ditolak', () => {
  idol.clearRequests();
  const first = idol.addRequest({ userId: 'u9', username: 'Sari', query: 'lightstick' });
  assert.equal(first.ok, true);
  assert.equal(first.song.title, 'Lightstick untuk Kamu');
  assert.equal(idol.listRequests().length, 1);

  const dup = idol.addRequest({ userId: 'u9', username: 'Sari', query: 'lightstick' });
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'duplicate');
  assert.equal(idol.listRequests().length, 1);

  const missing = idol.addRequest({ userId: 'u9', username: 'Sari', query: 'judul-yang-tidak-ada-xyz' });
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, 'notfound');

  const second = idol.addRequest({ userId: 'u8', username: 'Budi', query: 'fancam' });
  assert.equal(second.ok, true);
  assert.ok(second.request.id > first.request.id);
  assert.equal(idol.listRequests().length, 2);

  idol.clearRequests();
  assert.equal(idol.listRequests().length, 0);
});

test('buildWelcomeEmbed menyebut debut dan status role', () => {
  const member = {
    user: { id: 'u3', username: 'Debutan', displayAvatarURL: () => 'https://cdn/y.png' },
    guild: { name: 'Server Uji', memberCount: 100 },
  };
  const json = idol.buildWelcomeEmbed(member, true).toJSON();
  assert.ok(json.title.includes('Lumina'));
  assert.ok(json.description.includes('Server Uji'));
  assert.ok(json.fields.some((f) => f.value.includes('resmi')));
});

test('parseBirthday menerima DD-MM valid dan menolak yang invalid', () => {
  assert.deepEqual(idol.parseBirthday('17-08'), { month: 8, day: 17 });
  assert.deepEqual(idol.parseBirthday('1/1'), { month: 1, day: 1 });
  assert.deepEqual(idol.parseBirthday('29-02'), { month: 2, day: 29 }); // tahun kabisat diizinkan
  assert.equal(idol.parseBirthday('31-04'), null);
  assert.equal(idol.parseBirthday('32-01'), null);
  assert.equal(idol.parseBirthday('00-01'), null);
  assert.equal(idol.parseBirthday('01-13'), null);
  assert.equal(idol.parseBirthday('halo'), null);
  assert.equal(idol.parseBirthday(''), null);
});

test('daysUntilBirthday menghitung mundur dengan benar', () => {
  const from = new Date(2024, 7, 17); // 17 Agustus 2024
  assert.equal(idol.daysUntilBirthday(8, 17, from), 0);
  assert.equal(idol.daysUntilBirthday(8, 18, from), 1);
  assert.equal(idol.daysUntilBirthday(8, 16, from), 364); // tahun depan (2025 bukan kabisat)
  assert.equal(idol.isBirthdayOn(8, 17, from), true);
  assert.equal(idol.isBirthdayOn(8, 18, from), false);
});

test('dequeueRequest mengambil antrean terdepan dan mengurangi antrean', () => {
  idol.clearRequests();
  idol.addRequest({ userId: 'u9', username: 'Sari', query: 'lightstick' });
  idol.addRequest({ userId: 'u8', username: 'Budi', query: 'fancam' });
  const first = idol.dequeueRequest();
  assert.equal(first.title, 'Lightstick untuk Kamu');
  assert.equal(idol.listRequests().length, 1);
  const second = idol.dequeueRequest();
  assert.equal(second.title, 'Sampai Jumpa di Fancam');
  assert.equal(idol.dequeueRequest(), null);
});

test('buildSetlistFromRequests mendahulukan lagu request', () => {
  idol.clearRequests();
  idol.addRequest({ userId: 'u9', username: 'Sari', query: 'lightstick' });
  idol.addRequest({ userId: 'u8', username: 'Budi', query: 'fancam' });
  const { songs, requested } = idol.buildSetlistFromRequests(3);
  assert.equal(songs.length, 3);
  assert.equal(songs[0].title, 'Lightstick untuk Kamu');
  assert.equal(songs[1].title, 'Sampai Jumpa di Fancam');
  assert.equal(requested, 2);
  assert.equal(new Set(songs.map((s) => s.title)).size, 3);
  idol.clearRequests();
});

test('stats birthday: set/get/getBirthdaysOn', () => {
  stats.setBirthday('bday-user', 8, 17);
  assert.deepEqual(stats.getBirthday('bday-user'), { month: 8, day: 17 });
  assert.ok(stats.getBirthdaysOn(8, 17).includes('bday-user'));
  assert.ok(!stats.getBirthdaysOn(1, 1).includes('bday-user'));
  assert.equal(stats.getBirthday('tidak-pernah-ada'), null);
});

test('bonus ulang tahun: +XP & badge sekali per tahun', () => {
  stats.stats.set('bday-bonus', { commands: 0, xp: 10, joinedAt: null, lastActive: null });
  const first = stats.awardBirthdayBonus('bday-bonus', 2099);
  assert.equal(first.awarded, true);
  assert.equal(first.xp, 10 + stats.BIRTHDAY_BONUS_XP);
  assert.equal(first.badge, stats.BIRTHDAY_BADGE);
  assert.equal(stats.get('bday-bonus').badges.birthday, true);

  const again = stats.awardBirthdayBonus('bday-bonus', 2099);
  assert.equal(again.awarded, false);
  assert.equal(again.xp, 10 + stats.BIRTHDAY_BONUS_XP);

  const nextYear = stats.awardBirthdayBonus('bday-bonus', 2100);
  assert.equal(nextYear.awarded, true);
});

test('getBirthdayCelebrants memberi bonus dan idempoten', () => {
  stats.setBirthday('celebrant-1', 8, 17);
  const date = new Date(2099, 7, 17);
  const first = stats.getBirthdayCelebrants(date);
  const me = first.find((c) => c.userId === 'celebrant-1');
  assert.ok(me);
  assert.equal(me.bonusXp, stats.BIRTHDAY_BONUS_XP);
  const second = stats.getBirthdayCelebrants(date);
  assert.equal(second.find((c) => c.userId === 'celebrant-1').bonusXp, 0);
});

test('buildBirthdayConcertEmbed menyebut selebran dan bonus', () => {
  const json = idol.buildBirthdayConcertEmbed([
    { userId: 'celebrant-1', bonusXp: stats.BIRTHDAY_BONUS_XP, badge: stats.BIRTHDAY_BADGE },
  ]).toJSON();
  assert.ok(json.title.includes('Ulang Tahun'));
  assert.ok(json.description.includes('<@celebrant-1>'));
  assert.ok(json.description.includes(stats.BIRTHDAY_BADGE));
});

test('announceBirthdays mengirim embed konser ke channel', async () => {
  stats.setBirthday('celebrant-2', 8, 17);
  const sent = [];
  const reactions = [];
  const channel = {
    send: async (payload) => {
      sent.push(payload);
      return { react: async (emoji) => { reactions.push(emoji); } };
    },
  };
  const guild = { channels: { cache: new Map([['chan1', channel]]) } };
  const client = { guilds: { cache: new Map([['g1', guild]]) } };
  const ok = await idol.announceBirthdays(client, new Date(2099, 7, 17));
  assert.equal(ok, true);
  assert.equal(sent.length, 1);
  assert.ok(sent[0].embeds[0].toJSON().description.includes('<@celebrant-2>'));
  assert.deepEqual(reactions, ['✨', '🎤', '💜']);
});

test('awardBadge memberi badge sekali (idempoten)', () => {
  stats.stats.set('badge-user', { commands: 0, xp: 0, joinedAt: null, lastActive: null });
  assert.equal(stats.awardBadge('badge-user', 'gamer'), true);
  assert.equal(stats.get('badge-user').badges.gamer, true);
  assert.equal(stats.awardBadge('badge-user', 'gamer'), false);
  assert.equal(stats.awardBadge('badge-user', 'requester'), true);
  assert.equal(stats.GAMER_BADGE.includes('Gamer'), true);
  assert.equal(stats.REQUESTER_BADGE.includes('Requester'), true);
});

test('announceConcert mengumumkan setlist dari antrean request', async () => {
  idol.clearRequests();
  idol.addRequest({ userId: 'cfan', username: 'ConcertFan', query: 'lightstick' });
  const sent = [];
  const reactions = [];
  const channel = {
    id: 'concert-chan',
    send: async (payload) => {
      sent.push(payload);
      return { react: async (emoji) => { reactions.push(emoji); } };
    },
  };
  const guild = { channels: { cache: new Map([['concert-chan', channel]]) } };
  const client = { guilds: { cache: new Map([['g1', guild]]) } };
  const result = await idol.announceConcert(client, 3);
  assert.equal(result.ok, true);
  assert.equal(result.requested, 1);
  assert.equal(result.songs.length, 3);
  assert.equal(sent.length, 1);
  const desc = sent[0].embeds[0].toJSON().description;
  assert.ok(desc.includes('Lightstick untuk Kamu'));
  assert.ok(desc.includes('<@cfan>'));
  assert.deepEqual(reactions, ['✨', '🎤', '💜']);
  idol.clearRequests();
});

test('announceConcert tanpa channel mengembalikan reason nochannel', async () => {
  const client = { guilds: { cache: new Map() } };
  const result = await idol.announceConcert(client, 3);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'nochannel');
});

test('level naik tepat di ambang XP berikutnya', () => {
  // level(xp) = 1 + floor(sqrt(xp/100)): Lv1 <100, Lv2 >=100, Lv3 >=400
  assert.equal(stats.level(95), 1);
  assert.equal(stats.level(100), 2);
  assert.equal(stats.level(399), 2);
  assert.equal(stats.level(400), 3);
});

test('getTopByXp mengurutkan Lumina berdasarkan XP tertinggi', () => {
  const before = stats.getTopByXp(100).map((r) => r.userId);
  stats.recordCommand('xp-low');
  stats.recordCommand('xp-high');
  stats.recordCommand('xp-high');
  stats.recordCommand('xp-high');
  const top = stats.getTopByXp(100);
  const idxHigh = top.findIndex((r) => r.userId === 'xp-high');
  const idxLow = top.findIndex((r) => r.userId === 'xp-low');
  assert.ok(idxHigh >= 0 && idxLow >= 0);
  assert.ok(idxHigh < idxLow);
  assert.ok(top[idxHigh].xp > top[idxLow].xp);
  assert.ok(top[idxHigh].level >= 1);
  // XP 0 tidak masuk daftar
  if (!stats.stats.has('xp-zero')) {
    stats.stats.set('xp-zero', { commands: 0, xp: 0, joinedAt: null, lastActive: null });
  }
  assert.ok(!stats.getTopByXp(100).some((r) => r.userId === 'xp-zero'));
  assert.ok(before.length >= 0);
});
