// Builds the manual website (site/dist) from README.md. README.md is the only source of the text.
// Usage: node build.mjs   (INLAY_ROOT and INLAY_DIST override the repo root and the output folder)
import { marked } from 'marked';
import fs from 'node:fs';
import path from 'node:path';

const SITE = import.meta.dirname;
const ROOT = process.env.INLAY_ROOT ? path.resolve(process.env.INLAY_ROOT) : path.resolve(SITE, '..');
const DIST = process.env.INLAY_DIST ? path.resolve(process.env.INLAY_DIST) : path.join(SITE, 'dist');
const REPO = 'https://github.com/de-hv/inlay';
const SITE_NAME = 'Inlay manual';

// ---------------------------------------------------------------- the map: README `##` -> pages and groups
const GROUPS = [
  { name: 'Start', pages: [
    { slug: 'installation', label: 'Installation', title: 'Installation', sections: ['Requirements', 'Installation'] },
    { slug: 'first-steps', label: 'First steps', sections: ['First steps'] },
    { slug: 'keyboard-shortcuts', label: 'Keyboard shortcuts', sections: ['Keyboard shortcuts'] },
  ] },
  { name: 'Using it', pages: [
    { slug: 'tiling', label: 'Tiling', sections: ['Tiling'] },
    { slug: 'gaps', label: 'Gaps', sections: ['Gaps'] },
    { slug: 'moving-windows', label: 'Moving windows', sections: ['Moving the focus and the windows: `focus`, `swap` and `move`'] },
    { slug: 'animations', label: 'Animations', sections: ['Animations'] },
  ] },
  { name: 'Configuring', pages: [
    { slug: 'configuration', label: 'Configuration', sections: ['Configuration'] },
    { slug: 'menu-bar', label: 'Menu bar', sections: ['Menu bar'] },
    { slug: 'themes', label: 'Themes', sections: ['Themes'] },
    { slug: 'window-borders', label: 'Window borders', sections: ['Window borders'] },
  ] },
  { name: 'Reference', pages: [
    { slug: 'cli', label: 'The CLI', sections: ['The CLI'] },
    { slug: 'troubleshooting', label: 'Troubleshooting', sections: ['Troubleshooting'] },
    { slug: 'uninstallation', label: 'Uninstallation', sections: ['Uninstallation'] },
    { slug: 'upgrading', label: 'Upgrading', sections: ['Upgrading from an older version'] },
  ] },
  { name: 'Project', minor: true, pages: [
    { slug: 'project-status', label: 'Project status', sections: ['Project status'] },
    { slug: 'development', label: 'Development', sections: ['Development'] },
    { slug: 'attribution', label: 'Attribution and license', sections: ['Attribution and license'] },
  ] },
];

// Rows of the README shortcut tables that the home page shows (matched by their first key).
const ESSENTIAL = ['cmd-alt-1', 'cmd-alt-shift-1', 'cmd-alt-←', 'cmd-alt-shift-←', 'cmd-alt-enter', 'cmd-alt-shift-f'];
const WAYS = [
  { title: 'New to tiling', text: 'Install, allow Accessibility, tile your first two windows.', link: 'First steps', href: 'first-steps.html#first-steps' },
  { title: 'You know what you want', text: 'Every key, command and value, with its default.', link: 'Configuration reference', href: 'configuration.html#config-keys' },
];
// The room plan of the home page: grid-area of each of the six mats, and the one that starts focused.
const ROOM = ['1/1/5/2', '1/2/3/3', '3/2/5/3', '5/1/6/3', '6/1/7/2', '6/2/7/3'];
const ROOM_START = 1;

// ---------------------------------------------------------------- helpers
const errors = [];
const fail = (msg) => errors.push(msg);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const read = (p) => fs.readFileSync(p, 'utf8');

function plain(tokens) {
  return (tokens ?? []).map((t) => {
    if (t.type === 'codespan' || t.type === 'escape') return t.text;
    if (t.type === 'html') return t.text.replace(/<[^>]*>/g, '');
    if (t.tokens) return plain(t.tokens);
    return unesc(t.text ?? t.raw ?? '');
  }).join('');
}

function makeSlugger() {
  const used = new Set();
  const counts = new Map();
  return (text) => {
    const base = text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '').replace(/ /g, '-');
    let slug = base;
    while (used.has(slug)) {
      const c = (counts.get(base) ?? 0) + 1;
      counts.set(base, c);
      slug = `${base}-${c}`;
    }
    used.add(slug);
    return slug;
  };
}

