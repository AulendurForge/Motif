// Browser-level checks with disposable credentials and synthetic figures.
// Use a local Worker unless an operator explicitly selects the public site.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { download, chooseMenu, exported } from './browser-actions.js';
import { renderReport } from '../hosted/report.js';

const origin = process.argv[2] || 'http://localhost:43142';
const live = origin.startsWith('https://');
if (!/^https:\/\/[a-z0-9.-]+$|^http:\/\/localhost:\d+$/.test(origin)) throw Error('Supply a local or HTTPS origin.');
const output = 'artifacts/qa/hosted';
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [], accounts = [], counts = [], acceptedCounts = [];
const email = 'motif-test@example.edu';
const shots = async (page, label) => {
  for (const [width, height] of [[1440, 960], [390, 850], [320, 864], [910, 860]]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: output + '/' + label + '-' + width + '.png' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ' overflow at ' + width);
  }
  await page.setViewportSize({width: 1380, height: 900});
};
async function client() {
  const context = await browser.newContext({ viewport: { width: 1380, height: 900 } });
  const page = await context.newPage();
  if (live) await context.addInitScript(() => { localStorage.setItem('motif-disable-counts', '1'); });
  page.setDefaultTimeout(live ? 26000 : 8500);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (event) => {
    if (/Content Security Policy|Content-Security-Policy/i.test(event.text())) errors.push(event.text().slice(0, 150));
  });
  page.on('request', (req) => {
    if (/^(blob|data):/.test(req.url())) return;
    const url = new URL(req.url());
    if (url.origin !== origin) errors.push('Unexpected request ' + url.origin);
    if (req.postData()?.includes(email)) errors.push('Full email sent');
    if (url.pathname === '/api/count') {
      counts.push(req.postDataJSON().event);
      if (Object.keys(req.postDataJSON()).join() !== 'event' || req.headers().referer) errors.push('Excess event data');
    }
  });
  page.on('response', (res) => {
    if (new URL(res.url()).pathname !== '/api/count') return;
    if (res.status() !== 204) errors.push('Counter returned ' + res.status());
    else acceptedCounts.push(res.request().postDataJSON().event);
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', { options: {
    protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true,
    automaticPresenceSimulation: true, isUserVerified: true,
  } });
  return page;
}
async function go(page, route) {
  // A keepalive request can complete after its page has gone away. Collect
  // the response on the original document before changing pages in the test.
  while (!live && acceptedCounts.length < counts.length && !errors.length)
    await page.waitForResponse((res) => new URL(res.url()).pathname === '/api/count');
  return page.goto(origin + route);
}
async function ready(page, selector) {
  await page.locator(':is(' + selector + '):visible, #status.error:visible').first().waitFor();
  if (await page.isVisible('#status.error')) throw new Error(await page.innerText('#status'));
}
async function signup(page) {
  await go(page, '/account/');
  await ready(page, '#welcome');
  if (!accounts.length) await shots(page, 'signup');
  await page.fill('#school', email);
  await page.click('#continue');
  await ready(page, '#library');
  accounts.push(page);
  const cookies = await page.context().cookies();
  const session = cookies.find((c) => c.name === '__Host-motif');
  assert.ok(session?.httpOnly && session.secure && session.sameSite === 'Strict');
  assert.match(await page.textContent('#identity'), /example\.edu/);
  return page.innerText('#identity');
}
async function logout(page) {
  await page.click('#out');
  await ready(page, '#welcome');
}
async function login(page) {
  await page.click('#return');
  await page.click('#continue');
  await ready(page, '#library');
}
async function closeAccount(page) {
  await go(page, '/account/');
  await ready(page, '#library, #welcome');
  if (await page.isVisible('#welcome')) await login(page);
  await page.click('summary');
  await page.click('#close-account');
  await page.click('#accept');
  await ready(page, '#welcome');
  assert.match(await page.textContent('#status'), /deleted/);
  assert.ok(!(await page.context().cookies()).some((c) => c.name === '__Host-motif'));
  accounts.splice(accounts.indexOf(page), 1);
}
async function saveDialog(page) {
  await chooseMenu(page, 'file', 'Save online');
  await page.locator('#onlineDestination').waitFor();
}
async function save(page) {
  const response = page.waitForResponse((r) => r.url().endsWith('/api/save'));
  await page.click('#modal .primary');
  const r = await response;
  assert.equal(r.status(), 200, r.ok() ? '' : await r.text());
  await page.locator('#dialog').waitFor({ state: 'hidden' });
}
async function rename(page, title) {
  await page.click('#title');
  await page.fill('#modal input[name="title"]', title);
  await page.click('#modal .primary');
  await page.waitForFunction((t) => document.getElementById('title').textContent === t, title);
}
async function checkMove() {
  const { vars } = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'));
  const previous = live && origin === vars.APP_ORIGIN && vars.LEGACY_ORIGIN;
  if (live && !previous) return;
  const page = await browser.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  if (previous) {
    await page.addInitScript(() => localStorage.setItem('motif-disable-counts', '1'));
    const home = '/?via=unmc&format=poster#examples';
    await page.goto(previous + home);
    await page.locator('[data-format=poster][aria-pressed=true]').waitFor();
    assert.equal(page.url(), origin + home);
    await page.goto(previous + '/editor/#blank');
    await page.locator('#sheet svg').first().waitFor();
    assert.equal(page.url(), origin + '/editor/#blank');
    assert.equal(await page.locator('#sheet [data-node]').count(), 0);
    const blocked = await page.request.post(previous + '/api/me', {
      headers: { Origin: previous }, data: {}, maxRedirects: 0,
    });
    assert.equal(blocked.status(), 403);
    assert.equal(blocked.headers().location, undefined);
    console.log('Verified old invitations, editor fragments and refusal to redirect account requests.');
  }
  const requests = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) requests.push(request.url());
  });
  const url = (previous || origin) + '/editor/?recover=local';
  await page.goto(url);
  await page.locator('#enableRecovery').waitFor();
  assert.equal(page.url(), url);
  await page.click('#enableRecovery');
  await page.locator('#checkpoint').waitFor();
  await page.click('#cancel');
  await rename(page, 'Recovered locally');
  await page.waitForFunction(() => document.getElementById('sync').innerText.includes('Draft saved'));
  page.once('dialog', (dialog) => dialog.accept());
  await page.reload();
  await page.locator('.recentCopy[data-kind=draft] .restore').click();
  await page.waitForFunction(() => document.getElementById('title').textContent === 'Recovered locally');
  assert.equal(JSON.parse((await download(page, page.locator('#save'))).text).title, 'Recovered locally');
  await page.click('[data-menu=file]');
  assert.doesNotMatch(await page.innerText('#popover'), /Save online/);
  assert.deepEqual(requests, []);
  await page.close();
  console.log('Restored and downloaded a local draft without contacting the account or counting APIs.');
}
const title = 'Motif synthetic · ERK';
try {
  await checkMove();
  if (!live) {
    // Use synthetic totals so screenshots cannot reveal real school counts.
    const report = await browser.newPage();
    const day = new Date().toISOString().slice(0, 10);
    await report.setContent(renderReport([
      { kind: 'event', day, name: 'visit', total: 31 },
      { kind: 'event', day, name: 'editor', total: 18 },
      { kind: 'event', day, name: 'edit', total: 13 },
      { kind: 'event', day, name: 'online', total: 4 },
      { kind: 'school', name: 'example.edu', total: 5 },
      { kind: 'stored', name: 'projects', total: 4 },
      { kind: 'stored', name: 'owners', total: 3 },
      { kind: 'stored', name: 'bytes', total: 99888 },
    ], [{ tag: 'v1.0', files: [{ id: 1, count: 8 }, { id: 2, count: 3 }] }],
    new Date(), { at: day + ' UTC', counts: { 1: 7, 2: 2 } }));
    await shots(report, 'report');
    await report.click('summary');
    assert.equal(await report.locator('details tbody tr').count(), 90);
    await report.close();
  }
  const page = await client();
  await go(page, '/?via=bmb');
  await page.locator('#expand-figure').waitFor();
  await shots(page, 'home');
  assert.ok(await page.isVisible('.account-link'));
  if (!live) {
    // Keep the actual release links and trusted clicks. Prevent navigation so
    // these tests never add to GitHub's real download totals.
    await page.evaluate(() => {
      for (const a of document.querySelectorAll('.kit a')) a.addEventListener('click', (e) => e.preventDefault());
    });
    for (const selector of ['.kit .button span', '.kit a.kit-link']) {
      await page.click(selector);
      await page.click(selector);
    }
    await download(page, page.locator('#export-format'));
    assert.equal(counts.filter((name) => name === 'html').length, 1);
    assert.equal(counts.filter((name) => name === 'kit').length, 1);
  }
  for (const [source, layout] of [['unmc', 'poster'], ['friends', 'nature'], ['unknown', 'ijms']]) {
    const seen = counts.length;
    await go(page, '/?via=' + source + '&format=' + layout);
    await page.locator('[data-format=' + layout + '][aria-pressed=true]').waitFor();
    assert.equal(await page.locator('#edit-format').evaluate((link) => link.href), origin + '/editor/#cell/' + layout);
    const expected = source === 'unknown' ? ['visit'] : [source, 'visit'].sort();
    assert.deepEqual(counts.slice(seen).sort(), live ? [] : expected);
  }
  if (!live) {
    await go(page, '/privacy/');
    await page.click('#usage-toggle');
    assert.match(await page.innerText('#usage-choice'), /are off/);
    const seen = counts.length;
    await go(page, '/editor/#blank');
    await page.locator('#sheet svg').first().waitFor();
    await rename(page, 'Local private sample');
    await download(page, page.locator('#save'));
    assert.equal(counts.length, seen);
    await go(page, '/privacy/');
    await page.click('#usage-toggle');
    assert.match(await page.innerText('#usage-choice'), /are on/);
    for (const [pref, value] of [['globalPrivacyControl', true], ['doNotTrack', '1']]) {
      const optOut = await client();
      await optOut.addInitScript(([name, value]) => Object.defineProperty(navigator, name, { value }), [pref, value]);
      await go(optOut, '/?via=bmb');
      await optOut.locator('#expand-figure').waitFor();
      await go(optOut, '/privacy/');
      assert.ok(await optOut.isHidden('#usage-toggle'));
      assert.match(await optOut.innerText('#usage-choice'), /Counts are off/);
      assert.equal(counts.length, seen);
      await optOut.context().close();
    }
  }
  console.log('Checked public pages and anonymous editor access.');
  const first = await signup(page);
  console.log('Created a test passkey and a secure session.');
  await page.click('#empty a');
  await page.locator('#sheet [data-node=mek]').waitFor();
  await rename(page, title);
  await saveDialog(page);
  await page.screenshot({ path: output + '/save.png' });
  await save(page);
  const local = JSON.parse((await download(page, page.locator('#save'))).text);
  await download(page, await exported(page, 'Editable SVG'));
  await go(page, '/account/');
  await ready(page, '#library');
  assert.equal(await page.textContent('#list a'), title);
  const link = await page.getAttribute('#list a', 'href');
  const route = new URL(link, page.url()).pathname + new URL(link, page.url()).hash;
  const id = route.split('/').at(-1);
  await shots(page, 'library');
  assert.deepEqual(JSON.parse((await download(page, page.locator('#list button').first())).text), local);
  await logout(page);
  await login(page);
  assert.equal(await page.innerText('#identity'), first);
  await page.click('#list a');
  await page.waitForFunction((t) => document.getElementById('title').textContent === t, title);
  assert.deepEqual(JSON.parse((await download(page, page.locator('#save'))).text), local);
  assert.match(await page.innerText('#sync'), /Online copy/);
  await rename(page, title + ' revised');
  await download(page, page.locator('#save'));
  assert.match(await page.innerText('#sync'), /Local copy/);
  await saveDialog(page);
  assert.equal(await page.inputValue('#onlineDestination'), id);
  await save(page);
  assert.match(await page.innerText('#sync'), /Online copy/);
  console.log('Saved, downloaded, signed out, signed back in, reopened and revised a two-panel project.');
  const other = await client();
  const second = await signup(other);
  assert.notEqual(first, second);
  assert.equal(await other.locator('#list a').count(), 0);
  await go(other, route);
  await other.locator('#dialog').waitFor();
  assert.match(await other.textContent('#modal'), /Couldn’t open/);
  assert.notEqual(await other.textContent('#title'), title + ' revised');
  await other.click('#cancel');
  await closeAccount(other);
  console.log('A different passkey with an identical label could not open the first account’s copy.');
  await go(page, '/account/');
  await ready(page, '#library');
  assert.equal(await page.textContent('#list a'), title + ' revised');
  await page.click('#list .danger');
  await page.click('#cancel');
  assert.equal(await page.locator('#list li').count(), 1);
  await page.click('#list .danger');
  await page.click('#accept');
  await page.locator('#empty').waitFor();
  await closeAccount(page);
  assert.deepEqual(errors, []);
  if (!live) {
    for (const event of ['visit', 'editor', 'edit', 'save', 'online', 'export', 'sample', 'html', 'kit', 'bmb', 'unmc', 'friends'])
      assert.ok(acceptedCounts.includes(event), event);
    assert.deepEqual(acceptedCounts.sort(), counts.sort());
    console.log('Verified all 12 counters, group attribution and duplicate click suppression without contacting GitHub.');
  } else assert.deepEqual(counts, []);
  console.log('Deleted test projects, accounts and sessions. Confirmed usage choices, email privacy and same-origin requests.');
} catch (e) {
  for (const [i, page] of browser.contexts().flatMap((c) => c.pages()).entries()) {
    await page.screenshot({ path: output + '/error-' + i + '.png' }).catch(() => {});
    console.log('Browser check', i, new URL(page.url()).pathname, errors);
  }
  throw e;
} finally {
  for (const page of [...accounts]) {
    await closeAccount(page).catch(() => console.error('Could not finish disposable account cleanup.'));
  }
  await browser.close();
}
