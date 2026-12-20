import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const html = pathToFileURL(resolve(process.argv[2] || '.', 'Motif.html')).href;

export async function openProject(page, project) {
  await page.setInputFiles('#file', {
    name: 'project.motif.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(project)),
  });
  await page.waitForFunction((title) => document.getElementById('title').innerText === title, project.title);
}

export async function download(page, button) {
  const received = page.waitForEvent('download');
  await button.click();
  const file = await received;
  const data = readFileSync(await file.path());
  return { name: file.suggestedFilename(), data, text: data.toString('utf8') };
}

export async function exported(page, name) {
  await page.click('#export');
  return page.locator('#popover button').filter({ hasText: name });
}

export async function proof(page) {
  await (await exported(page, 'Publication export')).click();
  await page.locator('#proofGraphic svg').first().waitFor();
}

export async function chooseMenu(page, name, item) {
  await page.click('[data-menu=' + name + ']');
  await page.locator('#popover button').filter({ hasText: item }).click();
}