function imageSize(file) {
  const b = fs.readFileSync(file);
  if (b.slice(1, 4).toString() === 'PNG') return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.slice(0, 3).toString() === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
  return null;
}

// ---------------------------------------------------------------- read README
const README = path.join(ROOT, 'README.md');
const VERSION = read(path.join(ROOT, 'VERSION')).trim();
const tokens = marked.lexer(read(README));

const slugger = makeSlugger();
const allSlugs = new Set();
marked.walkTokens(tokens, (t) => {
  if (t.type === 'heading') {
    t.slug = slugger(plain(t.tokens));
    allSlugs.add(t.slug);
  }
});

// split by `##`, fence-aware because the lexer already knows the code blocks
const intro = [];
const sections = [];
for (const t of tokens) {
  if (t.type === 'heading' && t.depth === 2) sections.push({ text: t.text.trim(), head: t, tokens: [t] });
  else if (sections.length) sections.at(-1).tokens.push(t);
  else intro.push(t);
}
const seenTitles = new Set();
for (const s of sections) {
  if (seenTitles.has(s.text)) fail(`duplicated README section: ## ${s.text}`);
  seenTitles.add(s.text);
}
const mapped = new Set(GROUPS.flatMap((g) => g.pages.flatMap((p) => p.sections)));
for (const s of sections) if (!mapped.has(s.text)) fail(`README section not mapped to a page: ## ${s.text}`);
for (const m of mapped) if (!seenTitles.has(m)) fail(`mapped section missing from README: ## ${m}`);

const pages = [];
for (const g of GROUPS) {
  for (const p of g.pages) {
    const secs = p.sections.map((n) => sections.find((s) => s.text === n)).filter(Boolean);
    pages.push({ ...p, group: g, secs, merged: p.sections.length > 1 });
  }
}
const anchorPage = {};
for (const p of pages) {
  for (const s of p.secs) marked.walkTokens(s.tokens, (t) => { if (t.type === 'heading') anchorPage[t.slug] = p.slug; });
}

// every `(#anchor)` of the README must resolve
marked.walkTokens(tokens, (t) => {
  if (t.type === 'link' && t.href.startsWith('#') && !allSlugs.has(decodeURIComponent(t.href.slice(1)))) fail(`unresolvable anchor: ${t.href}`);
});

// ---------------------------------------------------------------- rendering state and renderer
const usedImages = new Set();
const ctx = { slug: 'index', toc: [], stack: [], merged: false };

function useImage(src) {
  const rel = src.replace(/^\.\//, '');
  if (!rel.startsWith('docs/images/')) { fail(`image outside docs/images: ${src}`); return null; }
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) { fail(`missing image: ${src}`); return null; }
  usedImages.add(rel.slice('docs/images/'.length));
  return { path: 'images/' + rel.slice('docs/images/'.length), size: imageSize(file) };
}

function imgTag(attrs) {
  const get = (n) => (attrs.match(new RegExp(`\\b${n}="([^"]*)"`)) ?? [])[1];
  const img = useImage(get('src') ?? '');
  if (!img) return '';
  let dims = '';
  if (img.size) {
    const w = Number(get('width')) || img.size.w;
    dims = ` width="${w}" height="${Math.round((w * img.size.h) / img.size.w)}"`;
  }
  return `<img src="${esc(img.path)}" alt="${get('alt') ?? ''}"${dims} loading="lazy" decoding="async">`;
}

function resolveHref(href) {
  if (href.startsWith('#')) {
    const slug = decodeURIComponent(href.slice(1));
    const page = anchorPage[slug];
    if (!page) { fail(`unresolvable anchor: ${href} (page ${ctx.slug})`); return href; }
    return page === ctx.slug ? `#${slug}` : `${page}.html#${slug}`;
  }
  if (/^(https?:|mailto:)/.test(href)) return href;
  const [p0, hash] = href.split('#');
  const rel = p0.replace(/^\.\//, '');
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) { fail(`link to a missing repo file: ${href}`); return href; }
  const kind = fs.statSync(file).isDirectory() ? 'tree' : 'blob';
  return `${REPO}/${kind}/main/${rel}${hash ? '#' + hash : ''}`;
}

