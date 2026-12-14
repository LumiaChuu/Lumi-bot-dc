const { test } = require('node:test');
const assert = require('node:assert/strict');
const registry = require('../commands');

test('commandMap terisi dan semua perintah berupa fungsi', () => {
  assert.ok(registry.commandMap instanceof Map);
  assert.ok(registry.commandMap.size >= 18);
  for (const [name, fn] of registry.commandMap) {
    assert.equal(typeof fn, 'function', `perintah ${name} harus fungsi`);
  }
});

test('semua perintah inti terdaftar', () => {
  const required = [
    'help', 'ping', 'lumi', 'quote', 'joke', 'botinfo', 'avatar',
    'serverinfo', 'userinfo', 'invite', 'weather', 'translate', 'calc',
    'poll', 'remind', 'reminder', 'game', 'games', 'leaderboard',
  ];
  for (const name of required) {
    assert.ok(registry.commandMap.has(name), `perintah ${name} tidak terdaftar`);
  }
});

test('cooldown berperilaku per-user', () => {
  registry.setCooldown('userA', 'quote');
  assert.equal(registry.isOnCooldown('userA', 'quote'), true);
  assert.equal(registry.isOnCooldown('userB', 'quote'), false);
  assert.equal(registry.isOnCooldown('userA', 'joke'), false);
});

test('NO_COOLDOWN berisi help dan ping', () => {
  assert.ok(registry.NO_COOLDOWN.has('help'));
  assert.ok(registry.NO_COOLDOWN.has('ping'));
});

test('badWords dan gameSessions diekspor untuk kompatibilitas', () => {
  assert.ok(Array.isArray(registry.badWords));
  assert.ok(registry.gameSessions instanceof Map);
});