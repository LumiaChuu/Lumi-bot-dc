const { test } = require('node:test');
const assert = require('node:assert/strict');
const util = require('../lib/util');

test('parseDuration: angka polos berarti menit', () => {
  assert.equal(util.parseDuration('30'), 30 * 60 * 1000);
});

test('parseDuration: satuan ringkas', () => {
  assert.equal(util.parseDuration('45s'), 45 * 1000);
  assert.equal(util.parseDuration('10m'), 10 * 60 * 1000);
  assert.equal(util.parseDuration('2h'), 2 * 60 * 60 * 1000);
  assert.equal(util.parseDuration('1d'), 24 * 60 * 60 * 1000);
});

test('parseDuration: kombinasi', () => {
  assert.equal(util.parseDuration('1d30m'), 24 * 60 * 60 * 1000 + 30 * 60 * 1000);
  assert.equal(util.parseDuration('1h 15m'), 60 * 60 * 1000 + 15 * 60 * 1000);
});

test('parseDuration: menolak input tidak valid', () => {
  assert.equal(util.parseDuration(''), null);
  assert.equal(util.parseDuration('abc'), null);
  assert.equal(util.parseDuration('10x'), null);
  assert.equal(util.parseDuration(null), null);
  assert.equal(util.parseDuration(undefined), null);
});

test('formatDuration: format manusia', () => {
  assert.equal(util.formatDuration(0), '0 detik');
  assert.equal(util.formatDuration(45 * 1000), '45 detik');
  assert.equal(util.formatDuration(2 * 60 * 1000), '2 menit');
  assert.equal(util.formatDuration(24 * 60 * 60 * 1000), '1 hari');
  assert.equal(util.formatDuration(-5), '0 detik');
});

test('truncate: memotong teks panjang', () => {
  const long = 'a'.repeat(300);
  const result = util.truncate(long, 50);
  assert.ok(result.length <= 51);
  assert.ok(result.endsWith('…'));
  assert.equal(util.truncate('pendek', 50), 'pendek');
});

test('embed: membentuk EmbedBuilder', () => {
  const builder = util.embed({ title: 'Test', description: 'Isi', color: util.COLORS.primary });
  assert.equal(builder.data.title, 'Test');
  assert.equal(builder.data.description, 'Isi');
});

test('chunk: membagi array', () => {
  assert.deepEqual(util.chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
});

test('relativeTime: timestamp discord', () => {
  assert.equal(util.relativeTime(1700000000000), '<t:1700000000:R>');
});