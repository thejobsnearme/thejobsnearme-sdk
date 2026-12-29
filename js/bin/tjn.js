#!/usr/bin/env node
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { TheJobsNearMe } from '../index.js';

const HELP = `tjn - job search from TheJobsNearMe

  tjn countries
  tjn search <COUNTRY> [words] [--location "Austin, Texas"] [--work Hybrid|On-site] [--week] [--page N] [--json]
  tjn resume <details.json>
  tjn cover-letter <details.json>
  tjn keywords <resume.txt> <posting.txt>
  tjn export <details.json> [--format md|txt|html] [--out FILE]
  tjn job <id>                      full details for cz:, se: and fed: ids
  tjn locations <US|SE|DE> [words]
  tjn guides
  tjn guide <slug>
  tjn track list [--stage Saved|Applied|Interview|Archived]
  tjn track add <https url> <title> [--employer NAME]
  tjn track move <id> <stage>
  tjn track remove <id>
  tjn login <key>                   use your synced tracker (create a key at thejobsnearme.com/user)
  tjn logout

search also takes --source employer|official (official: US, SE, DE, CZ).
Without a key the tracker is a file on your computer: ~/.tjn-tracker.json, or set TJN_TRACKER.
With a key (tjn login or TJN_API_KEY) it is the tracker synced to your account.
It uses the same format as the file the website tracker downloads.

Docs: https://thejobsnearme.com/developers`;

function options(args) {
  const rest = [], opt = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--json') opt.json = true;
    else if (a === '--week') opt.listed = 'week';
    else if (['--location', '--work', '--page', '--source', '--format', '--out', '--stage', '--employer'].includes(a)) { if (args[i + 1] === undefined) throw new Error(`${a} needs a value`); opt[a.slice(2)] = args[++i]; }
    else if (a.startsWith('--')) throw new Error(`Unknown option ${a}`);
    else rest.push(a);
  }
  return { rest, opt };
}

const keyFile = () => join(homedir(), '.tjn-key');
const savedKey = () => process.env.TJN_API_KEY || (existsSync(keyFile()) ? readFileSync(keyFile(), 'utf8').trim() : undefined);

