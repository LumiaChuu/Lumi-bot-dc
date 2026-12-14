const { test } = require('node:test');
const assert = require('node:assert/strict');
const translate = require('../lib/translate');

test('normalizeLanguage: mengenali nama & kode', () => {
  assert.equal(translate.normalizeLanguage('inggris'), 'en');
  assert.equal(translate.normalizeLanguage('english'), 'en');
  assert.equal(translate.normalizeLanguage('en'), 'en');
  assert.equal(translate.normalizeLanguage('jepang'), 'ja');
  assert.equal(translate.normalizeLanguage('jerman'), 'de');
  assert.equal(translate.normalizeLanguage('rusia'), 'ru');
  assert.equal(translate.normalizeLanguage('xx'), null);
  assert.equal(translate.normalizeLanguage(''), null);
  assert.equal(translate.normalizeLanguage(null), null);
});

test('languageName: nama tampilan', () => {
  assert.equal(translate.languageName('en'), 'Inggris');
  assert.equal(translate.languageName('id'), 'Bahasa Indonesia');
});

test('translateText: menolak input kosong / bahasa tidak dikenal', async () => {
  const empty = await translate.translateText('', 'en');
  assert.equal(empty.ok, false);

  const badLang = await translate.translateText('halo', 'zzz');
  assert.equal(badLang.ok, false);
  assert.match(badLang.error, /tidak dikenali/);
});