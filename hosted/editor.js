import { api, counter } from './client.js';
import { maxBytes, maxProjects, projectId } from './shared.js';

const accountLink = '<a href="../account/#login" target="_blank" rel="noreferrer">My figures ↗</a>';
const privacyLink = '<a href="../privacy/#online" target="_blank" rel="noreferrer">Online storage and privacy ↗</a>';

async function open({ modal, checkedDocument, openDocument, current, status, toast }) {
  const id = location.hash.slice('#saved/'.length);
  if (!location.hash.startsWith('#saved/') || !projectId.test(id)) return;
  // A fragment carries a random copy ID only. Access always requires an
  // active session for the owner. Don't replace edits if loading takes time.
  const base = current().state.revision;
  try {
    const { project, revision, owner } = await api('open', { id });
    const doc = await checkedDocument(project);
    if (current().state.revision !== base || document.getElementById('dialog').open)
      return toast('The editor has changed. Reopen your online copy from My figures.');
    await openDocument(doc, base);
    current().session.online = { owner, id, revision, saved: current().state.figure };
    status();
    toast('Opened your online copy. Choose File → Save online to save changes.');
  } catch {
    if (!document.getElementById('dialog').open)
      modal('Couldn’t open this online copy', `<p>Check your connection and sign in to the account that saved the figure. Open it again from ${accountLink}.</p>`);
  }
}

async function save({ modal, projectData, session, status, toast, current }, count) {
  const { figure, revision } = current();
  const data = projectData();
  const bytes = new TextEncoder().encode(JSON.stringify(data)).byteLength;
  if (bytes > maxBytes)
    return modal('This figure is over 1 MiB', '<p>Use <b>Save copy</b> to keep the full project on this device. You can also make a smaller version without large images.</p>');
  const { user, projects } = await api('me');
  if (current().revision !== revision || document.getElementById('dialog').open)
    return toast('The editor changed. Choose File → Save online again.');
  if (!user) {
    modal('Sign in to save online', `<p>Open ${accountLink} to sign in or create a free account. Then return here and choose <b>File → Save online</b> again.</p>
        <p>No figure has been uploaded. <b>Save copy</b> always works without an account.</p>`);
    return;
  }
  const prior = session.online;
  if (prior && prior.owner !== user.id)
    return modal('Account changed', `<p>Sign in to the original account in ${accountLink} or use <b>Save copy</b> on this device.</p>`);
  const original = projects.find((p) => p.id === prior?.id), stale = original && prior.revision !== original.revision;
  const full = projects.length >= maxProjects;
  let saving = false;
  modal('Save online', `<strong id="onlineTitle"></strong>
    <small id="onlineUser"></small>
    <label>Destination<select id="onlineDestination" name="destination" required></select></label>
    ${stale ? '<p>A newer version exists. Open it from My figures to compare. You can still save a separate copy.</p>' : ''}
    <p>Saving uploads the full project, including notes and original images, to your private account. Keep a backup and leave out patient data and restricted work.</p>
    <small>Changes stay in this tab until you save again. ${accountLink} · ${privacyLink}</small>`,
  'Save online', async ({ destination }) => {
    if (saving) throw Error('A save is in progress.');
    const replace = projects.find((p) => p.id === destination);
    if (!replace && (destination !== 'new' || full)) throw Error('Choose a destination first.');
    if (replace && stale && replace.id === original.id) throw Error('Open the newer online copy first.');
    saving = true;
    try {
      const result = await api('save', { owner: user.id, project: data, id: replace?.id, revision: replace?.revision });
      session.online = { ...result, owner: user.id, saved: figure };
      session.saved = figure;
      session.changed = current().figure !== figure;
      status();
      count('online');
      toast('Saved to My figures. Future changes stay local until you save online again.');
    } finally { saving = false; }
  });
  document.getElementById('onlineTitle').textContent = data.title + ' · ' + Math.ceil(bytes / 1024) + ' KiB';
  document.getElementById('onlineUser').textContent = user.school + ' · Account ' + user.id.slice(0, 8) +
    ' · ' + projects.length + ' of ' + maxProjects + ' projects';
  const destination = document.getElementById('onlineDestination');
  destination.add(new Option(full ? 'Storage full · choose a copy to replace' : 'New online copy', full ? '' : 'new'));
  for (const p of projects) {
    const option = new Option('Replace “' + p.title + '” · ' + new Date(p.updated * 1000).toLocaleString(), p.id);
    if (p === original && stale) option.disabled = true;
    destination.add(option);
  }
  if (original && !stale) destination.value = original.id;
  const submit = document.querySelector('#modal .primary');
  destination.onchange = () => {
    submit.textContent = destination.value && destination.value !== 'new' ? 'Replace online copy' : 'Save online';
    submit.disabled = !destination.value;
  };
  destination.onchange();
}

export function onlineTools() {
  const count = counter();
  return {
    count, open, save: (tools) => save(tools, count),
    localHint: 'This figure differs from your last online copy. Choose File → Save online to update it. ',
  };
}
