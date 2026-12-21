// Local copy review only. Switch messages without resetting the figure or
// recording selections. Keep the switcher out of the default home page.
const intro = document.getElementById('intro');
const pitch = document.getElementById('pitch');
const choices = new Map([
  ['familiar', ['Draw it like a slide.', 'Check it for print.',
    'Arrange cells and arrows like you do in PowerPoint. Pick a journal to catch tiny labels, thin lines and low-resolution images before you submit.']],
  ['column', ['Can you read it', 'at 89 mm?',
    'An 18 pt label on this slide shrinks to 4.7 pt in a single Nature column. Motif highlights the labels to enlarge before you submit.']],
  ['cost', [intro.firstChild.textContent, intro.querySelector('em').textContent, pitch.textContent]],
  ['workflow', ['From lab meeting', 'to manuscript.',
    'Keep the figure you drew for your talk. When it’s time to submit, check labels at journal size and export a high-resolution TIFF from the same editable file.']],
]);
const buttons = document.querySelectorAll('[data-pitch]');
function choose(key) {
  if (!choices.has(key)) key = 'cost';
  for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.pitch === key);
  const [first, second, body] = choices.get(key);
  intro.firstChild.textContent = first;
  intro.querySelector('em').textContent = second;
  pitch.textContent = body;
  document.title = 'Motif preview · ' + first + ' ' + second;
}
for (const button of buttons) button.onclick = () => {
  const key = button.dataset.pitch;
  const url = new URL(location.href);
  url.searchParams.set('pitch', key);
  if (url.protocol !== 'file:') history.replaceState(null, '', url);
  choose(key);
};
const choice = new URL(location.href).searchParams.get('pitch');
if (choice !== null) {
  document.querySelector('.review').hidden = false;
  choose(choice);
}
