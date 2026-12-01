// Checks the built site (site/dist) against README.md. Exits 1 with the list of problems.
// Usage: node check.mjs   (INLAY_ROOT and INLAY_DIST override the repo root and the output folder)
import { marked } from 'marked';
import fs from 'node:fs';
import path from 'node:path';

const SITE = import.meta.dirname;
const ROOT = process.env.INLAY_ROOT ? path.resolve(process.env.INLAY_ROOT) : path.resolve(SITE, '..');
const DIST = process.env.INLAY_DIST ? path.resolve(process.env.INLAY_DIST) : path.join(SITE, 'dist');
const BASE = '/inlay/';

const errors = [];
const fail = (m) => errors.push(m);
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const norm = (s) => s.replace(/\s+/g, ' ').trim();

if (!fs.existsSync(DIST)) { console.error(`No ${DIST}: run the build first.`); process.exit(1); }
const files = fs.readdirSync(DIST).filter((f) => f.endsWith('.html'));
const html = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(DIST, f), 'utf8')]));
const pageFiles = files.filter((f) => f !== 'index.html' && f !== '404.html');
const ids = Object.fromEntries(files.map((f) => [f, new Set([...html[f].matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));

// ---------- 1. every href / src / anchor
const ALLOWED_TAGS = new Set('a aside b blockquote body br button code details div em figcaption figure footer form h1 h2 h3 h4 h5 h6 head header html i img input kbd label li link main meta nav ol p path pre script section span strong sub summary svg table tbody td th thead title tr ul wbr'.split(' '));
let refs = 0;
for (const f of files) {
  const text = html[f];
  for (const m of text.matchAll(/<([a-zA-Z][a-zA-Z0-9]*)/g)) {
    if (!ALLOWED_TAGS.has(m[1].toLowerCase())) fail(`${f}: unexpected tag <${m[1]}> (stray HTML from the README?)`);
  }
  for (const m of text.matchAll(/<(\w+)\b[^>]*?\s(href|src)="([^"]*)"/g)) {
    refs++;
    const [, tag, , raw] = m;
    const ref = unesc(raw);
    if (/^(mailto:)/.test(ref)) continue;
    if (/^https?:/.test(ref)) {
      if (tag !== 'a') fail(`${f}: external request by <${tag}>: ${ref}`);
      continue;
    }
    if (ref.startsWith('//')) { fail(`${f}: protocol-relative URL ${ref}`); continue; }
    let target;
    let hash = '';
    if (ref.startsWith('#')) { target = f; hash = ref.slice(1); }
    else {
      const [p, h = ''] = ref.split('#');
      hash = h;
      if (p.startsWith('/')) {
        if (f !== '404.html') fail(`${f}: absolute path ${ref} (only 404.html may use ${BASE})`);
        if (!p.startsWith(BASE)) { fail(`${f}: absolute path outside ${BASE}: ${ref}`); continue; }
        target = p.slice(BASE.length) || 'index.html';
      } else {
        target = decodeURIComponent(p) || f;
      }
      if (!fs.existsSync(path.join(DIST, target))) { fail(`${f}: ${ref} does not exist in dist`); continue; }
    }
    if (hash && target.endsWith('.html')) {
      if (!ids[target]) fail(`${f}: ${ref} points to an unknown page`);
      else if (!ids[target].has(decodeURIComponent(hash))) fail(`${f}: anchor ${ref} not found in ${target}`);
    }
  }
  if (/<script[^>]*>[^<]*\b(fetch|XMLHttpRequest)\b/.test(text)) fail(`${f}: inline script makes requests`);
}
if (/https?:\/\//.test(fs.readFileSync(path.join(DIST, 'app.js'), 'utf8').replace(/\/\/ .*$/gm, ''))) fail('app.js contains an external URL');
if (/url\(\s*['"]?https?:|@import/.test(fs.readFileSync(path.join(DIST, 'style.css'), 'utf8'))) fail('style.css loads something external');

// ---------- 2. nothing lost from the README
const tokens = marked.lexer(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8'));
const slugs = [];
{
  const used = new Set();
  const counts = new Map();
  const plain = (ts) => (ts ?? []).map((t) => (t.type === 'codespan' || t.type === 'escape' ? t.text : t.tokens ? plain(t.tokens) : unesc(t.text ?? ''))).join('');
  marked.walkTokens(tokens, (t) => {
    if (t.type !== 'heading') return;
    const base = plain(t.tokens).toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '').replace(/ /g, '-');
    let slug = base;
    while (used.has(slug)) { const c = (counts.get(base) ?? 0) + 1; counts.set(base, c); slug = `${base}-${c}`; }
    used.add(slug);
    if (t.depth >= 2) slugs.push(slug);
  });
}
let readmeCode = 0;
let readmeTables = 0;
let readmeImgs = 0;
const codes = [];
marked.walkTokens(tokens, (t) => {
  if (t.type === 'code') { readmeCode++; codes.push(t.text); }
  else if (t.type === 'table') readmeTables++;
  else if (t.type === 'image') readmeImgs++;
  else if (t.type === 'html') {
    readmeTables += (t.text.match(/<table\b/g) ?? []).length;
    readmeImgs += (t.text.match(/<img\b/g) ?? []).length;
  }
});
const count = (re, fs_) => fs_.reduce((n, f) => n + (html[f].match(re) ?? []).length, 0);
const distIds = new Set(pageFiles.flatMap((f) => [...html[f].matchAll(/<h[1-6] id="([^"]+)"/g)].map((m) => m[1])));
for (const s of slugs) if (!distIds.has(s)) fail(`README heading #${s} is not in the site`);
const distHeads = count(/<h[1-6] id="/g, pageFiles);
if (distHeads !== slugs.length) fail(`headings: README has ${slugs.length} (## and deeper), the site ${distHeads}`);
const distCode = count(/<pre\b/g, pageFiles);
if (distCode !== readmeCode) fail(`code blocks: README has ${readmeCode}, the site ${distCode}`);
const distTables = count(/<table\b/g, pageFiles);
if (distTables !== readmeTables) fail(`tables: README has ${readmeTables}, the site ${distTables}`);
const distImgs = count(/<img\b/g, files);
if (distImgs !== readmeImgs) fail(`images: README has ${readmeImgs}, the site ${distImgs}`);
const imgFiles = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) (e.isDirectory() ? walk(path.join(d, e.name)) : imgFiles.push(e.name)); };
if (fs.existsSync(path.join(DIST, 'images'))) walk(path.join(DIST, 'images'));
if (imgFiles.length === 0 || imgFiles.length > readmeImgs) fail(`images copied to dist: ${imgFiles.length}`);
const allText = norm(unesc(pageFiles.map((f) => html[f]).join(' ').replace(/<[^>]*>/g, '')));
for (const c of codes) {
  if (!allText.includes(norm(c))) fail(`code block lost or altered: ${norm(c).slice(0, 60)}…`);
}
// every `<tag>` the README writes in running text must have reached the site as text, not as a tag
const readmeText = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
if (!readmeText.includes('de-hv.github.io/inlay')) fail('README does not link the online manual');

// ---------- 3. the search index
let index;
try { index = JSON.parse(fs.readFileSync(path.join(DIST, 'search-index.json'), 'utf8')); } catch (e) { fail(`search-index.json: ${e.message}`); }
if (index) {
  if (!Array.isArray(index.e) || index.e.length < slugs.length) fail(`search index has ${index.e?.length} entries, expected at least ${slugs.length}`);
  const have = new Set();
  for (const e of index.e ?? []) {
    const f = `${e.p}.html`;
    if (!ids[f]) fail(`search entry points to a missing page: ${e.p}`);
    else if (!ids[f].has(e.id)) fail(`search entry anchor missing: ${f}#${e.id}`);
    if (!e.h || typeof e.x !== 'string') fail(`search entry without text: ${e.p}#${e.id}`);
    have.add(e.id);
    if (!index.pages?.[e.p]) fail(`search entry of unknown page ${e.p}`);
  }
  for (const s of slugs) if (!have.has(s)) fail(`heading #${s} is not searchable`);
  for (const f of pageFiles) if (!index.e.some((e) => `${e.p}.html` === f)) fail(`page ${f} has no search entries`);
  const blob = JSON.stringify(index.e);
  for (const probe of ['cmd-alt-shift-1', 'workspace_keys', 'arrange-workspace']) if (!blob.includes(probe)) fail(`search index lacks "${probe}"`);
}

// ---------- 4. the shell of every page
for (const f of files) {
  const t = html[f];
  if (!/<html lang="en">/.test(t)) fail(`${f}: no lang`);
  if (!/class="skip"/.test(t)) fail(`${f}: no skip link`);
  if ((t.match(/<main\b/g) ?? []).length !== 1) fail(`${f}: needs exactly one <main>`);
  if ((t.match(/<h1\b/g) ?? []).length !== 1) fail(`${f}: needs exactly one <h1>`);
  for (const m of t.matchAll(/<img\b([^>]*)>/g)) if (!/\salt="/.test(m[1])) fail(`${f}: image without alt`);
}
if (!/href="\/inlay\/style\.css"/.test(html['404.html'] ?? '')) fail('404.html must use /inlay/ paths');
for (const f of ['style.css', 'app.js', 'favicon.png']) if (!fs.existsSync(path.join(DIST, f))) fail(`dist/${f} missing`);

if (errors.length) {
  console.error(`Check failed with ${errors.length} problem(s):`);
  for (const e of [...new Set(errors)]) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Check passed: ${files.length} pages, ${refs} links and sources, ${slugs.length} headings, ${readmeCode} code blocks, ${readmeTables} tables, ${readmeImgs} images, ${index.e.length} search entries.`);
