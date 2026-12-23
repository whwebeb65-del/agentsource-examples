// Reproduce the 100-row example from the free offline trial.
// No external input, file access, network connection or package installation.
import { pathToFileURL } from 'node:url';

export function sampleOrders() {
  const reference = Array.from({ length: 100 }, (_, index) => ({
    id: 'T-' + String(index + 1).padStart(3, '0'),
    value: index % 2 ? '配送' : '自提'
  }));
  const before = reference.map(({ id, value }) => ({
    id, value: id === 'T-004' ? '自提' : value
  })).reverse();
  const after = reference.map(({ id, value }) => ({
    id, value: ['T-007', 'T-053'].includes(id) ? '配送' : value
  })).sort((a,b) => Number(a.id.at(-1)) - Number(b.id.at(-1)));
  return { reference, before, after };
}

export function samplingDemo() {
  const { reference, before, after } = sampleOrders();
  const earlier = new Map(before.map(row => [row.id, row.value]));
  const later = new Map(after.map(row => [row.id, row.value]));
  const checks = reference.map(({ id, value }) => ({
    id, before: earlier.get(id) === value, after: later.get(id) === value
  }));
  function compare(rows) {
    return {
      total: rows.length,
      oldCorrect: rows.filter(r => r.before).length,
      newCorrect: rows.filter(r => r.after).length,
      fixed: rows.filter(r => !r.before && r.after).map(r => r.id),
      regressed: rows.filter(r => r.before && !r.after).map(r => r.id)
    };
  }
  const firstTen = compare(checks.slice(0, 10));
  const all = compare(checks);
  const missed = all.regressed.filter(id => !firstTen.regressed.includes(id));
  return { firstTen, all, missed };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 2) {
    console.error('This example takes no input. Run node acceptance/three-tables/sampling-demo.mjs');
    process.exitCode = 2;
  } else {
    console.log(JSON.stringify(samplingDemo(), null, 2));
  }
}
