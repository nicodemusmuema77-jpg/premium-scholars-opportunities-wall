import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function nairobiToday(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function prune(page, today = nairobiToday()) {
  const start = '<div class="grid">';
  const end = '</div><p class="empty" id="empty"';
  const first = page.indexOf(start);
  const last = page.indexOf(end, first + start.length);
  if (first < 0 || last < 0 || page.indexOf(start, first + 1) >= 0) {
    throw new Error('Wall card container changed');
  }
  const prefixEnd = first + start.length;
  const grid = page.slice(prefixEnd, last);
  const cards = /<article class="card"[^>]*>[\s\S]*?<\/article>/g;
  const matches = [...grid.matchAll(cards)];
  if ((grid.match(/<article\b/g) || []).length !== matches.length) {
    throw new Error('Wall card markup changed');
  }
  let removed = 0;
  const current = grid.replace(cards, card => {
    const deadline = card.match(/\bdata-deadline="([^"]+)"/)?.[1];
    if (!deadline) throw new Error('Wall card deadline missing');
    if (deadline === 'rolling') return card;
    const parsed = new Date(`${deadline}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || Number.isNaN(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== deadline) throw new Error('Wall card deadline invalid');
    if (deadline >= today) return card;
    removed++;
    return '';
  });
  return { page: page.slice(0, prefixEnd) + current + page.slice(last), removed };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { page, removed } = prune(readFileSync('index.html', 'utf8'));
    if (removed) writeFileSync('index.html', page);
    console.log(JSON.stringify({ event: 'wall_expiry', removed }));
  } catch {
    console.error(JSON.stringify({ event: 'wall_expiry', state: 'failed' }));
    process.exitCode = 1;
  }
}
