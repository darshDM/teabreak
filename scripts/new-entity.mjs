#!/usr/bin/env node
// Scaffold a new entity file (and its ticket if missing).
//   npm run new-entity -- water-cooler --kind object --zone office --anchor office.f1.pantry.cooler [--ticket T20] [--name "Water cooler"]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith('--'));
const opt = (k, d) => {
  const i = args.indexOf('--' + k);
  return i >= 0 ? args[i + 1] : d;
};
const die = (m) => {
  console.error('new-entity: ' + m);
  process.exit(1);
};
if (!id || !/^[a-z][a-z0-9-]*$/.test(id))
  die(
    'give a kebab-case id, e.g. npm run new-entity -- water-cooler --kind object --zone office --anchor office.f1.pantry.cooler',
  );
const kind = opt('kind', 'object');
if (kind !== 'object' && kind !== 'person') die('--kind must be object or person');
const zone = opt('zone', 'office');
const anchor = opt('anchor', `${zone}.TODO`);
const name = opt(
  'name',
  id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()),
);
const dir = path.join('src/entities', kind === 'person' ? 'people' : 'objects');
const file = path.join(dir, id + '.js');
if (fs.existsSync(file)) die(`${file} already exists`);

// ticket: reuse the one whose frontmatter says entity: <id>, else create the next number
const tdir = 'docs/tickets';
const tickets = fs.readdirSync(tdir).filter((f) => /^T\d+-.*\.md$/.test(f));
let ticket = opt('ticket');
const owned = tickets.find((f) => fs.readFileSync(path.join(tdir, f), 'utf8').includes(`\nentity: ${id}\n`));
if (!ticket && owned) ticket = owned.split('-')[0];
if (!ticket) {
  const n = Math.max(0, ...tickets.map((f) => +f.slice(1).split('-')[0])) + 1;
  ticket = 'T' + String(n).padStart(2, '0');
  const tpl = fs.readFileSync(path.join(tdir, '_TEMPLATE.md'), 'utf8');
  const body = tpl
    .replace(/__ID__/g, ticket)
    .replace(/__TITLE__/g, name)
    .replace(/__TYPE__/g, kind)
    .replace(/__ZONE__/g, zone)
    .replace(/__ENTITY__/g, id)
    .replace(/__ANCHOR__/g, anchor)
    .replace(/__FILE__/g, file);
  fs.writeFileSync(path.join(tdir, `${ticket}-${id}.md`), body);
  console.log(`created ${tdir}/${ticket}-${id}.md`);
}

const src = fs
  .readFileSync(`src/entities/_template-${kind}.js`, 'utf8')
  .replace(/__ID__/g, id)
  .replace(/__NAME__/g, name)
  .replace(/__ZONE__/g, zone)
  .replace(/__ANCHOR__/g, anchor)
  .replace(/__TICKET__/g, ticket);
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(file, src);
console.log(`created ${file}`);
console.log(`next: npm run dev, open http://localhost:5173/sandbox.html?e=${id}`);
if (anchor.endsWith('.TODO'))
  console.log(`note: pick a real anchor (docs/CITY_PLAN.md) or add one to the zone file`);
