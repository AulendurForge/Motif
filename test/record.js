// Capture actual browser interactions with a visible pointer for the README.
import { mkdirSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

export async function recordDemo(browser) {
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 792 } });
  page.setDefaultTimeout(4500);
  await page.goto(new URL('../Motif.html', import.meta.url).href);
  await page.waitForTimeout(320);
  const path = 'artifacts/demo';
  mkdirSync(path, { recursive: true });
  await page.evaluate(() => {
    const cursor = document.createElement('div');
    cursor.id = 'demoPointer';
    cursor.style.cssText =
      'position:fixed;z-index:100000;top:0;left:0;pointer-events:none;width:30px;height:35px;filter:drop-shadow(0 1px 2px #12244d44)';
    cursor.innerHTML =
      '<svg viewBox="0 0 30 36"><path fill="#15274d" stroke="white" stroke-width="2.1" stroke-linejoin="round" d="M2 1 L3 28 10 21 15 32 21 29 16 18 26 18Z"/></svg>';
    document.body.append(cursor);
  });
  let previous = { x: 825, y: 675 },
    frame = 0,
    pressed = false;
  async function snap(repeat = 1) {
    await page.evaluate(
      ({ x, y, down }) => {
        const el = document.getElementById('demoPointer');
        el.style.transform = 'translate(' + (x - 2) + 'px,' + (y - 2) + 'px)';
        el.style.filter = down ? 'drop-shadow(0 0 5px #1155ee)' : 'drop-shadow(0 1px 2px #12244d44)';
        el.querySelector('path').setAttribute('fill', down ? '#1757da' : '#15274d');
      },
      { ...previous, down: pressed },
    );
    const png = await page.screenshot();
    for (let i = 0; i < repeat; i++)
      writeFileSync(path + '/' + String(frame++).padStart(4, '0') + '.png', png);
  }
  const center = async (selector) => {
    const b = await page.locator(selector).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  async function move(to, count = 10) {
    const dest = typeof to === 'string' ? await center(to) : to;
    const from = previous;
    for (let i = 1; i <= count; i++) {
      const t = (1 - Math.cos((Math.PI * i) / count)) / 2;
      previous = {
        x: Math.round(from.x + (dest.x - from.x) * t),
        y: Math.round(from.y + (dest.y - from.y) * t),
      };
      await page.mouse.move(previous.x, previous.y);
      await snap();
    }
  }
  async function click(selector, delay, steps = 10) {
    await move(selector, steps);
    await page.mouse.down();
    pressed = true;
    await snap(2);
    await page.mouse.up();
    pressed = false;
    await page.waitForTimeout(100);
    await snap(delay);
  }
  const mek = '[data-node="mek"]',
    erk = '[data-node="erk"]';
  await snap(12);
  await move(mek, 13);
  await page.mouse.down();
  pressed = true;
  await snap(3);
  await move({ x: previous.x - 82, y: previous.y - 21 }, 15);
  await page.mouse.up();
  pressed = false;
  await page.waitForTimeout(100);
  await snap(7);
  const position = await page.locator(mek).getAttribute('transform');
  await click('#assistant', 8, 17);
  await click('[data-preset="0"]', 17);
  await click('#apply', 8);
  assert.equal(await page.locator(mek).getAttribute('transform'), position);
  assert.match(await page.locator(erk).textContent(), /ERK1\/2/);
  const box = await page.locator('#sheet').boundingBox();
  await click({ x: box.x + box.width * 0.71, y: box.y + 49 }, 13, 12);
  await page.close();
  console.log('Captured ' + frame + ' frames. Encode with npm run encode-demo.');
}
