import test from 'node:test';
import assert from 'node:assert/strict';
import { server, challenge } from '../src/server.mjs';

let base;

test.before(async () => {
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  base = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('returns challenge', async () => {
  const data = await fetch(`${base}/challenges`).then((r) => r.json());
  assert.equal(data[0].id, challenge.id);
});

test('submits and votes attempt', async () => {
  const created = await fetch(`${base}/challenges/${challenge.id}/attempts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      challengeId: challenge.id,
      userName: 'tester',
      strokeCount: 1,
      totalLength: 100,
      timeMs: 2000,
      strokes: [{ id: 's1', length: 100, points: [{ x: 1, y: 1, t: 1 }] }]
    })
  }).then((r) => r.json());

  await fetch(`${base}/attempts/${created.id}/votes`, { method: 'POST' });
  const leaderboard = await fetch(`${base}/challenges/${challenge.id}/leaderboard`).then((r) => r.json());
  assert.equal(leaderboard[0].votes, 1);
});
