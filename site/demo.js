import { route, boundaryPoint } from '../src/connection.js';
import { demoPosition, previewLink } from '../src/web-link.js';

const paper = document.querySelector('.paper');
const svg = paper.querySelector('svg');
const drag = document.getElementById('drag');
const edit = document.getElementById('edit-demo');
const reset = document.getElementById('reset');
const layer = svg.querySelector('[data-node="mek"]');
const { nodes, edges } = JSON.parse(paper.dataset.geometry);
const mek = nodes.mek;
const origin = { x: mek.x, y: mek.y };
const point = (n, port, target, gap) => boundaryPoint(n, n.shape, n.w, n.h, port, target, gap);
const place = ({ x, y }, angle) => `translate(${x} ${y}) rotate(${angle})`;
const area = svg.viewBox.baseVal;
const percent = (value, total) => value * 100 / total + '%';

function draw(x, y) {
  Object.assign(mek, demoPosition(x, y));
  layer.setAttribute('transform', place(mek, 0));
  for (const edge of edges) {
    const { d, start, end, begin, finish } = route(nodes[edge.from], nodes[edge.to], edge, point);
    const [line, tail, arrow] = svg.querySelector(`[data-edge="${edge.id}"]`).children;
    line.setAttribute('d', d);
    tail.setAttribute('transform', place(start, begin));
    arrow.setAttribute('transform', place(end, finish));
  }
  drag.style.left = percent(mek.x - area.x, area.width);
  drag.style.top = percent(mek.y - area.y, area.height);
  const moved = mek.x !== origin.x || mek.y !== origin.y;
  edit.hash = moved ? previewLink(mek.x, mek.y) : '#mapk';
  reset.disabled = !moved;
}

const coords = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
let pointer, dragged = false;
drag.addEventListener('pointerdown', (event) => {
  if (pointer || event.button !== 0) return;
  const { x, y } = coords(event);
  dragged = false;
  pointer = { id: event.pointerId, dx: mek.x - x, dy: mek.y - y, x, y };
  drag.setPointerCapture(pointer.id);
});
drag.addEventListener('pointermove', (event) => {
  if (event.pointerId !== pointer?.id) return;
  const { x, y } = coords(event);
  if (!dragged && Math.hypot(x - pointer.x, y - pointer.y) < 4) return;
  dragged = true;
  draw(x + pointer.dx, y + pointer.dy);
});
drag.addEventListener('lostpointercapture', (event) => {
  if (event.pointerId === pointer?.id) pointer = null;
});
drag.addEventListener('keydown', (event) => {
  const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!delta) return;
  event.preventDefault();
  draw(mek.x + 15 * delta[0], mek.y + 15 * delta[1]);
});
function restore() { draw(origin.x, origin.y); }
drag.addEventListener('click', (event) => {
  if (event.detail && dragged) return;
  if (reset.disabled) draw(165, 440);
  else restore();
});
reset.addEventListener('click', restore);
restore();
drag.hidden = reset.hidden = false;
document.getElementById('hint').textContent = 'Try dragging MEK';
