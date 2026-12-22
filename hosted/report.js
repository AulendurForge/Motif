// An operator-only, read-only report. Wrangler uses the local Cloudflare
// login. This code and the generated report never enter the site directory.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { events } from './shared.js';
import pkg from '../package.json' with { type: 'json' };

const { vars } = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));

export const query = `SELECT 'event' AS kind, day, event AS name, total FROM usage
    WHERE day >= date('now','-89 days')
  UNION ALL SELECT 'school','',school,count(*) FROM users GROUP BY school
  UNION ALL SELECT 'account',date(created,'unixepoch'),'',count(*) FROM users
    WHERE created >= unixepoch(date('now','-89 days')) GROUP BY date(created,'unixepoch')
  UNION ALL SELECT 'stored','',key,value FROM json_each((
    SELECT json_object('projects',count(*),'owners',count(DISTINCT user_id),'bytes',coalesce(sum(bytes),0)) FROM projects
  ))`;

const labels = {
  visit: 'Home page', editor: 'Editor opened', edit: 'Figure edited', save: 'Local save', online: 'Online save',
  export: 'Image exported', sample: 'Example download / print', html: 'Offline HTML click', kit: 'Offline ZIP click',
  bmb: 'BMB link', unmc: 'UNMC link', friends: 'Friends link',
};
const html = (text) => String(text).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const number = (n) => Number(n).toLocaleString('en-US');
const utc = (date) => date.toISOString().slice(0, 10);

const assets = ['Motif.html', 'Motif.zip'];

// A new release gets new GitHub asset counters. Keep all versions in the
// report, and compare unchanged asset IDs to the first local observation.
export function downloads(releases) {
  return releases.filter((r) => !r.draft && !r.prerelease).map((r) => ({
    tag: r.tag_name, files: assets.map((name) => {
      const file = r.assets.find((a) => a.name === name);
      return file ? { id: file.id, count: file.download_count } : null;
    }),
  })).filter((r) => r.files.some(Boolean));
}

function downloadTable(versions, baseline) {
  if (!versions?.length) return '<p>Download totals unavailable. Refresh the report to retry GitHub.</p>';
  const row = (label, cells) => `<tr><th scope="row">${html(label)}</th>${cells.map((n) =>
    '<td>' + (n == null ? '—' : number(n)) + '</td>').join('')}</tr>`;
  const columns = assets.map((_, i) => versions.map((r) => r.files[i]).filter(Boolean));
  const total = columns.map((files) => files.reduce((n, f) => n + f.count, 0));
  const since = baseline && columns.map((files) => files.reduce((n, f) =>
    n + Math.max(0, f.count - (baseline.counts[f.id] ?? 0)), 0));
  return `<table><thead><tr><th>Release</th><th>Motif.html</th><th>Motif.zip</th></tr></thead><tbody>
    ${versions.map((r) => row(r.tag, r.files.map((f) => f?.count))).join('')}
    </tbody><tfoot>${row('Total', total)}${since ? row('Since first report', since) : ''}</tfoot></table>
    ${baseline ? '<p>First comparison on this device · ' + html(baseline.at) + '</p>' : ''}`;
}

