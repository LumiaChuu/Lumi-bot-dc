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

  await check('leaderboard kosong', async () => {
    const m = makeMessage();
    await gameCmds.leaderboard(m);
    if (m.replies.length !== 1) throw new Error('tidak membalas');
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