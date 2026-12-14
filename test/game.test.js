const { test } = require('node:test');
const assert = require('node:assert/strict');
const game = require('../lib/game');

test('startSession: membuat sesi baru dan mereset state', () => {
  const session = game.startSession('u1');
  assert.ok(session.target >= 1 && session.target <= 100);
  assert.equal(session.attempts, 0);
  assert.equal(game.getSession('u1'), session);
});

test('makeGuess: inactive bila belum mulai', () => {
  game.stopSession('u-x');
  const result = game.makeGuess('u-x', 50);
  assert.equal(result.status, 'inactive');
});

test('makeGuess: menolak tebakan tidak valid', () => {
  game.startSession('u2');
  assert.equal(game.makeGuess('u2', 'abc').status, 'invalid');
  assert.equal(game.makeGuess('u2', '0').status, 'invalid');
  assert.equal(game.makeGuess('u2', '101').status, 'invalid');
});

test('makeGuess: hint sampai benar', () => {
  game.startSession('u3');
  const target = game.getSession('u3').target;
  const wrong = target === 100 ? 99 : target + 1;
  const result = game.makeGuess('u3', String(wrong));
  assert.equal(result.status, 'hint');
  assert.ok(['lebih besar', 'lebih kecil'].includes(result.hint));

  const win = game.makeGuess('u3', String(target));
  assert.equal(win.status, 'correct');
  assert.equal(win.attempts, 2);
  assert.equal(game.getSession('u3'), null);
});

test('makeGuess: game over setelah 5 percobaan', () => {
  game.startSession('u4');
  const target = game.getSession('u4').target;
  const wrong = target === 100 ? 99 : target + 1;
  let last;
  for (let i = 0; i < game.MAX_ATTEMPTS; i += 1) {
    last = game.makeGuess('u4', String(wrong));
  }
  assert.equal(last.status, 'gameover');
  assert.equal(game.getSession('u4'), null);
});

test('leaderboard: mencatat kemenangan dan mengurutkan', () => {
  game.leaderboard.clear();
  game.startSession('a');
  const targetA = game.getSession('a').target;
  game.makeGuess('a', String(targetA));

  game.startSession('b');
  const targetB = game.getSession('b').target;
  const wrongB = targetB === 100 ? 99 : targetB + 1;
  game.makeGuess('b', String(wrongB));
  game.makeGuess('b', String(targetB));

  const rows = game.getLeaderboard();
  assert.equal(rows.length, 2);
  assert.equal(rows[0].userId, 'a');
  assert.equal(rows[0].bestAttempts, 1);
  assert.equal(rows[1].bestAttempts, 2);
});