// Synthetic fixtures only. alignment.test.mjs checks each file's original order
// and values against the public CSVs in acceptance/three-tables/.
export function exampleRows(variant = 'original') {
  if (!['original', 'fixed', 'missing'].includes(variant)) {
    throw new TypeError('Choose the original, fixed or missing example.');
  }
  const reference = Array.from({ length: 10 }, (_, i) => ({
    id: 'T-' + String(i + 1).padStart(3, '0'),
    value: i % 2 === 0 ? '自提' : '配送'
  }));
  const before = reference.map(({ id, value }) => ({
    id, value: id === 'T-004' ? '自提' : value
  })).reverse();
  const after = [reference.at(-1), ...reference.slice(0, -1)]
    .filter(({ id }) => variant !== 'missing' || id !== 'T-007')
    .map(({ id, value }) => ({
      id, value: variant === 'original' && id === 'T-007' ? '配送' : value
    }));
  return { reference, before, after };
}

export function inspectAlignment(options) {
  const invalid = () => new TypeError('Select an example variant and a comparison mode (position or id).');
  if (!options || typeof options !== 'object' || Array.isArray(options) || Reflect.ownKeys(options).length !== 2) {
    throw invalid();
  }
  const variant = Object.getOwnPropertyDescriptor(options, 'variant')?.value;
  const mode = Object.getOwnPropertyDescriptor(options, 'mode')?.value;
  if (typeof variant !== 'string' || (mode !== 'position' && mode !== 'id')) throw invalid();
  const { reference, before, after } = exampleRows(variant);
  const total = reference.length;
  const oldById = new Map(before.map(row => [row.id, row]));
  const newById = new Map(after.map(row => [row.id, row]));
  const missing = reference.filter(({ id }) => !oldById.has(id) || !newById.has(id)).length;
  if (missing) return { valid: false, missing, total, before: null, after: null, rows: [] };

  // Position mode deliberately pairs different orders to illustrate the trap.
  const rows = reference.map(({ id, value: expected }, i) => {
    const old = mode === 'position' ? before[i] : oldById.get(id);
    const next = mode === 'position' ? after[i] : newById.get(id);
    return {
      id, expected, oldId: old.id, oldValue: old.value, newId: next.id, newValue: next.value,
      before: old.value === expected, after: next.value === expected
    };
  });
  return {
    valid: true, missing: 0, total,
    before: rows.filter(row => row.before).length,
    after: rows.filter(row => row.after).length,
    rows
  };
}
