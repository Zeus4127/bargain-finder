// Automated data-sanity check for sales.js (plain Node 22+, zero dependencies).
// Run: node tools/validate-sales.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

function loadGlobal(fileRel, ctx) {
  const src = fs.readFileSync(path.join(ROOT, fileRel), 'utf8');
  vm.runInContext(src, ctx, { filename: fileRel });
}

const sandbox = { console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);

loadGlobal('price-guard.js', ctx);
loadGlobal('sales.js', ctx);

const data = sandbox.BF_SALES_DATA;
const guard = sandbox.BFPriceGuard;
const failures = [];
const notes = [];

if (!data || !Array.isArray(data.R)) {
  console.error('FAIL: BF_SALES_DATA.R missing or unreadable');
  process.exit(1);
}

const { M, L, S, B, G, F, R } = data;
const EXPECTED_COUNT = 1210;
if (R.length !== EXPECTED_COUNT) {
  failures.push(`Row count is ${R.length}, expected exactly ${EXPECTED_COUNT} (keep all compliant sales).`);
}

const PAT_PROJECT = /\b(project|rolling shell|shell|unfinished|restoration|barn find|parts|roller)\b/i;
const PAT_REPLICA = /\b(replica|tribute|evocation|clone|recreation|lookalike)\b/i;
const PAT_CUSTOM = /\b(restomod|custom|hot\s*rod|street\s*rod|rat\s*rod|race\s*car|drag\s*car|track\s*car)\b/i;
const PAT_DAMAGED = /\b(damag|wreck|salvage|write[\s-]?off|written[\s-]?off|flood|fire|burnt|hail|crash|non[\s-]?runner|not running|no engine|no motor)\b/i;

// Known body-vs-model conflict checks
const BODY_CONFLICT_RULES = [
  {
    body: 'Ute',
    badModel: /\b(?:911|porsche|jaguar|xjs|mustang|camaro|corvette|ferrari|mercedes|bmw|aston\s+martin)\b/i,
    allowModel: /\b(?:ute|utility|pick\s*up|pickup)\b/i
  },
  {
    body: 'Sedan',
    badModel: /\b(?:grand\s+cherokee|coupe\s+de\s+ville|convertible|cabriolet|roadster|panel\s+van|hatchback|motorcycle)\b/i,
    allowModel: /\b(?:station\s+sedan|sedan)\b/i
  },
  {
    body: 'Panel van',
    badModel: /\b(?:2cv)\b/i,
    allowModel: /\b(?:fourgonnette|van)\b/i
  }
];

let blankModels = 0;
let lowKmPre2015 = 0;
let rareSpecials = 0;
let hazardOrProject = 0;
const now = new Date();
const cut24Date = new Date(now.getFullYear(), now.getMonth() - 24, now.getDate());
const pad2 = n => String(n).padStart(2, '0');
const cut24Iso = `${cut24Date.getFullYear()}-${pad2(cut24Date.getMonth() + 1)}-${pad2(cut24Date.getDate())}`;
const cut24Ym = `${cut24Date.getFullYear()}-${pad2(cut24Date.getMonth() + 1)}`;

const byModel = new Map();

R.forEach((t, idx) => {
  const [year, mkIdx, model, price, date, locIdx, srcIdx, origIndex, bodyIdx, transIdx, km] = t;
  const make = M[mkIdx] || '';
  const place = L[locIdx] || '';
  const source = S[srcIdx] || '';
  const body = B[bodyIdx] || '';
  const trans = G[transIdx] || '';
  const fullName = `${make} ${model}`.trim();

  if (!Number.isInteger(year) || year < 1900 || year > 2035) {
    failures.push(`Row ${idx} (orig ${origIndex}): invalid year ${year}`);
  }
  if (!make) failures.push(`Row ${idx} (orig ${origIndex}): blank make`);
  if (!place) failures.push(`Row ${idx} (orig ${origIndex}): blank place`);
  if (!source) failures.push(`Row ${idx} (orig ${origIndex}): blank source`);
  if (!/^\d{4}-\d{2}(?:-\d{2})?$/.test(String(date || ''))) {
    failures.push(`Row ${idx} (orig ${origIndex}): invalid sale date "${date}"`);
  }
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 500) {
    failures.push(`Row ${idx} (orig ${origIndex}): invalid or < $500 price (${price})`);
  }
  if (!String(model || '').trim()) {
    blankModels++;
  }
  if (year < 2015 && km && km > 0 && km <= 20) {
    lowKmPre2015++;
  }

  for (const rule of BODY_CONFLICT_RULES) {
    if (body === rule.body && rule.badModel.test(fullName) && !rule.allowModel.test(fullName)) {
      failures.push(`Row ${idx} (orig ${origIndex}): body "${body}" conflicts with "${year} ${fullName}"`);
    }
  }

  const textCheck = `${model} ${body}`;
  const isRare = guard.isRareSpecial(fullName, year);
  const isSpecial = PAT_PROJECT.test(textCheck) || PAT_REPLICA.test(textCheck) || PAT_CUSTOM.test(textCheck) ||
    PAT_DAMAGED.test(textCheck) || body === 'Hot rod' || body === 'Race car';
  if (isRare) rareSpecials++;
  if (isSpecial) hazardOrProject++;

  const exactModel = make && model ? `${make} ${model}` : '';
  const isOld = date.length === 7 ? date < cut24Ym : date < cut24Iso;
  if (exactModel && body && !isOld && !isSpecial && !isRare) {
    if (!byModel.has(exactModel)) byModel.set(exactModel, new Map());
    const bm = byModel.get(exactModel);
    if (!bm.has(body)) bm.set(body, []);
    bm.get(body).push({ year, origIndex, fullName, body, isRare, isSpecial, isOld, price });
  }
});

// Verify plottable groups contain zero rare specials, projects, replicas, customs, damaged, or >24m rows
let plottableGroups = 0;
for (const [mName, byBody] of byModel.entries()) {
  for (const [body, rows] of byBody.entries()) {
    const sorted = rows.slice().sort((a, b) => a.year - b.year);
    const clusters = [];
    for (const r of sorted) {
      if (!clusters.length || r.year - clusters[clusters.length - 1][0].year > 10) clusters.push([r]);
      else clusters[clusters.length - 1].push(r);
    }
    for (const cl of clusters) {
      if (cl.length >= 5) {
        plottableGroups++;
        for (const r of cl) {
          if (r.isRare || r.isSpecial || r.isOld || r.price < 500) {
            failures.push(`Plottable group ${mName} (${body}) leaked blocked row orig=${r.origIndex}`);
          }
        }
      }
    }
  }
}

notes.push(`Total rows verified: ${R.length}`);
notes.push(`Blank-model rows handled as "Model not recorded": ${blankModels}`);
notes.push(`Pre-2015 low-km rows flagged "Check odo reading" (<= 20 km): ${lowKmPre2015}`);
notes.push(`Rare factory specials hard-excluded from price line: ${rareSpecials}`);
notes.push(`Projects/replicas/customs/damaged hard-excluded from price line: ${hazardOrProject}`);
notes.push(`Clean plottable alike groups at current date: ${plottableGroups}`);

if (failures.length) {
  console.error('FAIL validate-sales.mjs:');
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}

console.log('PASS validate-sales.mjs');
for (const n of notes) console.log('  * ' + n);
