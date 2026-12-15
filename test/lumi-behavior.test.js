const { test } = require('node:test');
const assert = require('node:assert/strict');
const behavior = require('../lib/lumi-behavior');
const companion = require('../lib/companion');

test('Lumi mengenali sapaan, pujian, dukungan emosional, dan identitas', () => {
  assert.equal(behavior.classifyMessage('Halo Lumi'), 'greeting');
  assert.equal(behavior.classifyMessage('Lumi kamu cantik'), 'praise');
  assert.equal(behavior.classifyMessage('aku capek banget'), 'sad');
  assert.equal(behavior.classifyMessage('kamu siapa?'), 'identity');
});

test('respons fallback empatik mengundang cerita tanpa menghakimi', () => {
  const reply = behavior.getBehaviorReply('aku lagi sedih', { mood: companion.MOODS[0] });
  assert.match(reply, /berat|istirahat|dengerin/i);
  assert.match(reply, /\\?/);
});

test('mood harian mengubah variasi respons, bukan identitas inti', () => {
  const dreamy = behavior.getBehaviorReply('ceritakan sesuatu', { mood: { ...companion.MOODS[1], date: '2026-12-16' } });
  const playful = behavior.getBehaviorReply('ceritakan sesuatu', { mood: { ...companion.MOODS[2], date: '2026-12-16' } });
  assert.notEqual(dreamy, playful);
});

test('konteks bond memberi informasi level dan streak untuk prompt AI', () => {
  const context = behavior.buildBehaviorContext({
    mood: companion.MOODS[0],
    bond: { affinity: 150, streak: 9 },
    previousMessage: 'Aku suka musik.',
    now: new Date('2026-12-16T12:00:00Z')
  });
  assert.match(context, /Devoted Lumina/);
  assert.match(context, /9 hari/);
  assert.match(context, /Aku suka musik/);
});
