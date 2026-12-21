import { events } from './shared.js';

export async function api(action, data = {}) {
  let response, body;
  try {
    response = await fetch('/api/' + action, {
      method: 'POST', mode: 'same-origin', credentials: 'same-origin', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(24000),
    });
    body = await response.json();
  } catch {
    throw Error('Could not reach Motif. Check your connection and try again. Local downloads are still available.');
  }
  if (!response.ok) throw Error(body.error || 'Try again later.');
  return body;
}

export const optOutKey = 'motif-disable-counts';
export const privateBrowser = () => navigator.globalPrivacyControl || navigator.doNotTrack === '1';
export function optedOut() {
  try { return privateBrowser() || localStorage.getItem(optOutKey) === '1'; }
  catch { return true; }
}

// One count per event type per document. No cookie, page location, browser
// ID, user or project data. A failed count must never affect an edit or save.
export function counter() {
  const seen = new Set();
  return (event) => {
    if (!events.includes(event) || seen.has(event) || optedOut() || !navigator.onLine) return;
    seen.add(event);
    fetch('/api/count', {
      method: 'POST', mode: 'same-origin', redirect: 'error', credentials: 'omit',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event }),
      referrerPolicy: 'no-referrer', keepalive: true,
    }).catch(() => {});
  };
}
