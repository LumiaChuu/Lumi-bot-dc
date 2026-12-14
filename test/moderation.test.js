const { test } = require('node:test');
const assert = require('node:assert/strict');
const moderation = require('../lib/moderation');

test('badWords dimuat dari config', () => {
  assert.ok(Array.isArray(moderation.badWords));
  assert.ok(moderation.badWords.length > 0);
});

test('containsBadWords: mendeteksi kata persis', () => {
  assert.equal(moderation.containsBadWords('kamu babi sekali'), true);
  assert.equal(moderation.containsBadWords('anjing galak'), true);
});

test('containsBadWords: tidak menabrak kata lain', () => {
  assert.equal(moderation.containsBadWords('anjing-anjing lucu'), false);
  assert.equal(moderation.containsBadWords('babi ngepet'), true);
});

test('containsBadWords: pesan bersih lolos', () => {
  assert.equal(moderation.containsBadWords('halo apa kabar'), false);
  assert.equal(moderation.containsBadWords(''), false);
  assert.equal(moderation.containsBadWords(null), false);
});

test('containsBadWords: tidak case sensitive', () => {
  assert.equal(moderation.containsBadWords('BABI'), true);
  assert.equal(moderation.containsBadWords('AnJiNg'), true);
});