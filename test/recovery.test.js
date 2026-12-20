import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentState, changed } from '../src/recovery.js';
import { blank } from '../src/templates.js';
import { apply } from '../src/model.js';

test('File status tracks content, even when an edit is reversed by hand', () => {
  const f = blank('Original');
  const state = documentState(f, 'file');
  const revised = apply(f, [{ op: 'setTitle', title: 'Edited' }]);
  assert.equal(changed(state, f), false);
  assert.equal(changed(state, revised), true);
  assert.equal(changed(state, apply(revised, [{ op: 'setTitle', title: 'Original' }])), false);
  assert.equal(changed(documentState(f, 'new'), f), true);
});

test('Restored drafts keep the file warning and checkpoint edits get independent draft IDs', () => {
  const f = blank();
  const entry = { id: 'test', token: 'previous', unsaved: true, downloaded: 42,
    updated: 63, settings: { mm: 89 }, kind: 'draft' };
  const draft = documentState(f, 'restore', entry);
  const checkpoint = documentState(f, 'restore', { ...entry, kind: 'checkpoint' });
  assert.equal(changed(draft, f), true);
  assert.equal(draft.downloaded, 42);
  assert.equal(draft.id, 'test');
  assert.notEqual(draft.id, checkpoint.id);
  assert.equal(checkpoint.savedAt, null);
  checkpoint.settings.mm = 180;
  assert.equal(draft.settings.mm, 89);
});
