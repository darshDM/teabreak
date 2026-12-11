#!/usr/bin/env node
// Print the ticket backlog from docs/tickets/*.md frontmatter.
//   npm run backlog                 all tickets grouped by status
//   npm run backlog -- --ready      todo tickets whose dependencies are all done
//   npm run backlog -- --zone park  filter by zone (or --type person|object|core|zone)
//   npm run backlog -- --json
import fs from 'node:fs';
import path from 'node:path';

const dir = 'docs/tickets';
const args = process.argv.slice(2);
const opt = (k) => {
  const i = args.indexOf('--' + k);
  return i >= 0 ? args[i + 1] : null;
};

function parse(file) {
  const txt = fs.readFileSync(path.join(dir, file), 'utf8');
  const m = /^---\n([\s\S]*?)\n---/.exec(txt);
  if (!m) throw new Error(`${file}: missing --- frontmatter ---`);
  const fm = { file };
  for (const line of m[1].split('\n')) {
    const k = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (!k) continue;
    let v = k[2].trim();
    if (v.startsWith('['))
      v = v
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    fm[k[1]] = v;
  }
  return fm;
}

const all = fs
  .readdirSync(dir)
  .filter((f) => /^T\d+-.*\.md$/.test(f))
  .sort()
  .map(parse);
const byId = Object.fromEntries(all.map((t) => [t.id, t]));
const problems = [];
for (const t of all) {
  for (const k of ['id', 'title', 'type', 'zone', 'status'])
    if (!t[k]) problems.push(`${t.file}: missing ${k}`);
  for (const d of t.depends || []) if (!byId[d]) problems.push(`${t.file}: depends on unknown ${d}`);
}
const ready = (t) =>
  t.status === 'todo' && (t.depends || []).every((d) => byId[d] && byId[d].status === 'done');

let list = all;
if (args.includes('--ready')) list = list.filter(ready);
if (opt('zone')) list = list.filter((t) => t.zone === opt('zone'));
if (opt('type')) list = list.filter((t) => t.type === opt('type'));

if (args.includes('--json')) {
  console.log(JSON.stringify(list, null, 2));
} else {
  const order = ['doing', 'todo', 'blocked', 'done'];
  for (const st of order) {
    const rows = list.filter((t) => t.status === st);
    if (!rows.length) continue;
    console.log(`\n${st.toUpperCase()} (${rows.length})`);
    for (const t of rows)
      console.log(
        `  ${t.id.padEnd(4)} ${t.type.padEnd(7)} ${t.zone.padEnd(9)} ${t.title}` +
          (t.depends && t.depends.length ? `  ← ${t.depends.join(', ')}` : '') +
          (st === 'todo' && ready(t) ? '  [ready]' : ''),
      );
  }
  const done = all.filter((t) => t.status === 'done').length;
  console.log(`\n${done}/${all.length} done`);
}
if (problems.length) {
  console.error('\nProblems:\n  ' + problems.join('\n  '));
  process.exit(1);
}
