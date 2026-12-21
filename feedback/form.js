import { browserFamily, categories, messageLimit, setupLabel, validateReport } from './model.js';
import { feedbackContext } from '../src/feedback-link.js';

const id = (name) => document.getElementById(name);
const form = id('report');
const setup = { ...feedbackContext(location.hash), browser: browserFamily(navigator.userAgent) };
const send = id('send');
const instructions = id('status');
const retry = id('retry');
const error = id('error');
const message = id('message');
const email = id('email');
const reply = id('reply');
let pending = false, verification = '', widget, previous;
function category() { return form.elements.category.value; }
function updatePrompt() {
  const topic = categories[category()];
  id('prompt').textContent = topic.prompt;
  id('hint').textContent = topic.hint;
}
function count() {
  message.setCustomValidity('');
  id('count').textContent = message.value.length + ' / ' + messageLimit;
}
function showContact() {
  id('contact').hidden = email.disabled = !reply.checked;
  email.required = reply.checked;
  if (reply.checked) email.focus();
}
id('setupText').textContent = setupLabel(setup);
id('choices').addEventListener('change', updatePrompt);
message.addEventListener('input', count);
reply.addEventListener('change', showContact);
form.hidden = false;
updatePrompt();
count();
showContact();

function checkToken(value, status, canRetry = false) {
  verification = value;
  instructions.textContent = status;
  instructions.hidden = !status;
  retry.hidden = !canRetry;
  send.disabled = pending || !value;
}
function checkFailed() {
  checkToken('', 'The spam check could not finish. Allow challenges.cloudflare.com or try again.', true);
}
async function startCheck() {
  checkToken('', 'Loading spam check…');
  try {
    const config = await fetch('/api/config', { credentials: 'omit', signal: AbortSignal.timeout(10000) });
    if (!config.ok) {
      checkToken('', 'Private feedback is temporarily unavailable. Your text stays in this tab.', true);
      return;
    }
    const { sitekey } = await config.json();
    if (!window.turnstile) await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timer = setTimeout(() => { script.remove(); reject(); }, 15000);
      script.onload = () => { clearTimeout(timer); resolve(); };
      script.onerror = () => { clearTimeout(timer); script.remove(); reject(); };
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      document.head.append(script);
    });
    if (widget !== undefined) window.turnstile.remove(widget);
    widget = window.turnstile.render('#challenge', {
      sitekey, action: 'feedback', size: id('challenge').parentElement.clientWidth < 308 ? 'compact' : 'flexible',
      'response-field': false, retry: 'never',
      callback: (value) => checkToken(value, ''),
      'error-callback': () => { checkFailed(); return true; },
      'expired-callback': () => checkToken('', 'Refreshing spam check…', true),
      'timeout-callback': checkFailed,
    });
    if (!verification && retry.hidden) checkToken('', '');
  } catch { checkFailed(); }
}
retry.addEventListener('click', startCheck);

function reference() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return 'MF-' + [...bytes].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
}
const warnings = {
  invalid: 'Check the message and reply email, then try again.',
  size: 'Please shorten your message and try again.',
  verification: 'The spam check expired. Complete it again to send your message.',
  'slow-down': 'Too many attempts. Please wait a minute and try again.',
};
function warning(text) {
  error.textContent = text;
  error.hidden = false;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (pending || !verification) return;
  error.hidden = true;
  const input = {
    category: category(), message: message.value.trim(), website: form.elements.website.value,
    ...(reply.checked ? { email: email.value.trim() } : {}),
    ...(id('setup').checked ? { setup } : {}),
  };
  if (input.message.length < 10) {
    message.setCustomValidity('Please add a little more detail (10 characters or more).');
    message.reportValidity();
    return;
  }
  const contents = JSON.stringify(input);
  if (previous?.contents !== contents) previous = { contents, id: reference() };
  const body = { ...input, reference: previous.id, verification };
  if (!validateReport(body)) {
    warning(warnings.invalid);
    return;
  }
  pending = id('fields').disabled = retry.disabled = send.disabled = true;
  id('sendLabel').textContent = 'Sending…';
  try {
    const response = await fetch('/api/feedback', {
      method: 'POST', credentials: 'omit', redirect: 'error', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(30000),
    });
    const result = await response.json();
    if (response.ok && result.reference === body.reference) {
      id('reference').textContent = result.reference;
      try { window.turnstile.remove(widget); } catch { id('challenge').replaceChildren(); }
      widget = undefined;
      verification = '';
      form.reset();
      previous = undefined;
      id('compose').hidden = true;
      id('sent').hidden = false;
      id('thanks').focus();
      return;
    }
    if (Object.hasOwn(warnings, result.error)) warning(warnings[result.error]);
    else throw Error('No receipt');
  } catch {
    warning('We couldn’t confirm delivery. Your message is still here. Retry without editing to reuse reference ' + body.reference + '.');
  }
  pending = id('fields').disabled = retry.disabled = false;
  id('sendLabel').textContent = 'Send privately';
  checkToken('', 'Refreshing spam check…');
  try { window.turnstile.reset(widget); } catch { checkFailed(); }
});
id('another').addEventListener('click', () => {
  pending = id('fields').disabled = retry.disabled = false;
  id('sendLabel').textContent = 'Send privately';
  id('reference').textContent = '';
  id('sent').hidden = true;
  id('compose').hidden = false;
  updatePrompt();
  count();
  showContact();
  id('title').focus();
  startCheck();
});
startCheck();
