const { test } = require('node:test');
const assert = require('node:assert/strict');
const lumi = require('../lib/lumi');
const { config, buildConfig } = require('../lib/config');

// Unit tests never use real credentials or network calls.
config.groq.apiKey = '';

test('getLumiAIResponse selalu membalas lewat fallback lokal', async () => {
  const reply = await lumi.getLumiAIResponse('user-test-1', 'halo lumi');
  assert.equal(typeof reply, 'string');
  assert.ok(reply.length > 0);
});

test('memori percakapan tersimpan terpisah per-user', async () => {
  const userId = 'user-memory-1';
  lumi.resetMemory(userId);
  await lumi.getLumiAIResponse(userId, 'pesan pertama');
  await lumi.getLumiAIResponse(userId, 'pesan kedua');
  const memory = lumi.getMemory(userId);
  assert.equal(memory.length, 4);
  assert.equal(memory[0].role, 'user');
  assert.equal(memory[0].content, 'pesan pertama');
  assert.equal(memory[1].role, 'assistant');
  assert.equal(lumi.getMemory('user-memory-other').length, 0);
});

test('memori dibatasi per pasangan percakapan dan dimulai dari pesan user', async () => {
  const userId = 'user-memory-2';
  const oldSize = config.lumiMemorySize;
  config.lumiMemorySize = 3;
  lumi.resetMemory(userId);
  for (let i = 0; i < 20; i += 1) await lumi.getLumiAIResponse(userId, `pesan ${i}`);
  const memory = lumi.getMemory(userId);
  config.lumiMemorySize = oldSize;
  assert.ok(memory.length <= 6);
  assert.equal(memory.length % 2, 0);
  assert.equal(memory[0].role, 'user');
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

test('persona Genki Idol tetap terjaga', () => {
  const prompt = lumi.SYSTEM_PROMPT.toLowerCase();
  assert.ok(prompt.includes('idol'));
  assert.ok(prompt.includes('lumina'));
  assert.ok(prompt.includes('lumi on stage'));
  assert.ok(lumi.FALLBACKS.every((fallback) => fallback.length > 0));
});

test('config AI membatasi nilai ke rentang aman', () => {
  const cfg = buildConfig({
    LUMI_MEMORY_SIZE: '-10',
    LUMI_MAX_TOKENS: '999999',
    LUMI_TEMPERATURE: '8',
    LUMI_REQUEST_TIMEOUT_MS: '10',
    LUMI_MAX_INPUT_CHARS: '1',
  });
  assert.equal(cfg.lumiMemorySize, 1);
  assert.equal(cfg.lumiMaxTokens, 4096);
  assert.equal(cfg.lumiTemperature, 2);
  assert.equal(cfg.lumiRequestTimeoutMs, 1000);
  assert.equal(cfg.lumiMaxInputChars, 100);
});

test('rate limiter menolak request yang terlalu rapat', () => {
  const userId = 'rate-test-user-unique';
  const oldInterval = config.lumiMinRequestIntervalMs;
  config.lumiMinRequestIntervalMs = 4000;
  const now = Date.now() + 100000;
  assert.equal(lumi.checkRequestLimit(userId, now).allowed, true);
  const blocked = lumi.checkRequestLimit(userId, now + 1000);
  config.lumiMinRequestIntervalMs = oldInterval;
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, 'interval');
});


test('mood Lumi menyesuaikan konteks pesan', () => {
  const now = new Date(2026, 5, 15, 14, 0, 0);
  assert.equal(lumi.inferMood('aku lagi sedih dan capek', now), 'lembut');
  assert.equal(lumi.inferMood('Lumi kamu keren banget', now), 'malu');
  assert.equal(lumi.inferMood('tolong jelaskan API', now), 'fokus');
  assert.equal(lumi.inferMood('halo Lumi', now), 'genki');
});

test('konteks mood disisipkan ke system prompt', () => {
  lumi.updateMood('mood-user', 'aku sedang sedih', new Date(2026, 5, 15, 14, 0, 0));
  const messages = lumi.buildMessages('mood-user', 'temani aku', new Date(2026, 5, 15, 14, 0, 0));
  assert.match(messages[0].content, /lembut, sabar, dan penuh empati/);
});

test('fallback lokal merespons konteks dasar tanpa jawaban acak', () => {
  assert.match(lumi.buildLocalFallback('fallback-hi', 'halo', new Date(2026, 5, 15, 14, 0, 0)), /Senang lihat kamu mampir/);
  assert.match(lumi.buildLocalFallback('fallback-sad', 'aku sedang sedih', new Date(2026, 5, 15, 14, 0, 0)), /mau dengerin/);
  assert.match(lumi.buildLocalFallback('fallback-q', 'berapa 2 + 2?', new Date(2026, 5, 15, 14, 0, 0)), /tidak tersedia/);
});


test('tes tidak pernah memanggil Groq meski API key tersedia', async () => {
  const originalKey = config.groq.apiKey;
  const originalFetch = global.fetch;
  let fetchCalled = false;
  config.groq.apiKey = 'test-key';
  global.fetch = async () => {
    fetchCalled = true;
    throw new Error('Network tidak boleh dipanggil saat tes');
  };

  try {
    const reply = await lumi.getLumiAIResponse('user-no-network', 'halo lumi');
    assert.equal(fetchCalled, false);
    assert.match(reply, /Senang lihat kamu mampir/);
  } finally {
    config.groq.apiKey = originalKey;
    global.fetch = originalFetch;
  }
});

test('pesan emosional tetap mendapat mood lembut meski dikirim malam hari', () => {
  const night = new Date(2026, 5, 15, 23, 30, 0);
  assert.equal(lumi.inferMood('aku sedih dan kesepian', night), 'lembut');
  assert.equal(lumi.inferMood('halo Lumi', night), 'ngantuk');
});
