const { test } = require('node:test');
const assert = require('node:assert/strict');

const { config, buildConfig, reloadConfig } = require('../lib/config');
const permissions = require('../lib/permissions');

function msgWith({ userId = 'user1', perms = [], ownerId = null } = {}) {
  return {
    author: { id: userId },
    guild: ownerId ? { ownerId } : { ownerId: 'someone-else' },
    member: {
      permissions: {
        has: (flag) => perms.includes(flag),
      },
    },
  };
}

test('user biasa ditolak untuk perintah admin-only (poll)', () => {
  const m = msgWith({ userId: 'biasa' });
  assert.equal(permissions.canRun(m, 'poll'), false);
  assert.equal(permissions.isAdminOnly('poll'), true);
});

test('admin via izin ManageMessages diterima', () => {
  const m = msgWith({ userId: 'mod1', perms: ['ManageMessages'] });
  assert.equal(permissions.isAdmin(m), true);
  assert.equal(permissions.canRun(m, 'poll'), true);
});

test('pemilik guild diterima sebagai admin', () => {
  const m = msgWith({ userId: 'owner1', ownerId: 'owner1' });
  assert.equal(permissions.isAdmin(m), true);
  assert.equal(permissions.canRun(m, 'remind'), true);
});

test('user di ADMIN_USER_IDS diterima', () => {
  const original = config.adminUserIds;
  config.adminUserIds = ['superadmin'];
  try {
    const m = msgWith({ userId: 'superadmin' });
    assert.equal(permissions.isAdmin(m), true);
    assert.equal(permissions.canRun(m, 'game'), true);
  } finally {
    config.adminUserIds = original;
  }
});

test('perintah publik tetap bebas untuk user biasa', () => {
  const m = msgWith({ userId: 'biasa' });
  assert.equal(permissions.canRun(m, 'ping'), true);
  assert.equal(permissions.canRun(m, 'lumi'), true);
  assert.equal(permissions.isAdminOnly('ping'), false);
});

test('ADMIN_ONLY_COMMANDS kustom dihormati', () => {
  const original = config.adminOnlyCommands;
  config.adminOnlyCommands = ['calc'];
  try {
    const m = msgWith({ userId: 'biasa' });
    assert.equal(permissions.isAdminOnly('calc'), true);
    assert.equal(permissions.isAdminOnly('poll'), false);
    assert.equal(permissions.canRun(m, 'calc'), false);
    assert.equal(permissions.canRun(m, 'poll'), true);
  } finally {
    config.adminOnlyCommands = original;
  }
});

test('buildConfig mem-parsing env dengan benar', () => {
  const cfg = buildConfig({
    PREFIX: '?',
    ADMIN_USER_IDS: '111, 222 ,333',
    ADMIN_ONLY_COMMANDS: 'Poll, REMIND',
    CONFIG_WATCH: '0',
    COOLDOWN_SECONDS: '9',
  });
  assert.equal(cfg.prefix, '?');
  assert.deepEqual(cfg.adminUserIds, ['111', '222', '333']);
  assert.deepEqual(cfg.adminOnlyCommands, ['poll', 'remind']);
  assert.equal(cfg.configWatch, false);
  assert.equal(cfg.cooldownSeconds, 9);
});

test('reloadConfig tidak mengganti token dan mengembalikan daftar perubahan', () => {
  const beforeToken = config.token;
  const beforePrefix = config.prefix;
  const changed = reloadConfig();
  assert.equal(config.token, beforeToken);
  assert.equal(typeof beforePrefix, 'string');
  assert.ok(Array.isArray(changed));
});
