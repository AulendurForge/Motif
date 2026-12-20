import { esc } from './render.js';

export function modifiers(text, mac) {
  if (mac) return text;
  return text.replaceAll('⇧⌘', 'Ctrl+Shift+').replaceAll('⌥⌘', 'Ctrl+Alt+')
    .replaceAll('⌘', 'Ctrl+').replaceAll('⇧', 'Shift+').replaceAll('⌥', 'Alt+')
    .replaceAll('⌫', 'Backspace');
}
export function shortcutRows(mac) {
  const key = mac ? 'Command' : 'Ctrl', alt = mac ? 'Option' : 'Alt';
  return [
    ['Find artwork or a molecule', '/'],
    ['Open shortcut guide', '?'],
    ['Select', 'V'], ['Connect', 'C'], ['Insert text', 'T'], ['Draw freehand', 'P'],
    ['Pan', 'H or Space + drag'], ['Zoom to selection', 'Z'], ['Return to previous view', 'Shift + Z'],
    ['Fit to window', '0'], ['Zoom in or out', key + ' + scroll, + or −'],
    ['Extend selection', 'Shift + click'], ['Move selection', 'Arrow keys'], ['Move ten units', 'Shift + arrow'],
    ['Rotate in 15° steps', 'Shift + rotate'], ['Stretch an unlocked shape', 'Shift + corner drag'],
    ['Select inside a group', alt + ' + click'], ['Move only a label', alt + ' + drag text'],
    ['Bypass snapping', alt + ' + drag'], ['Edit a label', 'Double-click'],
    ['Apply or cancel a label', 'Enter or Esc'], ['New line in a label', 'Shift + Enter'],
    ['Group', key + ' + G'], ['Ungroup', key + ' + Shift + G'],
    ['Copy, paste or cut', key + ' + C, V or X'],
    ['Copy formatting', key + ' + ' + alt + ' + C'], ['Paste formatting', key + ' + ' + alt + ' + V'],
    ['Duplicate', key + ' + D'], ['Select all objects', key + ' + A'],
    ['Delete a selection', 'Delete or Backspace'], ['Undo', key + ' + Z'], ['Redo', key + ' + Shift + Z'],
    ['Save copy', key + ' + S'], ['Open project', key + ' + O'], ['Exit a tool or cancel', 'Esc'],
  ];
}

export function shortcutDialog(modal, mac) {
  const rows = shortcutRows(mac);
  modal('Keyboard and mouse',
    `<div class="search"><input id="keySearch" type="search" placeholder="Find an action or key" aria-label="Search shortcuts"></div>
     <div id="keyList">${rows.map(([action, key]) =>
       `<div><span>${esc(action)}</span><kbd>${esc(key)}</kbd></div>`).join('')}</div>
     <small id="noKeys" hidden>No matching shortcuts.</small>`);
  const search = document.getElementById('keySearch');
  const list = document.getElementById('keyList');
  search.oninput = () => {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    let count = 0;
    for (const [i, row] of Array.from(list.children).entries()) {
      const text = rows[i].join(' ').toLowerCase();
      row.hidden = !terms.every((term) => text.includes(term));
      if (!row.hidden) count++;
    }
    document.getElementById('noKeys').hidden = Boolean(count);
    list.scrollTop = 0;
  };
  search.focus();
}

export function editingTip({ item, shape, many, linked, canDock, track, mac }) {
  const alt = mac ? 'Option' : 'Alt';
  if (many) return 'Arrange → Spacing and alignment sets a gap around a fixed object. Press Z for a closer view.';
  if (!item) return '';
  if (item.relation) return 'Drag the center handle to bend the arrow. Sources holds citations. Working notes stay out of packages.';
  if (item.locked) return 'Position is locked. You can still edit the label and appearance.';
  if (shape === 'image') return 'Keep proportions protects data panels. Replace image keeps the center. Check the publication preview at the final width.';
  if (item.dock) return 'This object moves with its bilayer. Drag along it to reposition or away to detach.';
  if (track) return 'With snapping on, drop a receptor or channel on this bilayer. Moving the bilayer carries its attachments.';
  if (canDock) return 'Drag onto a bilayer to dock. Hold ' + alt + ' to bypass snapping.';
  if (linked) return 'Double-click the label to edit this copy or all linked copies. State marks remain local.';
  if (shape === 'text') return 'Double-click to edit. Select characters to format them. Shift + Enter starts a new line.';
  return 'Drag a blue dot to connect or extend. Hold ' + alt + ' and drag the text to move just the label.';
}
