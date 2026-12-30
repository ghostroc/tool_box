const { test } = require('node:test');
const assert = require('node:assert/strict');
const { harness } = require('./harness.cjs');

test('scoreboard starts with one zero-valued board and adds independent boards', async () => {
  const h = harness();
  const { state: s } = h.component('pages/scoreboard/index.vue');
  assert.deepEqual(Array.from(s.scores.value), [0]);
  s.changeScore(0, 10);
  s.addBoard();
  s.addBoard();
  assert.deepEqual(Array.from(s.scores.value), [10, 0, 0]);
  s.changeScore(1, -1);
  assert.deepEqual(Array.from(s.scores.value), [10, -1, 0]);
  await h.close();
});

test('each score supports +1, +10, -1 and -10, including negative values and rapid taps', async () => {
  const h = harness();
  const { state: s } = h.component('pages/scoreboard/index.vue');
  s.changeScore(0, 1);
  assert.equal(s.scores.value[0], 1);
  s.changeScore(0, 10);
  assert.equal(s.scores.value[0], 11);
  s.changeScore(0, -1);
  assert.equal(s.scores.value[0], 10);
  s.changeScore(0, -10);
  s.changeScore(0, -10);
  assert.equal(s.scores.value[0], -10);
  for (let i = 0; i < 20; i++) s.changeScore(0, 1);
  assert.equal(s.scores.value[0], 10);
  await h.close();
});

test('boards and scores survive reopening the page', async () => {
  const h = harness();
  const { state: s } = h.component('pages/scoreboard/index.vue');
  s.addBoard();
  s.changeScore(0, -10);
  s.changeScore(1, 1);
  await h.close();
  const reopened = harness({ scoreboards: h.read('scoreboards') });
  const { state: restored } = reopened.component('pages/scoreboard/index.vue');
  assert.deepEqual(Array.from(restored.scores.value), [-10, 1]);
  await reopened.close();
});

test('empty or invalid saved data still provides a usable board', async () => {
  for (const saved of [[], null, 'invalid', [null, '5', 3]]) {
    const h = harness({ scoreboards: saved });
    const { state: s } = h.component('pages/scoreboard/index.vue');
    assert.ok(s.scores.value.length >= 1);
    assert.ok(s.scores.value.every(Number.isSafeInteger));
    s.changeScore(0, 1);
    assert.equal(s.scores.value[0], 1);
    await h.close();
  }
});
