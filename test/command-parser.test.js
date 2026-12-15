const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseCommandMessage } = require('../lib/command-parser');

test('parses prefixed commands and arguments', () => {
  assert.deepEqual(parseCommandMessage('!HeLp  lumi', '123'), {
    cmdName: 'help',
    args: ['lumi'],
  });
});

test('parses both Discord mention prefix formats', () => {
  assert.deepEqual(parseCommandMessage('<@123> ping', '123'), {
    cmdName: 'ping',
    args: [],
  });
  assert.deepEqual(parseCommandMessage('<@!123> PING', '123'), {
    cmdName: 'ping',
    args: [],
  });
});

test('ignores empty, bare-prefix, and non-command messages', () => {
  assert.equal(parseCommandMessage('', '123'), null);
  assert.equal(parseCommandMessage('!   ', '123'), null);
  assert.equal(parseCommandMessage('<@123>', '123'), null);
  assert.equal(parseCommandMessage('hello there', '123'), null);
  assert.equal(parseCommandMessage(null, '123'), null);
});
