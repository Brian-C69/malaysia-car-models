// Writes icons/svg/<body-type>.svg (painted with currentColor) and icons/preview.html from icons/car-icons.js.
//   node scripts/build-icons.mjs
import fs from 'node:fs';
import { carSvg, BODY_TYPES } from '../icons/car-icons.js';

const dir = new URL('../icons/svg/', import.meta.url);
fs.mkdirSync(dir, { recursive: true });
for (const type of BODY_TYPES) {
    fs.writeFileSync(new URL(`${type.toLowerCase()}.svg`, dir), carSvg(type, 'currentColor', { title: type }) + '\n');
}
const colours = JSON.parse(fs.readFileSync(new URL('../data/colours.json', import.meta.url), 'utf8'));
const rows = BODY_TYPES.map((t) => `<tr><th>${t}</th>${colours.map((c) => `<td>${carSvg(t, c.jpj)}</td>`).join('')}</tr>`).join('\n');
fs.writeFileSync(new URL('../icons/preview.html', import.meta.url), `<!doctype html><meta charset="utf-8"><title>Car icons</title>
<style>body{font:13px system-ui;margin:16px}td{width:110px;padding:4px}th{text-align:left;padding-right:12px}thead th{font-weight:normal;color:#666}</style>
<table><thead><tr><th></th>${colours.map((c) => `<th>${c.name}</th>`).join('')}</tr></thead>
${rows}
</table>
`);
console.log(`${BODY_TYPES.length} SVGs and preview.html written`);