export function renderReport(rows, versions, now = new Date(), baseline) {
  const schools = rows.filter((r) => r.kind === 'school').sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const accounts = schools.reduce((total, row) => total + row.total, 0);
  const stored = Object.fromEntries(rows.filter((r) => r.kind === 'stored').map((r) => [r.name, r.total]));
  const days = Array.from({ length: 90 }, (_, i) => utc(new Date(+now - i * 86400000)));
  const counts = new Map(rows.filter((r) => r.kind === 'event').map((r) => [r.day + r.name, r.total]));
  const sum = (event, span) => days.slice(0, span).reduce((total, day) => total + (counts.get(day + event) || 0), 0);
  const display = (title, count) => `<div><dt>${title}</dt><dd>${number(count)}</dd></div>`;
  const periods = [1, 7, 30, 90];
  const max = Math.max(1, ...events.map((event) => sum(event, 7)));
  const activity = events.map((event) => `<tr><th scope="row">${labels[event]}</th>${
    periods.map((n) => `<td>${number(sum(event, n))}</td>`).join('')}
    <td class="bar"><meter value="${sum(event, 7)}" max="${max}"></meter></td></tr>`).join('');
  const history = days.map((day) => `<tr><th>${day}</th>${events.map((event) =>
    `<td>${number(counts.get(day + event) || 0)}</td>`).join('')}</tr>`).join('');
  const recent = rows.filter((r) => r.kind === 'account' && r.day >= days[6]).reduce((n, r) => n + r.total, 0);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Motif · Usage report</title>
<style>
*{box-sizing:border-box}body{background:#f6f8fa;font:16px/1.48 -apple-system,BlinkMacSystemFont,Arial,sans-serif;color:#172b4b;margin:0}
main{width:min(1000px,94%);margin:auto;padding:32px 0}header,.pair,dl{display:flex;flex-wrap:wrap;gap:16px}header{align-items:center;justify-content:space-between}
small,p,dt{color:#4b5e73}p{font-size:.91rem;margin-bottom:0}h1{font-size:2.15rem;letter-spacing:-.04em}h1,h2,dd{margin:0}h2{font-size:1.18rem;margin:0 0 12px}
dl,section,details{background:white;padding:22px;border:1px solid #d8e1e9;border-radius:15px;margin:17px 0;overflow:auto}
dl{background:#162b4a;border:0}dl div{flex:1 1 130px}dt{color:#d6e3f5;font-size:.87rem}dd{font-size:1.9rem;font-weight:600;color:white}
.pair section{flex:1 1 300px;margin:0}table{width:100%;border-collapse:collapse;font-size:.93rem;font-variant-numeric:tabular-nums}
th,td{padding:.45rem .32rem;text-align:right;border-bottom:1px solid #e5ebf0}th:first-child{text-align:left}thead th{color:#597089;font-size:.8rem}
tfoot{font-weight:600;color:#116b61}code{overflow-wrap:anywhere}
.bar{width:22%}meter{width:100%;height:15px}meter::-webkit-meter-optimum-value{background:#118572}summary{font-weight:600;cursor:pointer}b{color:#116b61}
@media(max-width:630px){th,td{font-size:.8rem}.bar{display:none}section,dl,details{padding:13px}main{padding:14px 0}}
</style><main><header><div><b>MOTIF &nbsp; / &nbsp; PRIVATE REPORT</b><h1>Web activity</h1></div>
<small>Updated ${now.toISOString().slice(0,16).replace('T', ' ')} UTC</small></header>
<dl>${display('Visits · 7 days',sum('visit',7))}${display('Editor opens · 7 days',sum('editor',7))}
${display('Edited · 7 days',sum('edit',7))}${display('Accounts',accounts)}${display('Saved online',stored.projects ?? 0)}</dl>
<section><h2>What people did</h2><table><thead><tr><th>Action</th><th>Today</th><th>7 days</th><th>30 days</th><th>90 days</th><th class="bar">7-day volume</th></tr></thead><tbody>${activity}</tbody></table>
<p>Each action counts at most once per page load. An editor open can come from a direct link. A single visitor can open several tabs. Periods include the current UTC day. Privacy settings, bots and connectivity affect these totals.</p>
<p>For group totals, share <code>${html(vars.APP_ORIGIN)}/?via=bmb</code>, <code>?via=unmc</code> or <code>?via=friends</code>. Those views are included in home page visits. A forwarded link retains its label.</p></section>
<div class="pair"><section><h2>Accounts by school domain</h2>
${schools.length ? `<table>${schools.map((s) => `<tr><th scope="row">${html(s.name)}</th><td>${number(s.total)}</td></tr>`).join('')}</table>` : '<p>No current accounts.</p>'}
<p>${number(recent)} current ${recent === 1 ? 'account' : 'accounts'} created in the past 7 days. Domains are self-reported. Activity totals cannot be traced to a school or individual.</p>
<p>${number(stored.owners ?? 0)} ${stored.owners === 1 ? 'account has' : 'accounts have'} saved projects, using ${((stored.bytes ?? 0) / 1048576).toFixed(2)} MiB in total.</p></section>
<section><h2>GitHub downloads</h2>${downloadTable(versions, baseline)}
<p>GitHub counts downloads across public releases, including direct links, tests and automated traffic. The click totals above measure requests to start a download from the site. Adding these numbers together would double count some activity.</p></section></div>
<details><summary>Daily activity · 90 days</summary><table><thead><tr><th>Date (UTC)</th>${events.map((key) => `<th>${labels[key]}</th>`).join('')}</tr></thead><tbody>${history}</tbody></table></details>
<p>Run <code>npm run usage</code> to update this private snapshot. This report contains no emails, project titles or identifiers.</p></main></html>`;
}

async function releaseStats() {
  const endpoint = 'https://api.github.com/repos' + new URL(pkg.homepage).pathname + '/releases?per_page=100&page=';
  const releases = new Map(), signal = AbortSignal.timeout(10000);
  for (let page = 1; ; page++) {
    const response = await fetch(endpoint + page, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'motif-release-report' },
      redirect: 'error', signal,
    });
    if (!response.ok) return;
    const batch = await response.json();
    for (const r of batch) releases.set(r.id, r);
    if (batch.length < 100) return downloads([...releases.values()]);
  }
}

function firstReport(versions, now) {
  if (!versions?.length) return;
  const file = 'artifacts/Motif-download-baseline.json';
  if (existsSync(file)) {
    try {
      const saved = JSON.parse(readFileSync(file, 'utf8'));
      if (saved?.at && saved?.counts) return saved;
    } catch {}
    console.warn('Could not read the local download baseline. Showing current counts only.');
    return;
  }
  const counts = Object.fromEntries(versions.flatMap((r) => r.files).filter(Boolean).map((f) => [f.id, f.count]));
  const base = { at: now.toISOString().slice(0,16).replace('T', ' ') + ' UTC', counts };
  writeFileSync(file, JSON.stringify(base) + '\n', { flag: 'wx', mode: 0o600 });
  return base;
}

if (import.meta.main) {
  const local = process.argv.includes('--local');
  const cli = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
  const scope = local ? ['--local', '--persist-to', 'artifacts/qa/cloud-state'] : ['--remote'];
  try {
    const [{ stdout }, versions] = await Promise.all([
      promisify(execFile)(process.execPath, [cli, 'd1', 'execute', 'motif-web', ...scope, '--command', query, '--json'],
        { timeout: 45000, maxBuffer: 4194304 }),
      local ? undefined : releaseStats().catch(() => undefined),
    ]);
    const rows = JSON.parse(stdout)[0].results;
    mkdirSync('artifacts', { recursive: true });
    const name = local ? 'artifacts/qa/usage-test.html' : 'artifacts/Motif-usage.html';
    const now = new Date();
    writeFileSync(name, renderReport(rows, versions, now, firstReport(versions, now)), { mode: 0o600 });
    console.log('Saved private report to ' + name);
    if (versions?.length) for (const [i, name] of assets.entries())
      console.log(name, '·', versions.reduce((n, v) => n + (v.files[i]?.count ?? 0), 0), 'GitHub downloads across releases');
    console.log('Current account count', rows.filter((r) => r.kind === 'school').reduce((n, r) => n + r.total, 0));
  } catch {
    console.error('Could not read Motif usage. Confirm the Cloudflare account with npx wrangler whoami and check the D1 migration. No updated report was written.');
    process.exitCode = 1;
  }
}
