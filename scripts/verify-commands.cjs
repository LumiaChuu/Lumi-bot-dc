/**
 * Script verifikasi manual: jalankan tiap perintah dengan mock message.
 * Jalankan: node scripts/verify-commands.cjs
 */
const { makeMessage } = require('../test/helpers');
const general = require('../commands/general');
const util = require('../commands/util');
const gameCmds = require('../commands/game');
const helpCmd = require('../commands/help');

async function run() {
  const checks = [];

  async function check(name, fn) {
    try {
      await fn();
      checks.push([name, 'OK']);
    } catch (error) {
      checks.push([name, `FAIL: ${error.message}`]);
    }
  }

  await check('ping', async () => {
    const m = makeMessage();
    await general.ping(m);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('quote', async () => {
    const m = makeMessage();
    await general.quote(m);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('joke', async () => {
    const m = makeMessage();
    await general.joke(m);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('setlist', async () => {
    const m = makeMessage();
    await general.setlist(m, []);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('song acak', async () => {
    const m = makeMessage();
    await general.song(m, []);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('song tidak ditemukan', async () => {
    const m = makeMessage();
    await general.song(m, ['judul-yang-tidak-ada-xyz']);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('encore', async () => {
    const m = makeMessage();
    await general.encore(m);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('request kosong', async () => {
    const m = makeMessage();
    await general.request(m, []);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('request valid', async () => {
    const m = makeMessage();
    await general.request(m, ['lightstick']);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('requests list', async () => {
    const m = makeMessage();
    await general.requests(m);
    if (m.replies.length + m.channelSends.length !== 1) throw new Error('tidak membalas/mengirim');
  });

  await check('lumina leaderboard', async () => {
    const m = makeMessage();
    await general.lumina(m);
    if (m.replies.length + m.channelSends.length !== 1) throw new Error('tidak membalas/mengirim');
  });

  await check('song tanpa argumen dengan antrean', async () => {
    const idol = require('../lib/idol');
    idol.clearRequests();
    idol.addRequest({ userId: 'user1', username: 'Tester', query: 'fancam' });
    const m = makeMessage();
    await general.song(m, []);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
    if (!m.reactions.includes('✨')) throw new Error('tidak ada reaksi lightstick');
  });

  await check('song dengan query + lightstick', async () => {
    const m = makeMessage();
    await general.song(m, ['lightstick']);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
    if (!m.reactions.includes('✨')) throw new Error('tidak ada reaksi lightstick');
  });

  await check('setlist dari antrean request', async () => {
    const idol = require('../lib/idol');
    idol.clearRequests();
    idol.addRequest({ userId: 'user1', username: 'Tester', query: 'lightstick' });
    const m = makeMessage();
    await general.setlist(m, []);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('birthday set', async () => {
    const m = makeMessage();
    await general.birthday(m, ['17-08']);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('birthday cek hari ini', async () => {
    const now = new Date();
    const ddmm = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const m = makeMessage();
    await general.birthday(m, [ddmm]);
    if (m.replies.length !== 1) throw new Error('tidak membalas saat set');
    const m2 = makeMessage();
    await general.birthday(m2, []);
    if (m2.channelSends.length !== 1) throw new Error('tidak mengirim embed konser');
    if (!m2.reactions.includes('✨')) throw new Error('tidak ada reaksi lightstick');
  });

  await check('birthday tanpa data', async () => {
    const m = makeMessage({ author: { id: 'user-tanpa-bday', username: 'Baru', bot: false } });
    await general.birthday(m, []);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('birthday format invalid', async () => {
    const m = makeMessage();
    await general.birthday(m, ['32-13']);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('album', async () => {
    const m = makeMessage();
    await general.album(m);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
    const desc = m.channelSends[0].embeds[0].toJSON().description;
    if (!desc.includes('Lightstick untuk Kamu')) throw new Error('album tidak memuat katalog');
  });

  await check('birthday bonus hari ini', async () => {
    const stats = require('../lib/stats');
    const now = new Date();
    const m = makeMessage({ author: { id: 'bday-bonus-user', username: 'Ultah', bot: false } });
    await general.birthday(m, [`${now.getDate()}-${now.getMonth() + 1}`]);
    const before = stats.get('bday-bonus-user').xp;
    const m2 = makeMessage({ author: { id: 'bday-bonus-user', username: 'Ultah', bot: false } });
    await general.birthday(m2, []);
    if (m2.channelSends.length !== 1) throw new Error('tidak mengirim embed konser');
    const desc = m2.channelSends[0].embeds[0].toJSON().description;
    if (!desc.includes('XP')) throw new Error('bonus XP tidak disebut');
    const after = stats.get('bday-bonus-user').xp;
    if (after !== before + stats.BIRTHDAY_BONUS_XP) throw new Error('XP bonus tidak bertambah');
    if (!stats.get('bday-bonus-user').badges?.birthday) throw new Error('badge tidak diberikan');
  });

  await check('announceBirthdays scheduler', async () => {
    const idol = require('../lib/idol');
    const stats = require('../lib/stats');
    const now = new Date();
    stats.setBirthday('announce-user', now.getMonth() + 1, now.getDate());
    const sent = [];
    const channel = {
      send: async (payload) => {
        sent.push(payload);
        return { react: async () => {} };
      },
    };
    const guild = { channels: { cache: new Map([['chan1', channel]]) } };
    const client = { guilds: { cache: new Map([['g1', guild]]) } };
    const ok = await idol.announceBirthdays(client, now);
    if (!ok) throw new Error('pengumuman tidak terkirim');
    if (sent.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('concert tanpa channel', async () => {
    const m = makeMessage();
    await general.concert(m, []);
    if (m.replies.length + m.channelSends.length !== 1) throw new Error('tidak membalas/mengirim');
  });

  await check('concert dengan channel', async () => {
    const idol = require('../lib/idol');
    idol.clearRequests();
    idol.addRequest({ userId: 'user1', username: 'Tester', query: 'lightstick' });
    const sent = [];
    const channel = {
      id: 'chan1',
      send: async (payload) => {
        sent.push(payload);
        return { react: async () => {} };
      },
    };
    const guild = { channels: { cache: new Map([['chan1', channel]]) } };
    const client = { guilds: { cache: new Map([['g1', guild]]) } };
    const m = makeMessage({ client });
    await general.concert(m, []);
    if (sent.length !== 1) throw new Error('pengumuman konser tidak terkirim');
    if (!sent[0].embeds[0].toJSON().description.includes('Lightstick untuk Kamu')) {
      throw new Error('setlist konser tidak memuat lagu request');
    }
    if (m.replies.length !== 1) throw new Error('konfirmasi konser tidak dibalas');
    idol.clearRequests();
  });

  await check('badge requester dari request', async () => {
    const stats = require('../lib/stats');
    const idol = require('../lib/idol');
    idol.clearRequests();
    const m = makeMessage({ author: { id: 'req-user', username: 'Req', bot: false } });
    await general.request(m, ['fancam']);
    if (!m.replies[0].includes('Requester')) throw new Error('badge requester tidak disebut');
    if (!stats.get('req-user').badges?.requester) throw new Error('badge requester tidak tersimpan');
    idol.clearRequests();
  });

  await check('badge gamer dari kemenangan', async () => {
    const game = require('../lib/game');
    const stats = require('../lib/stats');
    const m = makeMessage({ author: { id: 'gamer-user', username: 'Gamer', bot: false } });
    await gameCmds.game(m, ['start']);
    const session = game.getSession('gamer-user');
    if (!session) throw new Error('sesi game tidak dibuat');
    await gameCmds.game(m, [String(session.target)]);
    if (m.channelSends.length !== 2) throw new Error('embed kemenangan tidak terkirim');
    const desc = m.channelSends[1].embeds[0].toJSON().description;
    if (!desc.includes('Gamer')) throw new Error('badge gamer tidak disebut');
    if (!stats.get('gamer-user').badges?.gamer) throw new Error('badge gamer tidak tersimpan');
  });

  await check('botinfo', async () => {
    const m = makeMessage();
    await general.botinfo(m);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('avatar tanpa argumen', async () => {
    const m = makeMessage();
    await general.avatar(m, []);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('avatar dengan ID', async () => {
    const m = makeMessage();
    m.client.users.cache.set('abc', {
      id: 'abc',
      username: 'Budi',
      displayAvatarURL: () => 'https://cdn/x.png',
    });
    await general.avatar(m, ['abc']);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('avatar dengan mention', async () => {
    const m = makeMessage();
    const target = { id: 'xyz', username: 'Sari', displayAvatarURL: () => 'https://cdn/y.png' };
    m.mentions = { users: { first: () => target, map: (fn) => [target].map(fn), size: 1 } };
    await general.avatar(m, []);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('userinfo', async () => {
    const m = makeMessage();
    await general.userinfo(m, []);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('serverinfo di DM', async () => {
    const m = makeMessage();
    await general.serverinfo(m);
    if (m.replies.length !== 1) throw new Error('harus menolak di DM');
  });

  await check('help', async () => {
    const m = makeMessage();
    await helpCmd.help(m);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('calc valid', async () => {
    const m = makeMessage();
    await util.calc(m, ['2+2']);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('calc kosong', async () => {
    const m = makeMessage();
    await util.calc(m, []);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('remind durasi invalid', async () => {
    const m = makeMessage();
    await util.remind(m, ['abc', 'tes']);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('remind tanpa teks', async () => {
    const m = makeMessage();
    await util.remind(m, ['10m']);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('remind terlalu pendek', async () => {
    const m = makeMessage();
    await util.remind(m, ['1s', 'tes']);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('remind valid', async () => {
    const m = makeMessage();
    await util.remind(m, ['10m', 'tes']);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('reminder list', async () => {
    const m = makeMessage();
    await util.reminderList(m);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('reminder cancel id tidak ada', async () => {
    const m = makeMessage();
    await util.reminderCancel(m, ['999']);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('poll', async () => {
    const m = makeMessage();
    await util.poll(m, ['apakah', 'ini', 'kerja']);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('invite tanpa CLIENT_ID', async () => {
    const m = makeMessage();
    await util.invite(m);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('game tanpa sesi', async () => {
    const m = makeMessage();
    await gameCmds.game(m, ['50']);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('game start', async () => {
    const m = makeMessage();
    await gameCmds.game(m, ['start']);
    if (m.channelSends.length !== 1) throw new Error('tidak mengirim embed');
  });

  await check('games tanpa sesi', async () => {
    const m = makeMessage();
    await gameCmds.games(m);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
  });

  await check('leaderboard', async () => {
    const m = makeMessage();
    await gameCmds.leaderboard(m);
    if (m.replies.length + m.channelSends.length !== 1) throw new Error('tidak membalas/mengirim');
  });

  let failed = 0;
  for (const [name, result] of checks) {
    if (result !== 'OK') failed += 1;
    console.log(`${result === 'OK' ? '✅' : '❌'} ${name}: ${result}`);
  }
  console.log(`\n${checks.length - failed}/${checks.length} perintah berjalan tanpa error.`);
  process.exit(failed === 0 ? 0 : 1);
}

run();