async function track(api, [action = 'list', ...rest], opt) {
  const file = process.env.TJN_TRACKER || join(homedir(), '.tjn-tracker.json');
  const synced = Boolean(api.apiKey);
  const tracker = !synced && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
  const own = synced ? {} : { tracker };
  const show = (rows) => { for (const r of rows) console.log(`${r.stage.padEnd(9)} ${r.title}${r.employer ? ` | ${r.employer}` : ''}\n  ${r.url}\n  id ${r.id}`); };
  if (action === 'list') {
    const d = await api.trackerList({ ...own, ...(opt.stage ? { stage: opt.stage } : {}) });
    if (!d.tracker.length) return console.log('No saved jobs.');
    return show(d.tracker);
  }
  let d;
  if (action === 'add' && rest.length >= 2) d = await api.trackerAdd({ ...own, url: rest[0], title: rest.slice(1).join(' '), ...(opt.employer ? { employer: opt.employer } : {}) });
  else if (action === 'move' && rest.length === 2) d = await api.trackerUpdate({ ...own, id: rest[0], stage: rest[1] });
  else if (action === 'remove' && rest.length === 1) d = await api.trackerRemove({ ...own, id: rest[0] });
  else throw new Error('Use: tjn track list | add <url> <title> | move <id> <stage> | remove <id>');
  if (synced) { console.log('Saved to your synced tracker'); return show(d.added ? [d.added] : d.tracker); }
  writeFileSync(file + '.tmp', JSON.stringify(d.tracker, null, 2) + '\n', { mode: 0o600 });
  renameSync(file + '.tmp', file);
  console.log(`Saved to ${file}`);
  show(d.added ? [d.added] : d.tracker);
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  if (!cmd || cmd === 'help' || cmd === '--help') return console.log(HELP);
  const { rest, opt } = options(args);
  if (cmd === 'login') {
    if (!rest[0]?.startsWith('tjnk_')) throw new Error('Use: tjn login <key> (create one at https://thejobsnearme.com/user)');
    rmSync(keyFile(), { force: true });
    writeFileSync(keyFile(), rest[0] + '\n', { mode: 0o600 });
    return console.log('Key saved. Track commands now use your synced tracker.');
  }
  if (cmd === 'logout') { rmSync(keyFile(), { force: true }); return console.log('Key removed from this computer.'); }
  const api = new TheJobsNearMe({ baseUrl: process.env.TJN_BASE_URL || undefined, apiKey: cmd === 'track' ? savedKey() : undefined });
  if (cmd === 'countries') {
    const d = await api.countries();
    if (opt.json) return console.log(JSON.stringify(d, null, 2));
    for (const c of d.countries) console.log(`${c.code}  ${String(c.jobs).padStart(6)}  ${c.name}`);
  } else if (cmd === 'search') {
    const [country, ...words] = rest;
    if (!country) throw new Error('search needs a country code, e.g. tjn search US nurse');
    const { json, ...filters } = opt;
    const d = await api.searchJobs({ country, query: words.join(' '), ...filters });
    if (json) return console.log(JSON.stringify(d, null, 2));
    console.log(`${d.total ?? d.jobs.length} jobs, page ${d.page}, checked ${d.checkedAt}`);
    if (d.attribution) console.log(d.attribution);
    for (const j of d.jobs) console.log(`\n${j.title}\n  ${j.employer ?? 'Employer not named'} | ${j.locations.join('; ')}\n  ${j.url}${j.id ? `\n  id ${j.id}` : ''}`);
  } else if (cmd === 'resume' || cmd === 'cover-letter') {
    if (!rest[0]) throw new Error(`${cmd} needs a JSON file`);
    const details = JSON.parse(readFileSync(rest[0], 'utf8'));
    const d = cmd === 'resume' ? await api.draftResume(details) : await api.draftCoverLetter(details);
    process.stdout.write(d.markdown ?? d.text);
  } else if (cmd === 'keywords') {
    if (rest.length !== 2) throw new Error('keywords needs a resume file and a posting file');
    const d = await api.matchKeywords({ resume: readFileSync(rest[0], 'utf8'), posting: readFileSync(rest[1], 'utf8') });
    console.log(`In your resume: ${d.matched.join(', ')}\nNot found: ${d.missing.join(', ')}\n${d.note}`);
  } else if (cmd === 'export') {
    if (!rest[0]) throw new Error('export needs a JSON file');
    const d = await api.exportResume({ ...JSON.parse(readFileSync(rest[0], 'utf8')), format: opt.format ?? 'md' });
    if (opt.out) { writeFileSync(opt.out, d.content, { flag: 'wx' }); console.log(`Wrote ${opt.out}`); }
    else process.stdout.write(d.content);
  } else if (cmd === 'job') {
    if (!rest[0]) throw new Error('job needs an id, e.g. cz: or se: or fed: from search');
    console.log(JSON.stringify(await api.getJob(rest[0]), null, 2));
  } else if (cmd === 'locations') {
    if (!rest[0]) throw new Error('locations needs US, SE or DE');
    const d = await api.findLocations(rest[0], rest.slice(1).join(' '));
    for (const l of d.locations) console.log(`${l.name}  (${l.kind})`);
    if (d.total > d.locations.length) console.log(`${d.total} matches, first ${d.locations.length} shown`);
  } else if (cmd === 'guides') {
    for (const g of (await api.listGuides()).guides) console.log(`${g.slug}\n  ${g.title}\n  ${g.url}`);
  } else if (cmd === 'guide') {
    if (!rest[0]) throw new Error('guide needs a slug from tjn guides');
    const g = await api.readGuide(rest[0]);
    console.log(`${g.title}\n\n${g.text}`);
  } else if (cmd === 'track') {
    await track(api, rest, opt);
  } else throw new Error(`Unknown command ${cmd}. Run tjn help`);
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
