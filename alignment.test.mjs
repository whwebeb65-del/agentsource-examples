import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exampleRows, inspectAlignment } from './docs/alignment.js';

function fixture(file, idColumn, valueColumn) {
  const url = new URL('./acceptance/three-tables/' + file + '.csv', import.meta.url);
  const [header, ...lines] = readFileSync(url, 'utf8').replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
  const names = header.split(',');
  const id = names.indexOf(idColumn), value = names.indexOf(valueColumn);
  assert.ok(id >= 0 && value >= 0);
  assert.equal(lines.length, 10);
  return lines.map(line => {
    const cells = line.split(',');
    assert.equal(cells.length, 2);
    return { id: cells[id], value: cells[value] };
  });
}

test('all synthetic IDs, values and row positions match the three public files', () => {
  const original = {
    reference: fixture('reference', '样本编号', '配送方式'),
    before: fixture('before', 'order_key', 'method'),
    after: fixture('after', '记录号', '履约')
  };
  assert.deepEqual(exampleRows(), original);
  const target = original.after.find(row => row.id === 'T-007');
  assert.equal(target.value, '配送');
  target.value = '自提';
  assert.deepEqual(exampleRows('fixed'), original);
  original.after = original.after.filter(row => row !== target);
  assert.deepEqual(exampleRows('missing'), original);
});

test('positional pairing matches 1/10 on each side and both matches use the wrong ID', () => {
  const run = inspectAlignment({ variant: 'original', mode: 'position' });
  assert.deepEqual([run.valid, run.missing, run.total, run.before, run.after], [true, 0, 10, 1, 1]);
  assert.deepEqual(run.rows.filter(r => r.before).map(r => [r.id, r.oldId]), [['T-007', 'T-004']]);
  assert.deepEqual(run.rows.filter(r => r.after).map(r => [r.id, r.newId]), [['T-008', 'T-007']]);
  assert.deepEqual(run.rows[0], {
    id: 'T-001', expected: '自提', oldId: 'T-010', oldValue: '配送', newId: 'T-010', newValue: '配送',
    before: false, after: false
  });
  assert.equal(inspectAlignment({ variant: 'fixed', mode: 'position' }).after, 0);
});

test('ID alignment matches 9/10 twice, fixes T-004 and introduces a T-007 error', () => {
  const run = inspectAlignment({ variant: 'original', mode: 'id' });
  assert.deepEqual([run.valid, run.missing, run.total, run.before, run.after], [true, 0, 10, 9, 9]);
  assert.deepEqual(run.rows.map(r => r.id), exampleRows().reference.map(r => r.id));
  assert.ok(run.rows.every(r => r.oldId === r.id && r.newId === r.id));
  assert.deepEqual(run.rows.filter(r => r.before !== r.after).map(r => [r.id, r.before, r.after]),
    [['T-004', false, true], ['T-007', true, false]]);
  const fixed = inspectAlignment({ variant: 'fixed', mode: 'id' });
  assert.deepEqual([fixed.before, fixed.after], [9, 10]);
  assert.ok(fixed.rows.every(r => r.after));
});

test('a missing ID stops both modes without partial scores or stale details', () => {
  for (const mode of ['id', 'position']) {
    assert.deepEqual(inspectAlignment({ variant: 'missing', mode }),
      { valid: false, missing: 1, total: 10, before: null, after: null, rows: [] });
  }
});

test('only the two fixed choices are accepted, with safe English errors and no input accessors', () => {
  const hostile = { toString() { throw Error('PRIVATE'); } };
  const safe = error => error instanceof TypeError && /^[A-Za-z ().,]+$/.test(error.message) && !error.message.includes('PRIVATE');
  for (const value of [null, false, 'PRIVATE', '原始', '', 1, [], hostile]) {
    assert.throws(() => exampleRows(value), safe);
    assert.throws(() => inspectAlignment({ variant: value, mode: 'id' }), safe);
  }
  for (const options of [
    null, undefined, [], {}, { mode: 'id' }, { variant: 'fixed' }, { variant: undefined, mode: 'id' },
    { variant: 'original', mode: 'PRIVATE' }, { variant: 'fixed', mode: 'id', rows: [] },
    { variant: 'original', get mode() { throw Error('PRIVATE'); } },
    Object.create({ variant: 'original', mode: 'id' })
  ]) assert.throws(() => inspectAlignment(options), safe);
});

test('calls are independent of earlier mutations and variant switches', () => {
  const files = exampleRows();
  const first = inspectAlignment({ mode: 'id', variant: 'original' });
  files.reference[0].value = 'changed';
  assert.equal(files.before.at(-1).value, '自提');
  assert.equal(files.after[1].value, '自提');
  files.before.length = 0;
  first.rows[0].id = 'changed';
  inspectAlignment({ mode: 'position', variant: 'missing' });
  assert.equal(exampleRows().before.length, 10);
  assert.equal(exampleRows().reference[0].value, '自提');
  assert.equal(inspectAlignment({ mode: 'id', variant: 'original' }).rows[0].id, 'T-001');
});
