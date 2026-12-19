// Run from the repository root with Node.js 22+.
// Shape checks alone cannot establish whether a payment happened.
import assert from 'node:assert/strict';

function orderIssues(order) {
  if (order === null || typeof order !== 'object' || Array.isArray(order)) {
    return ['expected an order object'];
  }

  const issues = [];
  const fields = {id: 'string', paid: 'boolean', amount: 'number'};
  for (const [key, type] of Object.entries(fields)) {
    if (!Object.hasOwn(order, key)) {
      issues.push(`missing ${key}`);
    } else if (typeof order[key] !== type) {
      issues.push(`${key} must be a ${type}`);
    } else if (key === 'amount' && !Number.isFinite(order.amount)) {
      issues.push('amount must be finite');
    }
  }
  for (const key of Object.keys(order)) {
    if (!Object.hasOwn(fields, key)) issues.push(`unexpected ${key}`);
  }
  return issues;
}

const bad = JSON.parse('{"paid":"false","amount":39,"note":"待核"}');
const good = JSON.parse('{"id":"0012","paid":false,"amount":39}');

// A nonempty string is truthy, even when it spells "false".
assert.equal(Boolean(bad.paid), true);
console.log('Boolean("false") =', Boolean(bad.paid));

const issues = orderIssues(bad);
assert.deepEqual(issues, ['missing id', 'paid must be a boolean', 'unexpected note']);
console.log('Rejected |', issues.join(' | '));

assert.deepEqual(orderIssues(good), []);
assert.equal(good.id, '0012');
assert.equal(good.paid, false);
console.log('Shape OK |', JSON.stringify(good));
