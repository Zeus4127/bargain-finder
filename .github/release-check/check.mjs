// Release check for a static website. Plain Node 22+, no packages to install.
//   node check.mjs --site <folder> --trusted <folder with the approved .github> --chrome <browser>
// Every section must say how much it looked at. Looking at nothing is a failure.
// The same file is used on every site. Anything that differs between sites is in config.json.
// This log is public: a finding shows the place and the kind of problem, never the text itself.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.exitCode = 1; // failed until every section has finished and passed

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const HERE = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = JSON.parse(fs.readFileSync(path.join(HERE, 'config.json'), 'utf8'));
for (const k of ['site', 'trusted', 'chrome']) if (!args[k]) throw new Error('missing --' + k);
const SITE = path.resolve(args.site);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const TEXT = new Set(['html', 'css', 'js', 'mjs', 'json', 'svg', 'txt', 'xml', 'webmanifest', 'yml', 'md', 'gitignore', 'nojekyll']);
const BINARY = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'ico', 'mp3', 'mp4', 'woff2']);
const ext = f => path.posix.basename(f).split('.').pop().toLowerCase();

let failures = 0;
const known = new Set(); // faults already listed in config.json that were met again: always shown, never hidden
function report(title, found, looked) {
  console.log(`\n${found.length ? 'FAIL' : 'PASS'}  ${title}  (${looked})`);
  for (const f of found.slice(0, 150)) console.log('   - ' + f);
  if (found.length > 150) console.log(`   ... and ${found.length - 150} more`);
  for (const k of known) console.log('   * known, already listed: ' + k);
  known.clear();
  if (found.length) failures++;
}
function isKnown(f) { const yes = !!f && Object.hasOwn(CONFIG.knownMissing, f); if (yes) known.add(f + ' is missing'); return yes; }

function walk(root) {
  const files = [], odd = [];
  (function go(rel) {
    for (const e of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
      if (e.name === '.git' && !rel) continue;
      const p = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) go(p); else if (e.isFile()) files.push(p); else odd.push(p);
    }
  })('');
  return { files: files.sort(), odd };
}

// ---------- 1. The lock itself ----------
function checkLock(files) {
  const bad = [];
  const want = walk(path.resolve(args.trusted)).files.filter(f => f.startsWith('.github/'));
  const got = files.filter(f => f.startsWith('.github/'));
  for (const f of new Set([...want, ...got])) {
    const same = want.includes(f) && got.includes(f) &&
      fs.readFileSync(path.join(args.trusted, f)).equals(fs.readFileSync(path.join(SITE, f)));
    if (!same) bad.push(`${f}: differs from the approved copy. Changing the checks needs the lock switched off on purpose.`);
  }
  if (!want.length) bad.push('no approved .github files found to compare with');
  report('Lock files unchanged', bad, `${want.length} files compared`);
}