const SYM = { cmd: '⌘', alt: '⌥', shift: '⇧', ctrl: '⌃' };
function kbd(raw) {
  const m = raw.match(/^((?:(?:cmd|alt|shift|ctrl)-)+)(.+)$/);
  const mods = m ? m[1].split('-').filter(Boolean) : [];
  const key = m ? m[2] : raw;
  const label = key.length === 1 ? key.toUpperCase() : key;
  const sym = mods.map((x) => SYM[x]).join('');
  return `<kbd title="${esc(raw)}"><span class="sym" aria-hidden="true">${esc(sym ? `${sym} ${label}` : label)}</span><span class="raw">${esc(raw)}</span></kbd>`;
}

function shortcutCell(parser, cell) {
  return cell.tokens.map((t) => (t.type === 'codespan' ? kbd(t.text) : parser.parseInline([t]))).join('');
}

const LUA_KW = new Set('and break do else elseif end false for function goto if in local nil not or repeat return then true until while'.split(' '));
function highlightLua(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  const put = (cls, text) => { out += cls ? `<span class="${cls}">${esc(text)}</span>` : esc(text); };
  while (i < n) {
    const c = src[i];
    const rest = src.slice(i, i + 64);
    if (c === '-' && src[i + 1] === '-') {
      const long = /^--\[(=*)\[/.exec(rest);
      let end;
      if (long) {
        const close = `]${long[1]}]`;
        const at = src.indexOf(close, i);
        end = at < 0 ? n : at + close.length;
      } else {
        end = src.indexOf('\n', i);
        if (end < 0) end = n;
      }
      put('c', src.slice(i, end)); i = end; continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      j = Math.min(n, j + 1);
      put('s', src.slice(i, j)); i = j; continue;
    }
    if (c === '[') {
      const long = /^\[(=*)\[/.exec(rest);
      if (long) {
        const close = `]${long[1]}]`;
        const at = src.indexOf(close, i);
        const end = at < 0 ? n : at + close.length;
        put('s', src.slice(i, end)); i = end; continue;
      }
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      const m = /^(0[xX][0-9a-fA-F]+|\d*\.?\d+(?:[eE][+-]?\d+)?|\d+\.)/.exec(src.slice(i));
      if (m) { put('n', m[0]); i += m[0].length; continue; }
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
      put(LUA_KW.has(m[0]) ? 'k' : '', m[0]); i += m[0].length; continue;
    }
    put('', c); i++;
  }
  return out;
}

// Inline code: a long word may break after `_` or `.` (<wbr> adds no character to a copy); a word with a hyphen
// (a flag, a chord, a command) stays whole.
function codeText(text) {
  return text.split(/(\s+)/).map((tok) => {
    if (!tok || /^\s+$/.test(tok)) return esc(tok);
    if (tok.includes('/') && tok.length > 24) return `<span class="brk">${esc(tok)}</span>`; // a path: last resort, anywhere
    if (tok.includes('-')) return `<span class="nb">${esc(tok)}</span>`;
    if (tok.length > 16) return `<span class="brk">${tok.replace(/([_.])(?=.)/g, '$1\u0000').split('\u0000').map(esc).join('<wbr>')}</span>`;
    return esc(tok);
  }).join('');
}

function codeBlock(text, lang) {
  const l = (lang ?? '').split(/\s/)[0];
  const body = l === 'lua' ? highlightLua(text) : esc(text);
  const one = !text.trim().includes('\n') && text.trim().length <= 60;
  return `<div class="code${one ? ' one' : ''}"><pre tabindex="0"><code class="language-${esc(l || 'text')}">${body}</code></pre><button class="copy" type="button" hidden>Copy</button></div>\n`;
}

function fixHtml(html) {
  let out = html.replace(/<img\b([^>]*)>/g, (_, attrs) => imgTag(attrs));
  out = out.replace(/<p align="center">\s*(<img[^>]*>)\s*<\/p>/g, '<figure class="shot">$1</figure>');
  out = out.replace(/<table>/g, '<div class="tablewrap" role="group" tabindex="0" aria-label="Table"><table>').replace(/<\/table>/g, '</table></div>');
  out = out.replace(/href="(#[^"]*)"/g, (_, h) => `href="${esc(resolveHref(unesc(h)))}"`);
  return out;
}

marked.use({
  renderer: {
    heading(token) {
      const inner = this.parser.parseInline(token.tokens);
      // siblings keep the same level; a deeper heading goes one level down (no level is skipped)
      while (ctx.stack.length && ctx.stack.at(-1).depth >= token.depth) ctx.stack.pop();
      const lvl = Math.min(6, ctx.stack.length ? ctx.stack.at(-1).lvl + 1 : 2);
      ctx.stack.push({ depth: token.depth, lvl });
      if (lvl <= 3) ctx.toc.push({ lvl, id: token.slug, html: inner });
      const cls = token.depth >= 4 ? ` class="d${Math.min(token.depth, 5)}"` : '';
      return `<h${lvl} id="${token.slug}"${cls}>${inner}<a class="anchor" href="#${token.slug}" aria-label="Link to this section">#</a></h${lvl}>\n`;
    },
    link({ href, title, tokens }) {
      const url = resolveHref(href);
      const ext = /^https?:/.test(url);
      return `<a href="${esc(url)}"${title ? ` title="${esc(title)}"` : ''}${ext ? ' rel="noopener"' : ''}>${this.parser.parseInline(tokens)}</a>`;
    },
    codespan({ text }) {
      return `<code>${codeText(text)}</code>`;
    },
    image({ href, text }) {
      return imgTag(`src="${href}" alt="${esc(text)}"`);
    },
    paragraph(token) {
      const inner = this.parser.parseInline(token.tokens);
      if (token.tokens.length === 1 && token.tokens[0].type === 'image') return `<figure class="shot">${inner}</figure>\n`;
      return `<p>${inner}</p>\n`;
    },
    code({ text, lang }) {
      return codeBlock(text, lang);
    },
    html({ text }) {
      return fixHtml(text);
    },
    table(token) {
      const shortcut = token.header[0].text.trim() === 'Shortcut';
      const al = (c) => (c.align ? ` style="text-align:${c.align}"` : '');
      const kind = shortcut ? 'keys' : token.header[0].text.trim() === 'Key' ? 'cfg' : '';
      const head = token.header.map((c) => `<th scope="col"${al(c)}>${this.parser.parseInline(c.tokens)}</th>`).join('');
      const rows = token.rows.map((r) => `<tr>${r.map((c, i) => `<td${al(c)} data-label="${esc(token.header[i]?.text ?? '')}">${shortcut && i === 0 ? shortcutCell(this.parser, c) : this.parser.parseInline(c.tokens)}</td>`).join('')}</tr>`).join('\n');
      const label = `Table: ${token.header.map((c) => c.text).join(', ')}`;
      return `<div class="tablewrap" role="group" tabindex="0" aria-label="${esc(label)}"><table${kind ? ` class="${kind}"` : ''}><thead><tr>${head}</tr></thead>\n<tbody>\n${rows}\n</tbody></table></div>\n`;
    },
  },
});

const inline = (toks) => marked.Parser.parseInline(toks, marked.defaults);
const block = (toks) => marked.parser(toks);

// ---------------------------------------------------------------- templates
const tpl = (name) => read(path.join(SITE, name));
function fill(template, vars, name) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!(k in vars)) { fail(`template ${name}: unknown {{${k}}}`); return ''; }
    return vars[k];
  });
}

