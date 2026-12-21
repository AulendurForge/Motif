// Local copy review only. Switch messages without resetting the figure or
// recording selections. The first pitch is the proposed static home page.
const intro = document.getElementById('intro');
const pitch = document.getElementById('pitch');
const choices = new Map([
  ['familiar', [intro.firstChild.textContent, intro.querySelector('em').textContent, pitch.textContent]],
  ['column', ['Can you read it', 'at 89 mm?',
    'An 18 pt label on this slide shrinks to 4.7 pt in a single Nature column. Motif highlights the labels to enlarge before you submit.']],
  ['cost', ['Free to draw.', 'Free to publish.',
    'Use Motif’s own artwork in papers and commercial presentations without paying for a publication license. Your coauthors can edit the figure for free, too.']],
  ['workflow', ['From lab meeting', 'to manuscript.',
    'Keep the figure you drew for your talk. When it’s time to submit, check labels at journal size and export a high-resolution TIFF from the same editable file.']],
]);
const buttons = document.querySelectorAll('[data-pitch]');
function choose(key) {
  if (!choices.has(key)) key = 'familiar';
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
choose(new URL(location.href).searchParams.get('pitch'));
