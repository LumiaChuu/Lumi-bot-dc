const { test } = require('node:test');
const assert = require('node:assert/strict');
const lumi = require('../lib/lumi');

test('getLumiAIResponse: selalu membalas (fallback lokal tanpa API key)', async () => {
  const reply = await lumi.getLumiAIResponse('user-test-1', 'halo lumi');
  assert.equal(typeof reply, 'string');
  assert.ok(reply.length > 0);
});

test('memori percakapan tersimpan per-user', async () => {
  const userId = 'user-memory-1';
  lumi.resetMemory(userId);
  await lumi.getLumiAIResponse(userId, 'pesan pertama');
  await lumi.getLumiAIResponse(userId, 'pesan kedua');

  const memory = lumi.getMemory(userId);
  assert.equal(memory.length, 4); // 2 user + 2 assistant
  assert.equal(memory[0].role, 'user');
  assert.equal(memory[0].content, 'pesan pertama');
  assert.equal(memory[1].role, 'assistant');
});

test('memori dibatasi sesuai config', async () => {
  const userId = 'user-memory-2';
  lumi.resetMemory(userId);
  for (let i = 0; i < 20; i += 1) {
    await lumi.getLumiAIResponse(userId, `pesan ${i}`);
  }
  assert.ok(lumi.getMemory(userId).length <= 20);
});

test('resetMemory menghapus riwayat', async () => {
  const userId = 'user-memory-3';
  await lumi.getLumiAIResponse(userId, 'halo');
  assert.ok(lumi.getMemory(userId).length > 0);
  assert.equal(lumi.resetMemory(userId), true);
  assert.equal(lumi.getMemory(userId).length, 0);
  assert.equal(lumi.resetMemory(userId), false);
});

test('buildMessages menyertakan system prompt dan pesan user', () => {
  lumi.resetMemory('user-ctx');
  const messages = lumi.buildMessages('user-ctx', 'apa kabar');
  assert.equal(messages[0].role, 'system');
  assert.ok(messages[0].content.includes('Lumi'));
  assert.equal(messages[messages.length - 1].role, 'user');
  assert.equal(messages[messages.length - 1].content, 'apa kabar');
});

test('persona Genki Idol ada di system prompt dan fallback', () => {
  const prompt = lumi.SYSTEM_PROMPT.toLowerCase();
  assert.ok(prompt.includes('idol'), 'prompt menyebut idol');
  assert.ok(prompt.includes('lumina'), 'prompt menyebut fanbase Lumina');
  assert.ok(prompt.includes('lumi on stage'), 'prompt punya slogan');
  assert.ok(Array.isArray(lumi.FALLBACKS) && lumi.FALLBACKS.length > 0);
  for (const fallback of lumi.FALLBACKS) {
    assert.ok(fallback.length > 0, 'fallback tidak kosong');
  }
});