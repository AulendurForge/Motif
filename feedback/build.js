import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { writeSite } from '../site/build.js';
import { categories } from './model.js';

const icons = {
  bug: 'M6 10a6 6 0 0 1 12 0v4a6 6 0 0 1-12 0ZM6 10h12m-6 0v10M9 5 7 2m8 3 2-3M3 7l3 3m12 0 3-3M3 13h3m12 0h3M3 19l3-3m12 0 3 3',
  feature: 'M9 17h6m-5 4h4M9 14c0-2-3-2-3-6a6 6 0 1 1 12 0c0 4-3 4-3 6Z',
  artwork: 'm14 5 4-3 4 4-3 4-8 7-5-5ZM6 12l-3 4-1 6 6-1 3-4M14 5l5 5',
  science: 'M9 3h6m-5 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
  general: 'M6 3h12q3 0 3 3v9q0 3-3 3h-7l-7 3V6q0-3 2-3ZM8 9h9m-9 4h5',
};

export async function feedbackFiles() {
  const choices = ['general', 'bug', 'feature', 'artwork', 'science'].map((key) =>
    `<label class="option"><input type="radio" name="category" value="${key}"${key === 'general' ? ' checked' : ''}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7"><path d="${icons[key]}"/></svg>${categories[key].title}</label>`
  ).join('\n');
  const form = await build({ entryPoints: ['feedback/form.js'], format: 'esm', bundle: true, write: false, minify: true });
  return new Map([
    ['index.html', readFileSync('feedback/index.html', 'utf8').replace('{{choices}}', choices)],
    ['form.css', readFileSync('feedback/form.css')],
    ['form.js', form.outputFiles[0].contents],
    ['mark.svg', readFileSync('docs/brand/mark.svg')],
    ['_headers', `/*
  Content-Security-Policy: default-src 'none'; script-src 'self' https://challenges.cloudflare.com; style-src 'self'; frame-src https://challenges.cloudflare.com; connect-src 'self' https://challenges.cloudflare.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Cache-Control: no-store
  X-Robots-Tag: noindex
`],
  ]);
}

if (import.meta.main) {
  writeSite(await feedbackFiles(), 'artifacts/feedback');
  console.log('Built the isolated feedback form in artifacts/feedback');
}