function railHtml(base, current) {
  const groups = GROUPS.map((g, gi) => {
    const items = g.pages.map((p) => {
      const cur = p.slug === current;
      return `<li><a href="${base}${p.slug}.html"${cur ? ' aria-current="page"' : ''}>${esc(p.label)}</a></li>`;
    }).join('');
    return `<div class="group${g.minor ? ' minor' : ''}"><p class="gname" id="g${gi}">${esc(g.name)}</p><ul aria-labelledby="g${gi}">${items}</ul></div>`;
  }).join('\n');
  return `<div class="brand"><a class="logo" href="${base}index.html"${current === 'index' ? ' aria-current="page"' : ''}>Inlay</a><a class="ver" href="${REPO}/releases" rel="noopener">Version ${esc(VERSION)}</a></div>
<form class="search js-only" role="search" action="#" onsubmit="return false">
<label class="sr" for="q">Search the manual</label>
<input id="q" type="search" placeholder="Search the manual" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="results" aria-autocomplete="list">
<kbd class="hint" aria-hidden="true">/</kbd>
<div id="results" class="results" role="listbox" aria-label="Search results" hidden></div>
</form>
<details class="index" open><summary>All pages</summary>
<nav aria-label="Manual">
${groups}
</nav></details>`;
}

function footHtml() {
  return `<footer class="foot"><p>Inlay ${esc(VERSION)}, MIT license. <a href="${REPO}" rel="noopener">Source on GitHub</a>.</p></footer>`;
}

