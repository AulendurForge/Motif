import { counter, optOutKey, optedOut, privateBrowser } from './client.js';
import { sources } from './shared.js';

const preference = document.getElementById('usage-choice');
if (preference) {
  const button = document.getElementById('usage-toggle');
  function show() {
    preference.textContent = privateBrowser() ? 'Your browser has requested privacy. Counts are off.' :
      optedOut() ? 'Anonymous counts are off for this browser.' : 'Anonymous counts are on for this browser.';
    button.textContent = optedOut() ? 'Allow anonymous counts' : 'Turn off anonymous counts';
    button.hidden = !!privateBrowser();
  }
  button.onclick = () => {
    try {
      if (optedOut()) localStorage.removeItem(optOutKey);
      else localStorage.setItem(optOutKey, '1');
      show();
    } catch { preference.textContent = 'This browser blocks storage. Counts stay off.'; }
  };
  show();
} else {
  const count = counter();
  const via = new URL(location.href).searchParams.get('via');
  const visit = () => {
    if (document.visibilityState !== 'visible') return;
    count('visit');
    if (sources.includes(via)) count(via);
  };
  document.addEventListener('visibilitychange', visit);
  visit();
  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    if (e.target.closest('#export-format,#save-demo,#print-poster')) count('sample');
    const a = e.target.closest('a');
    if (a?.href.endsWith('/download/Motif.html')) count('html');
    if (a?.href.endsWith('/download/Motif.zip')) count('kit');
  });
}
