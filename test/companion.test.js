const { test } = require('node:test');
const assert = require('node:assert/strict');
const companion = require('../lib/companion');
const stats = require('../lib/stats');

test('mood harian konsisten pada tanggal yang sama dan bervariasi berdasarkan tanggal', () => {
  const first = companion.getDailyMood(new Date('2026-12-16T00:00:00Z'));
  const again = companion.getDailyMood(new Date('2026-12-16T23:59:00Z'));
  assert.equal(first.key, again.key);
  assert.equal(first.date, '2026-12-16');
  assert.ok(companion.MOODS.some((mood) => mood.key === first.key));
});

test('bond level mengikuti ambang affinity', () => {
  assert.equal(companion.getBondLevel(0).name, 'New Lumina');
  assert.equal(companion.getBondLevel(50).name, 'Regular Lumina');
  assert.equal(companion.getBondLevel(150).name, 'Devoted Lumina');
  assert.equal(companion.getBondLevel(300).name, 'Super Lumina');
  assert.equal(companion.getBondLevel(600).name, 'Shining Star');
  assert.equal(companion.nextBondLevel(149).min, 150);
  assert.equal(companion.nextBondLevel(600), null);
});

test('check-in hanya memberi affinity sekali per hari dan menghitung streak', () => {
  const id = 'companion-test-user';
  stats.stats.set(id, { commands: 0, xp: 0, joinedAt: null, lastActive: null });
  const day1 = new Date('2098-04-10T12:00:00Z');
  const first = stats.checkIn(id, day1);
  assert.equal(first.awarded, true);
  assert.equal(first.affinity, 10);
  assert.equal(first.streak, 1);

  const duplicate = stats.checkIn(id, new Date('2098-04-10T20:00:00Z'));
  assert.equal(duplicate.awarded, false);
  assert.equal(duplicate.affinity, 10);

  const day2 = stats.checkIn(id, new Date('2098-04-11T09:00:00Z'));
  assert.equal(day2.awarded, true);
  assert.equal(day2.affinity, 20);
  assert.equal(day2.streak, 2);

  const missedDay = stats.checkIn(id, new Date('2098-04-13T09:00:00Z'));
  assert.equal(missedDay.streak, 1);
});
