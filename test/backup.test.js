const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { config } = require('../lib/config');
const backup = require('../lib/backup');

test('backup menyimpan empat dataset dan restore menolak path traversal', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumi-backup-test-'));
  const old = { statsFile: config.statsFile, gameFile: config.gameFile, remindersFile: config.remindersFile, requestsFile: config.requestsFile };
  try {
    config.statsFile = path.join(dir, 'stats.json');
    config.gameFile = path.join(dir, 'game.json');
    config.remindersFile = path.join(dir, 'reminders.json');
    config.requestsFile = path.join(dir, 'requests.json');
    const data = {
      stats: [['u1', { xp: 25, commands: 5 }]],
      game: [{ userId: 'u1', bestAttempts: 2, totalGames: 1 }],
      reminders: [{ id: 1, userId: 'u1', dueAt: Date.now() + 60000 }],
      requests: [{ id: 1, userId: 'u1', title: 'Lagu' }],
    };
    const keys = { stats: 'statsFile', game: 'gameFile', reminders: 'remindersFile', requests: 'requestsFile' };
    for (const [key, value] of Object.entries(data)) fs.writeFileSync(config[keys[key]], JSON.stringify(value));
    const created = backup.createBackup(new Date('2026-12-16T12:34:56.000Z'));
    assert.deepEqual(created.counts, { stats: 1, game: 1, reminders: 1, requests: 1 });
    fs.writeFileSync(config.statsFile, '[]');
    assert.deepEqual(backup.restoreBackup(created.filename), created.counts);
    assert.deepEqual(JSON.parse(fs.readFileSync(config.statsFile, 'utf8')), data.stats);
    assert.throws(() => backup.restoreBackup('../secrets.json'), /Nama file backup tidak valid/);
    fs.rmSync(created.path, { force: true });
  } finally {
    Object.assign(config, old);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
