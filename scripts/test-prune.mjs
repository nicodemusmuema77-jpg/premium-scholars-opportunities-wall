import assert from 'node:assert/strict';
import { prune } from './prune-expired.mjs';

const wrap = cards => `<header>Keep this</header><div class="grid">${cards}</div><p class="empty" id="empty" hidden>Empty</p>`;
const card = deadline => `<article class="card" data-deadline="${deadline}"><h2>Keep markup</h2></article>`;
const input = wrap(card('2026-12-18') + card('2026-12-19') + card('2027-01-01') + card('rolling'));
const result = prune(input, '2026-12-19');
assert.equal(result.removed, 1);
assert.equal(result.page, wrap(card('2026-12-19') + card('2027-01-01') + card('rolling')));
assert.deepEqual(prune(result.page, '2026-12-19'), { page: result.page, removed: 0 });
assert.throws(() => prune(wrap('<article class="card"></article>'), '2026-12-19'));
assert.throws(() => prune(wrap(card('2026-02-30')), '2026-12-19'));
assert.throws(() => prune('<article class="card" data-deadline="2026-12-18"></article>', '2026-12-19'));
console.log('Wall expiry checks passed');
