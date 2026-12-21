import { startAuthentication, startRegistration, browserSupportsWebAuthn } from '@simplewebauthn/browser';
import { api } from './client.js';
import { maxProjects, validDomain } from './shared.js';

const el = (id) => document.getElementById(id);
const supported = browserSupportsWebAuthn() && window.isSecureContext;
let mode = location.hash === '#login' ? 'login' : 'register', busy = false, signedIn = false;
function message(text = '', error = false) {
  el('status').textContent = text;
  el('status').classList.toggle('error', error);
}

function action(task) {
  return async (event) => {
    event?.preventDefault();
    if (busy) return;
    busy = true;
    message();
    for (const button of document.querySelectorAll('button')) button.disabled = true;
    try { await task(); }
    catch (error) {
      message(error.message, true);
      el('status').scrollIntoView({ block: 'nearest' });
    } finally {
      busy = false;
      for (const button of document.querySelectorAll('button')) button.disabled = false;
      el('continue').disabled = !supported;
    }
  };
}

function choose(kind) {
  mode = kind;
  const register = kind === 'register';
  el('signup').hidden = el('school').disabled = !register;
  el('login').hidden = register;
  el('new').setAttribute('aria-pressed', register);
  el('return').setAttribute('aria-pressed', !register);
  el('action-title').textContent = register ? 'Create a free account' : 'Welcome back';
  el('continue').textContent = register ? 'Create passkey' : 'Sign in with passkey';
  if (!supported) message('This browser needs passkey support. Try a current browser or use the editor without an account.', true);
}
el('new').onclick = () => choose('register');
el('return').onclick = () => choose('login');

async function authenticate(kind) {
  const register = kind === 'register';
  const label = el('school').value.trim();
  const school = register ? label.split('@')[1]?.toLowerCase() : undefined;
  if (register && (!el('school').checkValidity() || !validDomain(school)))
    throw Error('Enter your full school email, such as name@unmc.edu.');
  const optionsJSON = await api('begin', { kind, school });
  if (register) {
    // A user-friendly credential name stays with the browser and passkey
    // manager. Only the generated random user handle authenticates a user.
    optionsJSON.user.name = optionsJSON.user.displayName = label;
  }
  message(register ? 'Save your passkey when prompted by your device.' : 'Confirm your passkey on your device.');
  let response;
  try {
    response = register ? await startRegistration({ optionsJSON }) : await startAuthentication({ optionsJSON });
  } catch {
    throw Error('The passkey step didn’t finish. Try again, or open the editor without signing in.');
  }
  await api('finish', { kind, response });
  el('school').value = '';
}

function confirmAction(title, text, label, onConfirm) {
  el('confirm-title').textContent = title;
  el('confirm-body').textContent = text;
  el('accept').textContent = label;
  el('cancel').onclick = () => el('confirm').close();
  el('accept').onclick = action(async () => {
    el('confirm').close();
    await onConfirm();
  });
  el('confirm').showModal();
}

function displayProject(p, owner) {
  const row = document.createElement('li'), head = document.createElement('div');
  const link = document.createElement('a'), details = document.createElement('small');
  link.textContent = p.title;
  link.href = '../editor/#saved/' + p.id;
  details.textContent = new Date(p.updated * 1000).toLocaleString() + ' · ' + Math.ceil(p.bytes / 1024) + ' KiB';
  head.append(link, details);
  const download = document.createElement('button'), remove = document.createElement('button');
  download.textContent = 'Download';
  download.setAttribute('aria-label', 'Download ' + p.title);
  download.onclick = action(async () => {
    const { project } = await api('open', { id: p.id });
    const file = document.createElement('a');
    file.href = URL.createObjectURL(new Blob([JSON.stringify(project)], { type: 'application/json' }));
    file.download = (project.title.replace(/[^A-Za-z0-9_-]+/g, '-') || 'Motif') + '.motif.json';
    file.click();
    setTimeout(() => URL.revokeObjectURL(file.href), 30000);
  });
  remove.className = 'danger';
  remove.textContent = 'Delete';
  remove.setAttribute('aria-label', 'Delete ' + p.title);
  remove.onclick = () => confirmAction('Delete online copy?', '“' + p.title +
    '” will be removed from this account. Files on your device will stay in place.', 'Delete copy', async () => {
    await api('remove', { id: p.id, revision: p.revision, owner });
    await refresh();
    message('Online copy deleted.');
  });
  row.append(head, download, remove);
  el('list').append(row);
}

function clear() {
  el('library').hidden = el('out').hidden = el('welcome').hidden = true;
  el('list').replaceChildren();
  el('identity').textContent = '';
}

async function refresh() {
  el('retry').hidden = true;
  clear();
  try {
    const { user, projects } = await api('me');
    signedIn = Boolean(user);
    el('welcome').hidden = signedIn;
    el('out').hidden = el('library').hidden = !signedIn;
    if (signedIn) {
      el('identity').textContent = user.school + ' · Account ' + user.id.slice(0, 8);
      el('space').textContent = projects.length + ' of ' + maxProjects + ' projects';
      el('empty').hidden = !!projects.length;
      for (const p of projects) displayProject(p, user.id);
    } else choose(mode);
  } catch (e) {
    el('retry').hidden = false;
    throw e;
  }
}

el('account').onsubmit = action(async () => {
  await authenticate(mode);
  await refresh();
  if (!signedIn) throw Error('Allow first-party cookies to stay signed in.');
  history.replaceState(null, '', '#login');
  message(mode === 'register' ? 'Account created. Save your first project from the editor.' : 'Signed in.');
});
el('out').onclick = action(async () => {
  await api('logout');
  mode = 'login';
  await refresh();
  message('Signed out. Close any open figures on a shared computer.');
});
el('close-account').onclick = () => confirmAction('Delete account?', 'All online projects in this account will be deleted. Confirm with your passkey to continue.', 'Delete account', async () => {
  await authenticate('close');
  mode = 'register';
  await refresh();
  message('Account and online copies deleted. Remove the saved passkey in your passkey manager.');
});
el('retry').onclick = action(refresh);
window.addEventListener('pagehide', clear);
window.addEventListener('pageshow', (event) => { if (event.persisted) action(refresh)(); });
window.addEventListener('focus', () => { if (signedIn && !el('confirm').open) action(refresh)(); });
action(refresh)();
