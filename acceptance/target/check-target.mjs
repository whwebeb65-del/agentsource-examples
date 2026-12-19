// Read an existing AgentSource comparison.json from stdin. No original records needed.
// This check cannot establish the provenance of the report or identify the source model.
import { TextDecoder } from 'node:util';

function requireValid(ok) {
  if (!ok) throw new Error('invalid comparison');
}
const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const percent = (n, total) => (Math.floor(n * 10000 / total) / 100).toFixed(2) + '%';
const common = ['total', 'before', 'after', 'regressed', 'fixed', 'hidden'];

function validateScope(scope) {
  const { summary: s, checks, coverage } = scope;
  requireValid(integer(s.total, 10000) && s.total > 0);
  requireValid([...common, 'criticalRows'].every(k => integer(s[k], s.total)));
  requireValid(s.after === s.before + s.fixed - s.regressed && s.regressed <= s.before);
  requireValid(s.fixed <= s.total - s.before && s.hidden <= s.total - s.after - s.regressed);
  requireValid(s.criticalRows <= s.total - s.after);
  requireValid(Array.isArray(coverage) && coverage.length > 0 && coverage.length <= 20);
  requireValid(Array.isArray(checks) && checks.length <= 25);
  const rules = new Map(checks.map(c => [c.id, c]));
  requireValid(rules.size === checks.length);
  function check(id, n, direction, rate = false) {
    const c = rules.get(id);
    requireValid(typeof c.target === 'string' && c.target.startsWith(direction + ' '));
    const threshold = c.target.slice(2);
    const valid = rate ? /^(?:0|[1-9]\d{0,2})\.\d{2}%$/ : /^(?:0|[1-9]\d{0,4})$/;
    requireValid(valid.test(threshold));
    const limit = Number(threshold.replace(/[.%]/g, ''));
    requireValid(integer(limit, 10000));
    if (id === 'minRows' || id.startsWith('coverage')) requireValid(limit > 0);
    const actual = rate ? n + ' / ' + s.total + ' · ' + percent(n, s.total) : String(n);
    const passed = rate ? n * 10000 >= s.total * limit : direction === '≥' ? n >= limit : n <= limit;
    requireValid(c.actual === actual && c.passed === passed);
    rules.delete(id);
  }
  check('minRows', s.total, '≥');
  check('passRate', s.after, '≥', true);
  check('regressed', s.regressed, '≤');
  check('critical', s.criticalRows, '≤');
  if (rules.has('hidden')) check('hidden', s.hidden, '≤');
  const names = new Set();
  let errors = 0;
  coverage.forEach((c, i) => {
    requireValid(typeof c.name === 'string' && c.name.length > 0 && !names.has(c.name));
    names.add(c.name);
    requireValid(['present','blank','missing','nulls','errors'].every(k => integer(c[k], s.total)));
    requireValid(c.present + c.blank + c.missing + c.nulls === s.total && c.errors <= s.criticalRows);
    errors += c.errors;
    check('coverage' + i, c.present, '≥', true);
  });
  requireValid(errors >= s.criticalRows && !rules.size && scope.passed === checks.every(c => c.passed));
  // Ignore changing predictions when comparing the reference and policy across candidates.
  return [scope.alias, s.total, s.before, coverage.map(c => [c.name,c.present,c.blank,c.nulls,c.missing]),
    checks.map(c => [c.id,c.target])];
}

function verify(doc, expected) {
  const { target, candidates } = doc;
  requireValid(doc.version === '1.0' && target === expected);
  requireValid(Array.isArray(candidates) && candidates.length >= 2 && candidates.length <= 8);
  const seen = new Set();
  let baseline;
  for (const v of candidates) {
    requireValid(integer(v.index, candidates.length) && v.index > 0 && !seen.has(v.index));
    seen.add(v.index);
    requireValid(Array.isArray(v.groups) && v.groups.length > 0 && v.groups.length <= 50);
    requireValid(v.groups.every(g => typeof g.alias === 'string' && g.alias.trim().length > 0));
    requireValid(new Set(v.groups.map(g => g.alias)).size === v.groups.length);
    const snapshot = JSON.stringify([validateScope(v.overall), ...v.groups.map(validateScope)]);
    baseline ??= snapshot;
    requireValid(snapshot === baseline);
    // Critical fields can differ between overall and group policies.
    for (const key of common) {
      requireValid(v.groups.reduce((n, g) => n + g.summary[key], 0) === v.overall.summary[key]);
    }
    requireValid(v.passed === (v.overall.passed && v.groups.every(g => g.passed)));
  }
  const chosen = candidates.find(c => c.index === target);
  requireValid(chosen && doc.passed === chosen.passed);
  return doc.passed;
}

async function readReport() {
  const parts = [];
  let size = 0;
  for await (const part of process.stdin) {
    size += part.length;
    requireValid(size <= 16 * 1024 * 1024);
    parts.push(part);
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(parts)));
}
try {
  requireValid(process.argv.length === 3 && /^[1-8]$/.test(process.argv[2]));
  const target = Number(process.argv[2]);
  const pass = verify(await readReport(), target);
  console.log('Target ' + target + (pass ? ' passed.' : ' blocked.'));
  process.exitCode = pass ? 0 : 1;
} catch {
  console.error('Invalid comparison or target mismatch. Usage: node check-target.mjs 2 < comparison.json');
  process.exitCode = 2;
}
