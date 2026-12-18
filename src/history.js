import { apply, diff, sample, validate } from './model.js';

export function initial(seed = sample()) {
  return {
    revision: 1,
    figure: seed,
    source: 'Example',
    summary: 'Opened example',
    undo: [],
    redo: [],
    generation: 1,
  };
}
const snapshot = ({ revision, figure, generation }) => ({ revision, figure, generation });
export function current(state) {
  const { revision, figure, source, summary } = state;
  return {
    revision,
    figure,
    source,
    summary,
    canUndo: !!state.undo.length,
    canRedo: !!state.redo.length,
  };
}
const conflict = (msg) => {
  throw Error('Conflict. ' + msg + ' Read the latest figure and try again.');
};
export function propose(state, baseRevision, operations) {
  const past =
    baseRevision === state.revision ? state : state.undo.find((s) => s.revision === baseRevision);
  if (!past || past.generation !== state.generation) conflict('The document or history has changed.');
  const expected = apply(past.figure, operations);
  const intended = diff(past.figure, expected);
  if (!intended.length) throw Error('No changes to apply.');
  if (past === state) return { figure: expected, changes: intended, rebased: false };
  // Replay on the current document only when the exact effect (including old values)
  // is the same. This also guards against deleting objects with new edits.
  let figure;
  try {
    figure = apply(state.figure, operations);
  } catch {
    conflict('The edit no longer applies.');
  }
  const actual = diff(state.figure, figure);
  if (JSON.stringify(actual) !== JSON.stringify(intended))
    conflict('Another edit affects the requested change.');
  return { figure, changes: actual, rebased: true };
}
export function update(state, request, source) {
  const { action, baseRevision, operations } = request;
  const previous = snapshot(state),
    revision = state.revision + 1;
  let result = { ...state, source, revision, undo: [...state.undo.slice(-29), previous], redo: [] };
  if (action === 'apply') {
    const { figure, changes, rebased } = propose(state, baseRevision, operations);
    const summary = changes.length === 1 ? changes[0].path : changes.length + ' changes';
    return { ...result, figure, summary: summary + (rebased ? ' · merged' : '') };
  }
  if (state.revision !== baseRevision) conflict('There is a newer revision.');
  if (action === 'load')
    return {
      ...result,
      figure: validate(request.figure),
      generation: revision,
      summary: 'Opened figure',
    };
  if (action === 'undo' || action === 'redo') {
    const target = state[action].at(-1);
    if (!target) throw Error('Nothing to ' + action);
    if (action === 'undo') {
      result.undo = state.undo.slice(0, -1);
      result.redo = [...state.redo, previous];
    } else result.redo = state.redo.slice(0, -1);
    return {
      ...result,
      figure: target.figure,
      generation: revision,
      summary: action === 'undo' ? 'Undid change' : 'Redid change',
    };
  }
  throw Error('Unknown action');
}