// ---------- 2. Privacy ----------
const SECRETS = [
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY/g],
  ['GitHub key', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/g],
  ['AI service key', /\bsk-(?:ant-|proj-|svcacct-)?[A-Za-z0-9_-]*[A-Za-z0-9]{32,}/g],
  ['Google key', /\b(?:AIza[A-Za-z0-9_-]{35}|GOCSPX-[A-Za-z0-9_-]{20,}|ya29\.[A-Za-z0-9_-]{30,})/g],
  ['Amazon key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g],
  ['payment key', /\b[rs]k_(?:live|test)_[A-Za-z0-9]{16,}/g],
  ['Slack key', /\bxox[abeoprs]-[A-Za-z0-9-]{10,}/g],
  ['Facebook key', /\bEAA[A-Za-z0-9]{60,}/g],
  ['Telegram bot key', /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/g],
  ['npm key', /\bnpm_[A-Za-z0-9]{36}\b/g],
  ['login token', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g],
  ['password in a web address', /\bhttps?:\/\/[^\s\/"'<>:@]+:[^\s\/"'<>@]+@/g],
];
const PATHS = [
  ['computer folder path', /(?<![A-Za-z0-9])[A-Za-z]:(?:\\{1,4}|\/)(?:Users|Projects|My Drive|Documents|Windows|Program Files|temp)\b/gi],
  ['computer folder path', /(?<![\w.])\/(?:Users|home)\/[A-Za-z][\w.-]*\//g],
  ['computer file address', /\bfile:\/\/\/[A-Za-z]:/gi],
];
const TEXT_ONLY = [
  ['named password or key', /["'`]?\b[\w-]*(?:api[_-]?key|secret|passw(?:or)?d|access[_-]?token|auth[_-]?token|bearer)\b["'`]?\s*[:=]\s*(["'`])(?:[^"'`\s]{12,}|(?=[^"'`\s]*(?:\d|[a-z][A-Z]|[^\w"'`\s]))[^"'`\s]{8,11})\1/gi],
  // the same without quotes, as in a settings file. In code a value with no digit is more likely another name.
  ['named password or key', /\b(?:[A-Z0-9]+_)*(?:API_?KEY|SECRET|TOKEN|PASSWORD|PASSWD|PRIVATE_KEY|ACCESS_KEY|SECRET_KEY)[ \t]*=[ \t]*(?=[^\s"'`]*\d)[^\s"'`;,(){}\[\]<>]{8,}/g],
  ['computer folder path', /(?<![A-Za-z0-9\\])[D-Zd-z]:\\{1,2}[A-Za-z_][\w -]*\\{1,2}[\w -]+/g],
  ['private network address', /\b(?:localhost|127\.0\.0\.1):\d{2,5}\b|\b192\.168\.\d{1,3}\.\d{1,3}\b/g],
];
const EMAIL = /[A-Za-z0-9._%+-]{1,64}@(?:[A-Za-z0-9-]+\.)+([A-Za-z]{2,})/g;
const NOT_EMAIL = new Set([...TEXT, ...BINARY]); // icon@2x.png
// 0412 345 678, (07) 1234 5678, 02-123-4567, 0412345678, +61 412 345 678. Groups of 2+ digits, so drawing coordinates do not match.
const GAP = '[ .()\\u00a0\\u2010-\\u2014-]{1,2}';
const PHONE = new RegExp(`(?<![\\w.,/+-])(?:\\(?0[2-47-9]\\d{0,2}(?:${GAP}\\d{2,4}){2,4}|0[2-47-9]\\d{7,9}|\\+[1-9]\\d{0,2}(?:${GAP}\\d{1,4}){2,5}|\\+[1-9]\\d{8,13})(?![\\w-])(?!\\.\\d)`, 'g');
const isPhone = m => { const n = m.replace(/\D/g, '').length; return n >= 9 && n <= 14; };
const SERVICE = /^(?:000|111|112|105|106|1737|13\d{4}|1[38]00\d{6}|0800\d{6,7}|0508\d{6})$/;
const LINK_PHONE = /\b(?:tel|sms|callto):([+\d][\d ()+-]*)|\b(?:wa\.me|api\.whatsapp\.com\/send\?phone=)\/?(\+?\d+)/gi;

function decode(s) {
  return s.replace(/&#x([0-9a-f]{1,5});?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d{1,6});?/g, (m, d) => +d < 0x110000 ? String.fromCodePoint(+d) : m)
    .replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\x([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&commat;|%40/gi, '@');
}
function phoneAllowed(raw) {
  const d = raw.replace(/\D/g, '');
  return SERVICE.test(d) || Object.hasOwn(CONFIG.publicPhoneNumbers, d);
}
function checkPrivacy(files, odd) {
  const bad = new Set(odd.map(f => `${f}: is a link or special file, which cannot be checked`));
  const APPROVED = CONFIG.approvedFiles || {};
  let texts = 0, binaries = 0, approved = 0;
  for (const f of files) {
    const e = ext(f), buf = fs.readFileSync(path.join(SITE, f));
    if (Object.hasOwn(APPROVED, f)) {
      if (crypto.createHash('sha256').update(buf).digest('hex') === APPROVED[f].sha256) approved++; else bad.add(`${f}: is not the approved copy, and cannot be looked inside`);
      continue;
    }
    if (!TEXT.has(e) && !BINARY.has(e)) { bad.add(`${f}: file type cannot be looked inside, so it is not allowed`); continue; }
    const isText = TEXT.has(e);
    isText ? texts++ : binaries++;
    let raw = buf.toString(isText ? 'utf8' : 'latin1');
    if (isText && buf.includes(0)) { bad.add(`${f}: text file with hidden bytes, cannot be checked`); continue; }
    if (f.startsWith('.github/release-check/check.mjs')) continue; // holds the patterns; compared byte for byte above
    const decoded = isText ? decode(raw) : raw;
    for (const [i, s] of (decoded === raw ? [raw] : [raw, decoded]).entries()) {
      const hit = (kind, at) => bad.add(`${f}${isText ? ':' + (s.slice(0, at).split('\n').length) : ''}: ${kind}${i ? ' (written in code form)' : ''}`);
      for (const [kind, re] of [...SECRETS, ...PATHS, ...(isText ? TEXT_ONLY : [])]) for (const m of s.matchAll(re)) hit(kind, m.index);
      for (const m of s.matchAll(EMAIL)) {
        const tld = m[1].toLowerCase();
        if (NOT_EMAIL.has(tld) || /@(?:[\w-]+\.)*example\.(?:com|org|net)$/i.test(m[0])) continue;
        // pictures and sound are random bytes: only count something shaped like a real address
        if (!isText && !/^[a-z0-9][\w.+-]{2,}@[a-z0-9-]{3,}(?:\.[a-z0-9-]+)*\.(?:com|net|org|au|nz|io|co)$/i.test(m[0])) continue;
        hit('email address', m.index);
      }
      if (!isText) continue;
      if (['txt', 'md', 'yml'].includes(e)) for (const m of s.matchAll(/^[ \t]*(?:export[ \t]+)?(?:[\w-]*[_-])?(?:api[_-]?key|secret|token|passw(?:or)?d|(?:private|access|secret)[_-]?key)[ \t]*[:=][ \t]*[^\s"'`]{8,}[ \t]*\r?$/gim)) hit('named password or key', m.index);
      for (const m of s.matchAll(PHONE)) if (isPhone(m[0]) && !phoneAllowed(m[0])) hit('phone number', m.index);
      for (const m of s.matchAll(LINK_PHONE)) if (!phoneAllowed(m[1] || m[2])) hit('phone link', m.index);
    }
  }
  const min = CONFIG.minimum;
  if (!files.length || files.length < min.files) bad.add(`only ${files.length} files found, expected at least ${min.files}`);
  if (!texts || texts < min.textFiles) bad.add(`only ${texts} text files read, expected at least ${min.textFiles}`);
  report('No keys, emails, phone numbers or private paths', [...bad], `${texts} text files, ${binaries} pictures/sounds/fonts read${approved ? `, ${approved} approved files matched by fingerprint` : ''}`);
}

// ---------- 3. Links and files ----------
function checkLinks(files) {
  const have = new Set(files), bad = new Set();
  let checked = 0;
  const read = f => fs.readFileSync(path.join(SITE, f), 'utf8');
  // "how to resolve": null = not a local link
  function local(from, ref) {
    ref = ref.trim().replace(/&amp;/g, '&');
    const x = /^xapp:(\d)\/(.*)$/.exec(ref); // this site's own way to link between its five books
    if (x) ref = CONFIG.basePath + 'app' + x[1] + '/' + (x[2] || 'index.html');
    if (!ref || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref)) return null;
    const u = new URL(ref, 'http://site' + CONFIG.basePath + from);
    let p; try { p = decodeURIComponent(u.pathname); } catch { p = u.pathname; }
    if (!p.startsWith(CONFIG.basePath)) return { file: null, hash: '' };
    p = p.slice(CONFIG.basePath.length);
    if (!p || p.endsWith('/')) p += 'index.html';
    return { file: p, hash: u.hash.slice(1) };
  }
  // names a page's own script turns into a view, e.g. shop.html#home-kitchen, read from its data file
  const routeSets = {};
  function routes(page) {
    const r = CONFIG.hashRoutes?.[page];
    return routeSets[page] ??= new Set(!r ? [] : [...(r.also || []), ...(r.from && have.has(r.from) ? [...read(r.from).matchAll(new RegExp(r.find, 'g'))].map(m => m[1]) : [])]);
  }
  function need(from, ref) {
    const t = local(from, ref);
    if (!t) return;
    checked++;
    if (isKnown(t.file)) return;
    if (!t.file || !have.has(t.file)) { bad.add(`${from}: "${ref}" does not exist`); return; }
    if (t.hash && !t.hash.startsWith('/') && ext(t.file) === 'html') {
      const id = t.hash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if ((t.file === from || CONFIG.hashRoutes) && !routes(t.file).has(t.hash) && !new RegExp(`(?:id|name)=["']?${id}["'\\s>]`).test(read(t.file))) bad.add(`${from}: "${ref}" points to a place that is not on that page`);
    }
  }
  for (const f of files) {
    const e = ext(f);
    if (e === 'html') {
      const s = read(f).replace(/<!--[\s\S]*?-->/g, '');
      const markup = s.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1');
      for (const m of markup.matchAll(/<[a-z][^>]*>/gi))
        for (const a of m[0].matchAll(/\s(src|href|poster|action|data-src|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) {
          const v = a[2] ?? a[3] ?? a[4];
          if (a[1].toLowerCase() === 'srcset') v.split(',').forEach(p => need(f, p.trim().split(/\s+/)[0])); else need(f, v);
        }
      for (const m of markup.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) need(f, m[1]);
    } else if (e === 'css') {
      const s = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
      for (const m of s.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')]+))\s*\)|@import\s+["']([^"']+)["']/gi)) need(f, m[1] ?? m[2] ?? m[3] ?? m[4]);
    } else if (e === 'webmanifest') {
      const j = JSON.parse(read(f));
      need(f, j.start_url || '');
      for (const i of [...(j.icons || []), ...(j.screenshots || [])]) need(f, i.src);
      for (const i of j.shortcuts || []) { need(f, i.url); for (const k of i.icons || []) need(f, k.src); }
    }
    // pictures and pages written inside scripts, e.g. <img src=\"img/fig_1.svg\">
    if ((e === 'js' || e === 'html') && !f.includes('/pdfjs/') && !/^(?:tests|tools|\.github)\//.test(f) && f !== 'sw.js' && !Object.hasOwn(CONFIG.unusedScripts, f)) {
      const s = read(f), here = f.replace(/[^/]*$/, ''), app = /^app\d\//.exec(f)?.[0] || '';
      for (const m of s.matchAll(/\\?["'`]((?:\.\.?\/)*(?:[\w-]+\/)+[\w.-]+\.(?:jpg|jpeg|png|webp|svg|mp3|mp4|html|js|css|json|woff2))(?:[?#][^"'`]*?)?\\?["'`]/g)) {
        checked++;
        const names = [here, app, '', ...(CONFIG.scriptFolders[f] || [])].map(d => path.posix.normalize(d + m[1]));
        if (!names.some(n => have.has(n)) && !names.some(isKnown)) bad.add(`${f}: "${m[1]}" does not exist`);
      }
    }
  }
  // offline list: every saved file must exist and match its fingerprint, or phones refuse the update
  if (have.has('sw.js') && CONFIG.offlineList) checkStamp(read('sw.js'));
  else if (have.has('sw.js')) {
    const s = read('sw.js'), list = /var FILES = (\{.*?\});/s.exec(s), core = /var CORE = (\[.*?\]);/s.exec(s);
    if (!list || !core) bad.add('sw.js: offline file list not found');
    else {
      const FILES = JSON.parse(list[1]);
      for (const c of JSON.parse(core[1])) if (!FILES[c]) bad.add(`sw.js: "${c}" is in the first-minute list but not in the full list`);
      for (const [k, h] of Object.entries(FILES)) {
        checked++;
        const p = k === './' ? 'index.html' : k.endsWith('/') ? k + 'index.html' : k;
        if (!have.has(p)) bad.add(`sw.js: "${k}" does not exist`);
        else if (crypto.createHash('sha256').update(fs.readFileSync(path.join(SITE, p))).digest('hex').slice(0, h.length) !== h) bad.add(`sw.js: "${k}" was changed without rebuilding the offline list`);
      }
    }
  } else bad.add('sw.js: missing');
  // some sites stamp their offline list with one fingerprint of every saved file: names and contents, in list order.
  // Which files a worker saves is checked in the browser part, by running it.
  function checkStamp(s) {
    if (!CONFIG.offlineList.stamped) return;
    const list = new RegExp(`\\b${CONFIG.offlineList.stamped}\\s*=\\s*\\[([^\\]]*)\\]`).exec(s), stamp = /VERSION\s*=\s*["']([0-9a-f]{8,64})["']/.exec(s)?.[1];
    if (!list || !stamp) { bad.add('sw.js: offline file list or its stamp not found'); return; }
    const h = crypto.createHash('sha256');
    for (const q of list[1].matchAll(/["'`]([^"'`]+)["'`]/g)) { need('sw.js', q[1]); const t = local('sw.js', q[1]); if (t?.file && have.has(t.file)) h.update(t.file).update(fs.readFileSync(path.join(SITE, t.file))); }
    if (!h.digest('hex').startsWith(stamp)) bad.add('sw.js: a saved file was changed without rebuilding the offline list, so past visitors would never see it');
  }
  const code = checkCode(files, bad);
  const items = checkCatalogues(have, bad);
  if (!checked || checked < CONFIG.minimum.links) bad.add(`only ${checked} links checked, expected at least ${CONFIG.minimum.links}`);
  report('Every local link and file exists', [...bad], `${checked} links and files checked, ${code} scripts and data files read${items ? `, ${items} catalogue items checked` : ''}`);
}

// Every script and data file must at least be readable, whether or not a tested page loads it. Nothing is run here.
function checkCode(files, bad) {
  let n = 0;
  const lineOf = e => +(/:(\d+)(?::\d+)?\r?$/m.exec(String(e.stack).split('\n')[0] + '\n')?.[1] || 1);
  const data = (f, t, line = 1) => { n++; try { JSON.parse(t.replace(/^\uFEFF/, '')); } catch { bad.add(`${f}:${line}: data is broken and cannot be read`); } };
  const script = (f, t, line = 1, module = false) => {
    n++;
    let err;
    if (!module) try { new vm.Script(t, { filename: 'x.js' }); return; } catch (e) { err = lineOf(e); if (!/^\s*(?:import|export)\b/m.test(t)) { bad.add(`${f}:${line + err - 1}: script is broken and will not run`); return; } }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'release-code-')), tmp = path.join(dir, 'x.mjs');
    try {
      fs.writeFileSync(tmp, t);
      const r = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8', windowsHide: true });
      if (r.status !== 0) bad.add(`${f}:${line + +(/x\.mjs:(\d+)/.exec(r.stderr)?.[1] || 1) - 1}: script is broken and will not run`);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  };
  for (const f of files) {
    const e = ext(f);
    if (f.startsWith('.github/') || !['js', 'mjs', 'json', 'webmanifest', 'html'].includes(e)) continue;
    const t = fs.readFileSync(path.join(SITE, f), 'utf8');
    if (e === 'js' || e === 'mjs') script(f, t, 1, e === 'mjs');
    else if (e !== 'html') data(f, t);
    else for (const m of t.matchAll(/<!--[\s\S]*?-->|<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (!m[2]?.trim()) continue;
      const type = (/\btype\s*=\s*["']?([^"'\s>]+)/i.exec(m[1])?.[1] || '').toLowerCase(), line = t.slice(0, m.index + m[0].indexOf('>') + 1).split('\n').length;
      if (/json$|^importmap$/.test(type)) data(f, m[2], line);
      else if (!type || type === 'module' || /(?:java|ecma)script$/.test(type)) script(f, m[2], line, type === 'module');
    }
  }
  return n;
}

// Catalogue data files: every item, not a sample. Needs an id nobody else has, its details, and a picture that exists.
function checkCatalogues(have, bad) {
  let all = 0;
  const size = {}, json = f => JSON.parse(fs.readFileSync(path.join(SITE, f), 'utf8'));
  const dig = (o, keys) => keys.reduce((a, k) => a.flatMap(x => x?.[k] ?? []), [o]);
  for (const c of CONFIG.catalogues || []) {
    if (!have.has(c.file)) { bad.add(`${c.file}: catalogue is missing`); continue; }
    const rows = dig(json(c.file), c.list || []).flat(c.list ? 0 : 1), seen = new Set();
    let live = 0;
    rows.forEach((r, i) => {
      if (c.removedId && r?.[c.id] === c.removedId) return; // taken off on purpose, slot kept
      live++; all++;
      const id = r?.[c.id], at = `${c.file}: item ${i + 1}`;
      if (!id || seen.has(id)) bad.add(`${at} has ${id ? 'the same id as another item' : 'no id'}`);
      seen.add(id);
      for (const k of c.required) if (r?.[k] === undefined || r[k] === null || String(r[k]).trim() === '') bad.add(`${at} has an empty detail (${k})`);
      const n = c.slot ? r?.[c.slot] : i, pic = c.sheet ? c.sheet.replace('{n}', Math.floor(n / c.perSheet)) : r?.[c.picture];
      if (!pic || !have.has(pic)) bad.add(`${at} has no picture file`);
    });
    size[c.file] = live;
    if (!live || live < c.minimum) bad.add(`${c.file}: only ${live} items, expected at least ${c.minimum}`);
  }
  for (const t of CONFIG.catalogueTotals || []) {
    const meta = json(t.file), said = meta[t.key], real = t.adds.reduce((a, x) => a + (size[x] ?? meta[x]), 0);
    if (said !== real) bad.add(`${t.file}: says ${t.key} is ${said}, but there are ${real}`);
  }
  return all;
}

// ---------- 4. Real browser ----------
const MIME = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', txt: 'text/plain', webmanifest: 'application/manifest+json', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif', mp3: 'audio/mpeg', mp4: 'video/mp4', woff2: 'font/woff2' };

function serve(files) {
  const have = new Set(files);
  const server = http.createServer((q, r) => {
    let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { p = ''; }
    if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405).end(); return; }
    if (p === '/favicon.ico') { r.writeHead(204).end(); return; } // browsers ask for this by themselves
    if (p === '/__blank') { r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>x</title>'); return; }
    p = p.startsWith(CONFIG.basePath) ? p.slice(CONFIG.basePath.length) : null;
    if (p === '' || p?.endsWith('/')) p += 'index.html';
    server.asked?.set(p ?? q.url, p !== null && have.has(p));
    if (p === null || !have.has(p)) { r.writeHead(404).end('not found'); return; } // exact capitals, like GitHub
    const body = fs.readFileSync(path.join(SITE, p));
    r.writeHead(200, { 'content-type': MIME[ext(p)] || 'application/octet-stream', 'content-length': body.length, 'cache-control': 'no-store' });
    r.end(q.method === 'HEAD' ? undefined : body);
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)));
}

async function browser(profile) {
  const child = spawn(args.chrome, ['--headless', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions', '--disable-gpu', '--mute-audio', '--hide-scrollbars',
    // no address except this machine can be reached, so a test can never contact anyone
    '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--proxy-server=direct://', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  const url = await new Promise((ok, no) => {
    let log = '';
    const t = setTimeout(() => no(new Error('browser did not start: ' + log.slice(-500))), 30000);
    child.on('error', e => { clearTimeout(t); no(e); });
    child.on('exit', c => { clearTimeout(t); no(new Error(`browser stopped (${c}): ` + log.slice(-500))); });
    child.stderr.on('data', d => { log += d; const m = /DevTools listening on (ws:\S+)/.exec(log); if (m) { clearTimeout(t); ok(m[1]); } });
  });
  const ws = new WebSocket(url), waiting = new Map(), listeners = new Map();
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('cannot talk to the browser')); });
  let n = 0;
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w?.no(new Error(m.error.message)) : w?.ok(m.result); }
    else listeners.get(m.sessionId)?.(m.method, m.params);
  };
  ws.onclose = () => { for (const w of waiting.values()) w.no(new Error('browser closed early')); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
    const id = ++n, t = setTimeout(() => { waiting.delete(id); no(new Error(method + ' took too long')); }, 30000);
    waiting.set(id, { ok: v => { clearTimeout(t); ok(v); }, no: e => { clearTimeout(t); no(e); } });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  return { send, listeners, async close() { child.removeAllListeners('exit'); const gone = new Promise(r => child.once('exit', r)); await send('Browser.close').catch(() => child.kill()); await Promise.race([gone, sleep(5000)]); child.kill(); } };
}

const LOOK = `(() => {
  const de = document.documentElement, both = [de, document.body].filter(Boolean), was = both.map(e => e.getAttribute('style'));
  // a page that hides its overflow would cut the content off instead of scrolling: lift that while measuring
  both.forEach(e => e.style.setProperty('overflow-x', 'visible', 'important'));
  const wide = Math.max(...both.map(e => e.scrollWidth));
  both.forEach((e, i) => was[i] === null ? e.removeAttribute('style') : e.setAttribute('style', was[i]));
  const refs = [...document.querySelectorAll('a[href],img[src],link[href],script[src],source[src],audio[src],video[src]')].map(e => e.href || e.currentSrc || e.src).filter(u => typeof u === 'string');
  const said = document.body ? document.body.innerText : '', lost = ${JSON.stringify(CONFIG.failureTexts || [])}.filter(t => said.includes(t));
  // a picture that finished loading but has nothing to draw
  const broken = [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.currentSrc).map(i => i.currentSrc);
  // Words or controls cut off by a box that hides its overflow. Only a piece that is by itself wider than the box counts.
  // Left alone, as they are meant to clip or scroll: rows of side-by-side pieces, pictures, moving or placed layers, hidden decoration, text shortened with dots.
  const cut = [], moves = c => c.transform !== 'none' || c.translate !== 'none' || c.animationName !== 'none' || /absolute|fixed/.test(c.position);
  for (const box of document.body ? document.body.querySelectorAll('*') : []) {
    const c = getComputedStyle(box);
    if (!/hidden|clip/.test(c.overflowX) || c.visibility === 'hidden' || c.textOverflow === 'ellipsis' || box.clientWidth < 40 || box.clientHeight < 4 || box.scrollWidth <= box.clientWidth + 2 || box.closest('[aria-hidden="true"],[inert]')) continue;
    const edge = box.getBoundingClientRect(), room = box.clientWidth;
    look: for (const e of box.querySelectorAll('*')) {
      if (/^(?:img|picture|video|canvas|svg|iframe)$/i.test(e.tagName) || e.closest('svg')) continue;
      let r = e.getBoundingClientRect();
      for (const t of e.childNodes) if (t.nodeType === 3 && t.data.trim()) { const g = document.createRange(); g.selectNodeContents(t); const q = g.getBoundingClientRect(); if (q.width > r.width) r = q; }
      if (r.width <= room + 2 || r.right <= edge.right + 2 || !(e.innerText || '').trim() && !e.querySelector('a,button,input,select,textarea')) continue;
      const kids = [...e.children].map(k => k.getBoundingClientRect()).filter(k => k.width);
      if (kids.some((k, i) => i && k.left >= kids[i - 1].right - 1 && k.top < kids[i - 1].bottom)) continue;
      for (let p = e; p !== box; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (moves(s) || s.visibility === 'hidden' || s.textOverflow === 'ellipsis' || p !== e && s.overflowX !== 'visible' || p.closest('[aria-hidden="true"],[inert]')) continue look;
      }
      cut.push('<' + e.tagName.toLowerCase() + (e.id ? ' id=' + e.id : '') + '> ' + Math.round(r.width) + ' wide in a ' + room + ' wide box');
      break;
    }
  }
  return { lost, broken, cut: [...new Set(cut)], wide, text: document.body ? document.body.innerText.trim().length : 0, refs };
})()`;

async function lookAt(b, contextId, url, width, base, have) {
  const bad = [], refs = new Set();
  const { targetId } = await b.send('Target.createTarget', { url: 'about:blank', browserContextId: contextId });
  const { sessionId: s } = await b.send('Target.attachToTarget', { targetId, flatten: true });
  const origin = new URL(base).origin, open = new Set();
  let loaded = false, quiet = Date.now(), navigated = null;
  const inSite = u => { const p = decodeURIComponent(new URL(u).pathname); return p.startsWith(CONFIG.basePath) ? p.slice(CONFIG.basePath.length) : '?' + p; };
  const knownUrl = u => isKnown(inSite(u));
  const clean = t => String(t || '').split('\n')[0].replaceAll(origin, '').slice(0, 160);
  b.listeners.set(s, (method, p) => {
    if (method === 'Page.loadEventFired') loaded = true;
    else if (method === 'Page.javascriptDialogOpening') { bad.push('a pop-up box opened'); b.send('Page.handleJavaScriptDialog', { accept: false }, s).catch(() => {}); }
    else if (method === 'Runtime.exceptionThrown') bad.push('script error: ' + clean(p.exceptionDetails.exception?.description || p.exceptionDetails.text));
    else if (method === 'Runtime.consoleAPICalled' && (p.type === 'error' || p.type === 'assert')) bad.push('page reported an error: ' + clean(p.args.map(a => a.value ?? a.description).join(' ')));
    else if (method === 'Network.requestWillBeSent') {
      open.add(p.requestId); quiet = Date.now();
      const u = p.request.url;
      if (/^(?:data|blob|about):/.test(u)) return;
      if (!u.startsWith(origin + '/')) bad.push('tried to reach another website or app: ' + clean(u.split(/[/?]/).slice(0, 3).join('/')));
      if (Object.hasOwn(CONFIG.unusedScripts, inSite(u))) bad.push('uses a script listed as unused, so its pictures were not checked: ' + clean(u));
      if (!['GET', 'HEAD'].includes(p.request.method)) bad.push('tried to send a form or data');
    } else if (method === 'Network.responseReceived') { if (p.response.status >= 400 && !knownUrl(p.response.url)) bad.push(`missing file (${p.response.status}): ${clean(p.response.url)}`); }
    else if (method === 'Network.loadingFinished') { open.delete(p.requestId); quiet = Date.now(); }
    else if (method === 'Network.loadingFailed') { open.delete(p.requestId); quiet = Date.now(); if (!p.canceled) bad.push('file failed to load: ' + clean(p.errorText)); }
    else if (method === 'Page.frameNavigated' && !p.frame.parentId) navigated = p.frame.url;
  });
  const settle = async (min, max) => { const end = Date.now() + max; await sleep(min); while (Date.now() < end) { if (loaded && Date.now() - quiet > 300) return; await sleep(50); } if (!loaded) bad.push('page did not finish loading'); };
  try {
    for (const d of ['Page', 'Runtime', 'Network']) await b.send(d + '.enable', {}, s);
    await b.send('Network.setBypassServiceWorker', { bypass: true }, s); // always test the new files, not a saved copy
    await b.send('Emulation.setDeviceMetricsOverride', { width, height: width === 390 ? 844 : width === 800 ? 900 : 768, deviceScaleFactor: 1, mobile: width < 800 }, s);
    const nav = await b.send('Page.navigate', { url }, s);
    if (nav.errorText) bad.push('page would not open: ' + nav.errorText);
    await settle(250, 20000);
    const see = async () => (await b.send('Runtime.evaluate', { expression: LOOK, returnByValue: true }, s)).result.value;
    let v = await see();
    if (!v) throw new Error('page could not be measured');
    if (v.text < 40) bad.push('page looks blank');
    const first = v;
    let wide = v.wide;
    v.refs.forEach(r => refs.add(r));
    await b.send('Runtime.evaluate', { expression: 'window.scrollTo(0, document.documentElement.scrollHeight)' }, s);
    await settle(150, 5000);
    v = await see(); // again at the bottom, after late pictures
    if (v) { wide = Math.max(wide, v.wide); v.refs.forEach(r => refs.add(r)); }
    for (const q of [first, v]) for (const t of q?.cut || []) bad.push('content is cut off: ' + t);
    for (const u of v?.broken || []) if (!u.startsWith(origin + '/') || !knownUrl(u)) bad.push('a picture does not draw: ' + (u.startsWith('data:') ? 'one written into the page' : clean(u)));
    for (const t of v?.lost || []) bad.push('page says: ' + t);
    if (wide > width + 1) bad.push(`scrolls sideways or is cut off: ${wide} wide on a ${width} screen`);
    if (navigated && !navigated.startsWith(base)) bad.push('page moved somewhere else');
    for (const r of refs) if (r.startsWith(origin + '/')) {
      let p = inSite(r);
      if (!p || p.endsWith('/')) p += 'index.html';
      if (!have.has(p) && !knownUrl(r)) bad.push('link on the page goes nowhere: ' + p);
    }
  } finally {
    b.listeners.delete(s);
    await b.send('Target.closeTarget', { targetId }).catch(() => {});
  }
  return { bad: [...new Set(bad)], refs };
}

// An empty page of this site to run tests from. Waits until it has really loaded, however slow the machine is.
async function blankPage(b, server, browserContextId) {
  const url = `http://127.0.0.1:${server.address().port}/__blank`, { targetId } = await b.send('Target.createTarget', { url, browserContextId });
  const { sessionId } = await b.send('Target.attachToTarget', { targetId, flatten: true });
  for (let i = 0; i < 300; i++) {
    const r = await b.send('Runtime.evaluate', { expression: 'location.href + document.readyState', returnByValue: true }, sessionId).catch(() => null);
    if (r?.result?.value === url + 'complete') return { targetId, sessionId };
    await sleep(100);
  }
  throw new Error('the empty test page did not open');
}

// Opens every picture in the site, so a damaged one is found even if no tested page shows it.
// On catalogue sheets it also looks at each item's own square: one flat colour means no picture.
async function openPictures(b, files, server, bad) {
  const want = files.filter(f => ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'svg'].includes(ext(f)));
  if (!want.length) return 0;
  const squares = {};
  for (const c of CONFIG.catalogues || []) if (c.sheet && files.includes(c.file)) {
    const rows = (c.list || []).reduce((a, k) => a.flatMap(x => x?.[k] ?? []), [JSON.parse(fs.readFileSync(path.join(SITE, c.file), 'utf8'))]).flat(c.list ? 0 : 1);
    rows.forEach((r, i) => {
      if (c.removedId && r?.[c.id] === c.removedId) return;
      const n = c.slot ? r?.[c.slot] : i, s = squares[c.sheet.replace('{n}', Math.floor(n / c.perSheet))] ??= { cols: c.columns, rows: c.perSheet / c.columns, at: [] };
      s.at.push([n % c.perSheet, i + 1]);
    });
  }
  const { targetId, sessionId: s } = await blankPage(b, server);
  let opened = 0;
  for (let i = 0; i < want.length; i += 100) {
    const part = want.slice(i, i + 100).map(f => ({ f, url: CONFIG.basePath + f.split('/').map(encodeURIComponent).join('/'), sq: squares[f] }));
    const { result, exceptionDetails } = await b.send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async list => {
      const bad = []; let ok = 0;
      await Promise.all(Array.from({ length: 4 }, async () => { for (let p; p = list.shift();) try {
        if (p.f.endsWith('.svg')) {
          if (new DOMParser().parseFromString(await (await fetch(p.url)).text(), 'image/svg+xml').querySelector('parsererror')) throw 0;
          const i = new Image(); i.src = p.url; await i.decode(); ok++;
          const g = new OffscreenCanvas(64, 64).getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, 64, 64);
          if (!g.getImageData(0, 0, 64, 64).data.some((v, k) => k % 4 === 3 && v)) bad.push(p.f + ': picture is empty, it draws nothing');
          continue;
        }
        const pic = await createImageBitmap(await (await fetch(p.url)).blob());
        ok++;
        if (p.sq) {
          const c = new OffscreenCanvas(p.sq.cols * 12, p.sq.rows * 12), g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(pic, 0, 0, c.width, c.height);
          for (const [slot, item] of p.sq.at) {
            const d = g.getImageData(slot % p.sq.cols * 12 + 2, Math.floor(slot / p.sq.cols) * 12 + 2, 8, 8).data; let lo = 255, hi = 0;
            for (let k = 0; k < d.length; k++) if (k % 4 < 3) { const e = Math.abs(d[k] - d[k % 4]); if (e > hi) hi = e; }
            if (hi < 6) bad.push(p.f + ': the picture for item ' + item + ' is blank');
          }
        }
        pic.close();
      } catch { bad.push(p.f + ': picture is damaged and will not open'); } }));
      return { bad, ok };
    })(${JSON.stringify(part)})` }, s);
    if (exceptionDetails || !result.value) throw new Error('pictures could not be opened');
    opened += result.value.ok; bad.push(...result.value.bad);
  }
  await b.send('Target.closeTarget', { targetId });
  return opened;
}

// Installs the site's offline worker and notes what it really asks for, however its lists are written.
async function runOfflineWorker(b, server, bad) {
  const { browserContextId } = await b.send('Target.createBrowserContext');
  const { sessionId: s } = await blankPage(b, server, browserContextId);
  server.asked = new Map();
  const { result } = await b.send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
    const r = await navigator.serviceWorker.register(${JSON.stringify(CONFIG.basePath + 'sw.js')}), w = r.installing || r.waiting || r.active;
    if (!w) return 'no worker';
    return await new Promise(ok => { const see = () => { if (/installed|activated|redundant/.test(w.state)) ok(w.state); }; w.onstatechange = see; see(); setTimeout(() => ok('too slow'), 25000); });
  })().catch(() => 'broken')` }, s);
  const asked = server.asked; server.asked = null;
  asked.delete('sw.js');
  for (const [f, found] of asked) if (!found) bad.push(`sw.js: saves "${f}" for offline use, but it does not exist`);
  if (!/installed|activated/.test(result.value)) bad.push('sw.js: the offline worker does not install (' + result.value + ')');
  if (asked.size < CONFIG.offlineList.minimum) bad.push(`sw.js: only ${asked.size} files saved for offline use, expected at least ${CONFIG.offlineList.minimum}`);
  await b.send('Target.disposeBrowserContext', { browserContextId });
  return asked.size;
}

async function checkPages(files) {
  const bad = [], have = new Set(files);
  const pages = files.filter(f => ext(f) === 'html' && !f.startsWith('.github/'));
  for (const p of CONFIG.requiredPages) if (!have.has(p)) bad.push(`${p}: page is missing`);
  if (!pages.length || pages.length < CONFIG.minimum.pages) bad.push(`only ${pages.length} pages found, expected at least ${CONFIG.minimum.pages}`);
  // the home page's emergency buttons open cards inside a book: look at those too
  const cards = !have.has('index.html') ? [] : [...new Set([...fs.readFileSync(path.join(SITE, 'index.html'), 'utf8').matchAll(/href="([^":]+\.html#\/[^"]+)"/g)].map(m => m[1]))];
  // views inside a page that have their own address, e.g. index.html#/dish/<id>, one for every id in the data
  const views = [];
  for (const v of CONFIG.views || []) {
    const ids = !v.from ? [''] : !have.has(v.from) ? [] : [...new Set([...fs.readFileSync(path.join(SITE, v.from), 'utf8').matchAll(new RegExp(v.find, 'g'))].map(m => m[1]))];
    if (ids.length < (v.minimum || 1)) bad.push(`only ${ids.length} addresses found in ${v.from}, expected at least ${v.minimum || 1}`);
    for (const id of ids) for (const a of v.open) views.push(a.replace('{id}', id));
  }
  const list = [...new Set([...pages, ...cards, ...views])];
  const server = await serve(files), base = `http://127.0.0.1:${server.address().port}${CONFIG.basePath}`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'release-check-'));
  let seen = 0, pictures = 0, saved = 0, b;
  try {
    b = await browser(profile);
    for (const width of CONFIG.widths) {
      const { browserContextId } = await b.send('Target.createBrowserContext');
      for (const p of list) {
        const { bad: found } = await lookAt(b, browserContextId, base + p, width, base, have);
        seen++;
        for (const f of found) bad.push(`${p} at ${width}: ${f}`);
      }
      await b.send('Target.disposeBrowserContext', { browserContextId });
    }
    pictures = await openPictures(b, files, server, bad);
    if (CONFIG.offlineList && have.has('sw.js')) saved = await runOfflineWorker(b, server, bad);
  } finally {
    await b?.close();
    server.closeAllConnections(); server.close();
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } catch { /* temporary folder */ }
  }
  if (!seen || seen !== list.length * CONFIG.widths.length || CONFIG.widths.length < 3) bad.push(`only ${seen} page views done`);
  report('Pages load cleanly with no sideways scrolling', bad, `${list.length} pages x ${CONFIG.widths.join(', ')} wide = ${seen} views, ${pictures} pictures opened${saved ? `, ${saved} offline files fetched` : ''}`);
}

const { files, odd } = walk(SITE);
let done = 0;
for (const [name, run] of [['lock', () => checkLock(files)], ['privacy', () => checkPrivacy(files, odd)], ['links', () => checkLinks(files)], ['pages', () => checkPages(files)]]) {
  try { await run(); done++; } catch (e) { failures++; console.log(`\nFAIL  ${name} check could not run: ${e.message}`); }
}
const ok = failures === 0 && done === 4;
console.log(`\n${ok ? 'RELEASE CHECK PASSED' : 'RELEASE CHECK FAILED: this must not go live'} (${done} of 4 checks finished, ${failures} failed)`);
process.exitCode = ok ? 0 : 1;