// A figure of the README gets a caption with the kind of image its alt text starts with
function captioned(html) {
  const kind = (html.match(/alt="(Real render|Real output|Illustration)/) ?? [])[1];
  return kind ? html.replace('</figure>', `<figcaption>${kind}</figcaption></figure>`) : html;
}

function planHtml() {
  const tiles = ROOM.map((a, i) => `<i style="grid-area:${a}"${i === ROOM_START ? ' class="f"' : ''} data-area="${a}"></i>`).join('');
  const arrow = (d, label, path) => `<button type="button" data-dir="${d}" aria-label="${label}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/></svg></button>`;
  return `<aside class="mat plan" aria-labelledby="plan-h">
<h2 id="plan-h">One window is focused</h2>
<p>Each mat is a window. Inlay marks the focused one with a border, red here.</p>
<p><kbd title="cmd-alt-← ↓ ↑ →"><span class="sym" aria-hidden="true">⌘⌥ + arrows</span><span class="raw">cmd-alt-← ↓ ↑ →</span></kbd> moves the focus to the neighbouring window.</p>
<div class="room" id="room" tabindex="0" role="group" aria-label="Room plan of six mats, mat ${ROOM_START + 1} focused. The arrow keys move the focus." data-start="${ROOM_START}">${tiles}</div>
<div class="pad js-only">
${arrow('left', 'Focus the mat on the left', 'M15 5 8 12l7 7')}${arrow('up', 'Focus the mat above', 'M5 15l7-7 7 7')}${arrow('down', 'Focus the mat below', 'M5 9l7 7 7-7')}${arrow('right', 'Focus the mat on the right', 'M9 5l7 7-7 7')}
</div>
<p class="hint js-only">Here: click the plan and press the arrow keys, or use the buttons.</p>
<p class="sr" id="room-status" aria-live="polite"></p>
</aside>`;
}

// ---------------------------------------------------------------- pages
function pageText(html) {
  return unesc(html
    .replace(/<span class="sym"[^>]*>.*?<\/span>/g, '')
    .replace(/<a class="anchor"[^>]*>.*?<\/a>/g, '')
    .replace(/<button[^>]*>.*?<\/button>/g, '')
    .replace(/<img[^>]*alt="([^"]*)"[^>]*>/g, ' $1 ')
    .replace(/<\/(p|li|tr|pre|h\d|div|figure|td|th)>/g, ' ')
    .replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ').trim();
}

const searchEntries = [];
function indexPage(page, h1html, h1slug, proseHtml) {
  const src = `${h1slug ? `<h1 id="${h1slug}">${h1html}</h1>` : ''}${proseHtml}`;
  const re = /<h([1-6]) id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g;
  const marks = [...src.matchAll(re)];
  marks.forEach((m, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].index : src.length;
    const body = src.slice(m.index + m[0].length, end);
    searchEntries.push({ p: page.slug, id: m[2], h: pageText(m[3]), x: pageText(body) });
  });
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const pageTpl = tpl('page.html');
const homeTpl = tpl('home.html');

pages.forEach((page, idx) => {
  if (page.secs.length !== page.sections.length) return;
  Object.assign(ctx, { slug: page.slug, toc: [], stack: [], merged: page.merged });
  const head = page.secs[0].head;
  let bodyTokens;
  let h1html;
  let h1id;
  if (page.merged) {
    bodyTokens = page.secs.flatMap((s) => s.tokens);
    h1html = esc(page.title);
    h1id = '';
  } else {
    bodyTokens = page.secs[0].tokens.slice(1);
    h1html = inline(head.tokens);
    h1id = ` id="${head.slug}"`;
  }
  const prose = block(bodyTokens);
  const toc = ctx.toc;
  const titleText = page.merged ? page.title : plain(head.tokens);
  const prev = pages[idx - 1];
  const next = pages[idx + 1];
  const pager = `<nav class="pager" aria-label="Previous and next page">${prev ? `<a class="prev" href="${prev.slug}.html" rel="prev"><span>Previous</span>${esc(prev.label)}</a>` : '<span></span>'}${next ? `<a class="next" href="${next.slug}.html" rel="next"><span>Next</span>${esc(next.label)}</a>` : '<span></span>'}</nav>`;
  const siblings = page.group.pages.map((p) => `<li><a href="${p.slug}.html"${p.slug === page.slug ? ' class="cur" aria-current="page"' : ''}>${esc(p.label)}</a></li>`).join('');
  const tocHtml = toc.length >= 2
    ? `<aside class="mat side toc" aria-label="On this page"><details open><summary>On this page</summary><nav aria-label="On this page"><ul>${toc.map((t) => `<li class="l${t.lvl}"><a href="#${t.id}">${t.html.replace(/<\/?a[^>]*>/g, '')}</a></li>`).join('')}</ul></nav></details></aside>`
    : `<aside class="mat side toc" aria-label="In ${esc(page.group.name)}"><details open><summary>In ${esc(page.group.name)}</summary><nav aria-label="Pages in ${esc(page.group.name)}"><ul>${siblings}</ul></nav></details></aside>`;
  const lede = pageText(prose).slice(0, 170).replace(/\s\S*$/, '');
  const html = fill(pageTpl, {
    base: '',
    title: `${esc(titleText)} · ${SITE_NAME}`,
    description: esc(lede),
    rail: railHtml('', page.slug),
    h1: `<h1${h1id}${titleText.length > 28 ? ' class="long"' : ''}>${h1html}</h1>`,
    group: esc(page.group.name),
    prose,
    pager,
    third: tocHtml,
    foot: footHtml(),
  }, 'page.html');
  fs.writeFileSync(path.join(DIST, `${page.slug}.html`), html);
  indexPage(page, h1html, page.merged ? '' : head.slug, prose);
});

// ---------------------------------------------------------------- 404
{
  Object.assign(ctx, { slug: '404', toc: [], stack: [], merged: false });
  const html = fill(pageTpl, {
    base: '/inlay/',
    title: `Page not found · ${SITE_NAME}`,
    description: 'This page is not in the Inlay manual.',
    rail: railHtml('/inlay/', ''),
    h1: '<h1>Page not found</h1>',
    group: '',
    prose: '<p>There is no page here. Pick one in the index, or <a href="/inlay/index.html">start at the home page</a>.</p>',
    pager: '',
    third: '<aside class="mat side toc" aria-label="Help"><p class="none">Search is on the left: press <kbd>/</kbd>.</p></aside>',
    foot: footHtml(),
  }, '404');
  fs.writeFileSync(path.join(DIST, '404.html'), html);
}

// ---------------------------------------------------------------- home
{
  Object.assign(ctx, { slug: 'index', toc: [], stack: [], merged: false });
  const o = { lede: null, note: null, about: null, limitsAt: -1, hero: null };
  let inDetails = false;
  intro.forEach((t, i) => {
    if (t.type === 'html' && /^<details/.test(t.text)) inDetails = true;
    if (inDetails) { if (t.type === 'html' && /<\/details>/.test(t.text)) inDetails = false; return; }
    if (t.type === 'space' || t.type === 'heading') return;
    const txt = t.text ?? '';
    if (t.type === 'paragraph') {
      if (/^\*\*Version/.test(txt)) o.about = t;
      else if (/^Known limitations/.test(txt)) o.limitsAt = i;
      else if (/^<sub>/.test(txt)) return;
      else if (/^\*\*Start here/.test(txt)) return;
      else if (/de-hv\.github\.io\/inlay/.test(txt)) return;
      else if (!o.lede) o.lede = t;
      else if (!o.note) o.note = t;
      else fail(`unclassified README intro paragraph: ${txt.slice(0, 40)}`);
    } else if (t.type === 'list') {
      if (i !== o.limitsAt + 2 && i !== o.limitsAt + 1) fail('README intro list is not the known limitations');
      o.limits = t;
    } else if (t.type === 'html') {
      if (/^<details/.test(txt)) return;
      if (/^<p align="center"><img/.test(txt)) o.hero = t;
      else if (/^<sub>/.test(txt)) return;
      else fail(`unclassified README intro html: ${txt.slice(0, 40)}`);
    } else fail(`unclassified README intro token: ${t.type}`);
  });
  for (const k of ['lede', 'note', 'about', 'hero', 'limits']) if (!o[k]) fail(`README intro has no ${k}`);

  // install command: first code block under "With Homebrew"
  const installSec = sections.find((s) => s.text === 'Installation');
  let install = null;
  if (installSec) {
    const at = installSec.tokens.findIndex((t) => t.type === 'heading' && t.text === 'With Homebrew');
    if (at >= 0) install = installSec.tokens.slice(at).find((t) => t.type === 'code');
  }
  if (!install) fail('no install command under "### With Homebrew"');
  // the note that README puts right under the brew command (macOS blocks the app the first time)
  let gate = null;
  if (installSec && install) {
    const after = installSec.tokens.slice(installSec.tokens.indexOf(install) + 1).find((t) => t.type !== 'space');
    if (after?.type === 'blockquote') gate = after;
  }
  if (!gate) fail('no blockquote right under the install command (the first-run note of macOS)');

  // essential shortcuts, extracted from the README tables
  const rows = new Map();
  const ksec = sections.find((s) => s.text === 'Keyboard shortcuts');
  for (const t of ksec?.tokens ?? []) {
    if (t.type !== 'table' || t.header[0].text.trim() !== 'Shortcut') continue;
    for (const r of t.rows) {
      const first = r[0].tokens.find((x) => x.type === 'codespan');
      if (first && !rows.has(first.text)) rows.set(first.text, r);
    }
  }
  const parser = new marked.Parser();
  const trs = ESSENTIAL.map((k) => {
    const r = rows.get(k);
    if (!r) { fail(`essential shortcut not found in README tables: ${k}`); return ''; }
    const what = r[1].text.split(/ \(|: |\. /)[0].replace(/\.$/, '');
    return `<tr><td>${shortcutCell(parser, r[0])}</td><td>${inline(marked.lexer(what)[0]?.tokens ?? [])}</td></tr>`;
  }).join('\n');
  const shortcuts = `<div class="tablewrap" role="group" tabindex="0" aria-label="Table: Essential shortcuts"><table class="keys"><thead><tr><th scope="col">Shortcut</th><th scope="col">What it does</th></tr></thead>\n<tbody>\n${trs}\n</tbody></table></div>`;

  const ways = WAYS.map((w) => `<div class="way"><h2>${esc(w.title)}</h2><p>${esc(w.text)}</p><p><a class="go" href="${w.href}">${esc(w.link)}</a></p></div>`).join('\n');
  const allPages = GROUPS.map((g) => `<div class="group${g.minor ? ' minor' : ''}"><h3>${esc(g.name)}</h3><ul>${g.pages.map((p) => `<li><a href="${p.slug}.html">${esc(p.label)}</a></li>`).join('')}</ul></div>`).join('\n');

  const html = fill(homeTpl, {
    base: '',
    title: SITE_NAME,
    description: esc(pageText(o.lede ? block([o.lede]) : '').slice(0, 170).replace(/\s\S*$/, '')),
    rail: railHtml('', 'index'),
    lede: o.lede ? block([o.lede]).replace('<p>', '<p class="lede">') : '',
    note: o.note ? block([o.note]).replace('<p>', '<p class="note">') : '',
    install: (install ? codeBlock(install.text, install.lang) : '') + (gate ? block([gate]) : ''),
    ways,
    shortcuts,
    hero: o.hero ? captioned(fixHtml(o.hero.text)) : '',
    about: o.about ? block([o.about]) : '',
    limits: o.limits ? block([o.limits]) : '',
    allpages: allPages,
    plan: planHtml(),
    foot: footHtml(),
  }, 'home.html');
  fs.writeFileSync(path.join(DIST, 'index.html'), html);
}

// ---------------------------------------------------------------- search index, assets
const pageInfo = Object.fromEntries(pages.map((p) => [p.slug, { t: p.merged ? p.title : plain(p.secs[0]?.head.tokens), g: p.group.name }]));
fs.writeFileSync(path.join(DIST, 'search-index.json'), JSON.stringify({ pages: pageInfo, e: searchEntries }));

for (const f of ['style.css', 'app.js', 'favicon.png']) {
  const src = path.join(SITE, f);
  if (!fs.existsSync(src)) fail(`missing site file: ${f}`);
  else fs.copyFileSync(src, path.join(DIST, f));
}
for (const rel of usedImages) {
  const to = path.join(DIST, 'images', rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'docs/images', rel), to);
}
fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

if (errors.length) {
  console.error(`Build failed with ${errors.length} problem(s):`);
  for (const e of [...new Set(errors)]) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Built ${pages.length} pages + home + 404, ${searchEntries.length} search entries, ${usedImages.size} images, version ${VERSION} -> ${path.relative(process.cwd(), DIST) || '.'}`);
