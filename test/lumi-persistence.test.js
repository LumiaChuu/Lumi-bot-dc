const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const lumi = require('../lib/lumi');
const { config } = require('../lib/config');

test('memori AI hanya dipersistenkan setelah opt-in dan dihapus saat opt-out', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumi-memory-test-'));
  const oldPath = config.lumiMemoryFile;
  const userId = 'privacy-test-user';
  try {
    config.lumiMemoryFile = path.join(dir, 'memory.json');
    lumi.loadMemory();
    lumi.resetMemory(userId);
    assert.equal(lumi.isMemoryPersistenceEnabled(userId), false);
    lumi.setMemoryPersistence(userId, true);
    await lumi.getLumiAIResponse(userId, 'uji penyimpanan');
    let saved = JSON.parse(fs.readFileSync(config.lumiMemoryFile, 'utf8'));
    assert.ok(saved.optedIn.includes(userId));
    assert.equal(saved.memories[userId].length, 2);
    lumi.setMemoryPersistence(userId, false);
    saved = JSON.parse(fs.readFileSync(config.lumiMemoryFile, 'utf8'));
    assert.ok(!saved.optedIn.includes(userId));
    assert.equal(saved.memories[userId], undefined);
    assert.equal(lumi.getMemory(userId).length, 0);
  } finally {
    config.lumiMemoryFile = oldPath;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
