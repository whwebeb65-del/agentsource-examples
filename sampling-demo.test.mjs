import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sampleOrders, samplingDemo } from './acceptance/three-tables/sampling-demo.mjs';

test('all three shuffled examples cover the same 100 unique IDs', () => {
  const { reference, before, after } = sampleOrders();
  const keys = rows => rows.map(row => row.id);
  const ids = keys(reference);
  assert.equal(new Set(ids).size, 100);
  for (const rows of [before, after]) {
    assert.deepEqual(keys(rows).sort(), ids);
    assert.notDeepEqual(keys(rows), ids);
  }
  assert.equal(reference[52].value, '自提');
  assert.equal(before.find(row => row.id === 'T-053').value, '自提');
  assert.equal(after.find(row => row.id === 'T-053').value, '配送');
});

test('sampling can hide a regression even though both samples score 9/10', () => {
  assert.deepEqual(samplingDemo(), {
    firstTen: { total: 10, oldCorrect: 9, newCorrect: 9, fixed: ['T-004'], regressed: ['T-007'] },
    all: { total: 100, oldCorrect: 99, newCorrect: 98, fixed: ['T-004'], regressed: ['T-007', 'T-053'] },
    missed: ['T-053']
  });
});

test('CLI emits just the reproducible example and refuses user inputs', () => {
  const cli = fileURLToPath(new URL('./acceptance/three-tables/sampling-demo.mjs', import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding:'utf8' });
  const result = run();
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), samplingDemo());
  const extra = run('some-private-data.csv');
  assert.equal(extra.status, 2);
  assert.equal(extra.stdout, '');
  assert.doesNotMatch(extra.stderr, /some-private-data/);
});
