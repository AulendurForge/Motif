import { cropArea, proportional, validateRaster, scaleBarSVG, rasterSVG } from './raster.js';
import { rotate } from './render.js';

const el = (id) => document.getElementById(id);
const form = () => document.querySelector('#modal form');

export function croppedNode(n, pixels, area) {
  const current = cropArea(pixels, n.crop);
  const center = (a, pos, size) => a[pos] + a[size] / 2;
  const offset = rotate(
    (center(area, 'x', 'w') - center(current, 'x', 'w')) * (n.flip ? -1 : 1) * n.w / current.w,
    (center(area, 'y', 'h') - center(current, 'y', 'h')) * n.h / current.h,
    n.rotation,
  );
  const w = area.w * n.w / current.w;
  const size = n.keepRatio === false
    ? { w: Math.round(w), h: Math.round(area.h * n.h / current.h) }
    : proportional(area, 'w', w);
  if (w > 5000 || size.h > 5000 || size.w < 1 || size.h < 1)
    throw Error('Change the image size before applying this crop.');
  return {
    ...size, x: Math.round(n.x + offset.x), y: Math.round(n.y + offset.y),
    crop: area.w === pixels.w && area.h === pixels.h ? null : area,
  };
}

export function cropDialog({ modal, number, n, pixels, src, save }) {
  const before = cropArea(pixels, n.crop);
  const { w, h } = pixels;
  modal('Crop image',
    `<small>Drag across the original or enter source pixels. The visible content stays aligned with annotations.</small>
    <svg id="cropView" viewBox="0 0 ${w} ${h}" aria-label="Original image with crop outline">
      <image href="${src}" width="${w}" height="${h}"/>
      <path id="cropShade" fill-rule="evenodd" fill="#12213d" opacity=".56"/>
      <rect id="cropRect" fill="none" stroke="#3472e9" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </svg>
    <div class="pair">${number('left', 'Left edge (px)', before.x, 0, w - 1)}
    ${number('top', 'Top edge (px)', before.y, 0, h - 1)}
    ${number('width', 'Width (px)', before.w, 1, w)}
    ${number('height', 'Height (px)', before.h, 1, h)}</div>
    <button id="restoreCrop" type="button" class="outline">Restore full image</button>
    <small>Project and SVG files keep the original image, including hidden pixels. Remove sensitive material before import.</small>`,
    'Apply crop', () => save(changes()));
  const fields = form().elements, view = el('cropView');
  const area = () => ({
    x: fields.left.valueAsNumber, y: fields.top.valueAsNumber,
    w: fields.width.valueAsNumber, h: fields.height.valueAsNumber,
  });
  const changes = () => {
    const value = area();
    if (value.x + value.w > w || value.y + value.h > h)
      throw Error('Keep the crop within the ' + w + ' × ' + h + ' px image.');
    const next = croppedNode(n, pixels, value);
    validateRaster({ ...n, ...next }, { pixels, shape: 'image' });
    return next;
  };
  const show = () => {
    const value = area();
    const { x, y } = value;
    const feedback = form().querySelector('.error'), submit = form().querySelector('.primary');
    feedback.textContent = '';
    submit.disabled = true;
    if (!form().checkValidity()) return;
    try {
      changes();
      el('cropShade').setAttribute('d', `M0 0H${w}V${h}H0ZM${x} ${y}h${value.w}v${value.h}H${x}Z`);
      for (const [key, v] of Object.entries({ x, y, width: value.w, height: value.h }))
        el('cropRect').setAttribute(key, v);
      submit.disabled = false;
    } catch (e) { feedback.textContent = e.message; }
  };
  const set = (x, y, width, height) => {
    for (const [key, v] of Object.entries({ left: x, top: y, width, height })) fields[key].value = v;
    show();
  };
  el('restoreCrop').onclick = () => set(0, 0, w, h);
  const location = (e) => {
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(view.getScreenCTM().inverse());
    return { x: Math.round(Math.max(0, Math.min(w, point.x))), y: Math.round(Math.max(0, Math.min(h, point.y))) };
  };
  let start;
  view.onpointerdown = (event) => {
    if (event.button !== 0) return;
    start = location(event);
    view.setPointerCapture(event.pointerId);
  };
  view.onpointermove = (event) => {
    if (!start || !view.hasPointerCapture(event.pointerId)) return;
    const end = location(event);
    const width = Math.abs(end.x - start.x), height = Math.abs(end.y - start.y);
    if (width && height) set(Math.min(start.x, end.x), Math.min(start.y, end.y), width, height);
  };
  view.onlostpointercapture = () => { start = null; };
  form().oninput = show;
  show();
}

export function barDialog({ modal, select, n, pixels, src, save }) {
  const bar = n.bar || {};
  const value = (key, title) => `<label>${title}<input name="${key}" type="number" step="any" required
    min="0" max="1000000000" value="${bar[key] || ''}"></label>`;
  modal('Calibrated scale bar',
    `<small>Enter the original acquisition calibration for square pixels. Use the same unit for both values. Check the source metadata before applying.</small>
    <svg id="barView" viewBox="${-n.w / 2} ${-n.h / 2} ${n.w} ${n.h}" aria-label="Scale bar preview">
      <g transform="scale(${n.flip ? -1 : 1} 1)">${rasterSVG(src, 'preview', n, pixels, n.w, n.h)}</g>
      <g id="barPreview"></g>
    </svg>
    <div class="pair">${value('pixelSize', 'Units per source pixel')}${value('length', 'Bar length')}
    ${select('unit', 'Unit', ['nm', 'µm', 'mm', 'cm'], bar.unit || 'µm')}
    ${select('color', 'Bar color', ['white', 'black'], bar.color || 'white')}</div>
    ${select('corner', 'Position', ['bottom right', 'bottom left', 'top right', 'top left'], bar.corner || 'bottom right')}
    <small id="barInfo"></small>
    ${n.bar ? '<button type="button" class="outline" id="removeBar">Remove scale bar</button>' : ''}`,
    'Apply scale bar', () => save({ bar: read() }));
  const read = () => {
    const data = Object.fromEntries(new FormData(form()));
    const value = { ...data, pixelSize: Number(data.pixelSize), length: Number(data.length) };
    if (!(value.pixelSize > 0 && value.length > 0)) throw Error('Enter two positive values.');
    validateRaster({ ...n, bar: value }, { pixels, shape: 'image' });
    return value;
  };
  const preview = () => {
    const feedback = form().querySelector('.error'), submit = form().querySelector('.primary');
    feedback.textContent = el('barPreview').textContent = el('barInfo').textContent = '';
    submit.disabled = true;
    if (!form().checkValidity()) return;
    try {
      const bar = read();
      el('barPreview').innerHTML = scaleBarSVG({ ...n, bar }, pixels);
      el('barInfo').textContent = (bar.length / bar.pixelSize).toFixed(2) + ' source pixels · Scales with the image';
      submit.disabled = false;
    } catch (e) { feedback.textContent = e.message; }
  };
  if (n.bar) el('removeBar').onclick = async () => {
    try {
      await save({ bar: null });
      el('cancel').click();
    } catch (e) { form().querySelector('.error').textContent = e.message; }
  };
  form().oninput = preview;
  preview();
}
