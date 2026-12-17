/* global console, URL */
// Saves the current list of issues and pull requests to src/data/contributions.json. The Open source page shows
// it straight away, and keeps it if GitHub doesn't answer. Needs Node 22.18 or newer. Run: npm run contributions
import { writeFileSync } from 'node:fs';
import { fetchContributions } from '../src/lib/contributions.ts';

const items = await fetchContributions();
const saved = new Date().toISOString().slice(0, 10);
writeFileSync(new URL('../src/data/contributions.json', import.meta.url), `${JSON.stringify({ saved, items }, null, 2)}\n`);
console.log(`${items.length} issues and pull requests saved.`);
