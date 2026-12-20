import { esc } from './art.js';

// Ranges use the same UTF-16 offsets as textarea selections. Keep the actual
// label plain for search, accessibility, scientific names and linked copies.
function flags(text, styles) {
  const values = new Uint8Array(text.length);
  for (const { start, end, style } of styles || []) {
    const mask = { italic: 1, super: 2, sub: 4 }[style];
    for (let i = start; i < Math.min(end, text.length); i++)
      values[i] = mask === 1 ? values[i] | 1 : (values[i] & 1) | mask;
  }
  return values;
}

function ranges(values) {
  const styles = [];
  for (const [style, mask] of [['italic', 1], ['super', 2], ['sub', 4]]) {
    let start = -1;
    for (let i = 0; i <= values.length; i++) {
      if (values[i] & mask) {
        if (start < 0) start = i;
      } else if (start >= 0) {
        styles.push({ style, start, end: i });
        start = -1;
      }
    }
  }
  return styles;
}

export function toggleStyle(text, styles, start, end, style) {
  const values = flags(text, styles);
  const bit = { italic: 1, super: 2, sub: 4 }[style];
  const remove = values.slice(start, end).every((v) => v & bit);
  for (let i = start; i < end; i++) {
    if (style === 'clear') values[i] = 0;
    else if (remove) values[i] &= ~bit;
    else if (bit === 1) values[i] |= bit;
    else values[i] = (values[i] & 1) | bit;
  }
  return ranges(values);
}

export function reflowStyles(before, after, styles) {
  if (!styles?.length) return [];
  let start = 0, tail = 0;
  const max = Math.min(before.length, after.length);
  while (start < max && before[start] === after[start]) start++;
  while (tail < max - start && before.at(-tail - 1) === after.at(-tail - 1)) tail++;
  const old = flags(before, styles);
  const next = new Uint8Array(after.length);
  next.set(old.subarray(0, start));
  next.set(old.subarray(before.length - tail), after.length - tail);
  // Inserted characters only inherit a style when inside a formatted run.
  next.fill(old[start - 1] & old[before.length - tail], start, after.length - tail);
  return ranges(next);
}

export function styledLabel(text, styles, offset = 0, html = false) {
  if (!styles?.length) return esc(text);
  const values = flags(text, styles.map((s) => ({
    style: s.style, start: Math.max(0, s.start - offset), end: s.end - offset,
  })));
  let result = '';
  for (let i = 0; i < text.length;) {
    const v = values[i], start = i;
    // Never put a style boundary in the middle of a surrogate pair.
    do { i += text.codePointAt(i) > 0xffff ? 2 : 1; } while (i < text.length && values[i] === v);
    let content = esc(text.slice(start, i));
    if (v) {
      const script = v & 2 ? 'super' : v & 4 ? 'sub' : '';
      if (html) {
        if (v & 1) content = '<i>' + content + '</i>';
        if (script) {
          const tag = script === 'super' ? 'sup' : 'sub';
          content = `<${tag}>${content}</${tag}>`;
        }
      } else {
        content = `<tspan${v & 1 ? ' font-style="italic"' : ''}${script ?
          ' font-size="72%" baseline-shift="' + script + '"' : ''}>${content}</tspan>`;
      }
    }
    result += content;
  }
  return result;
}
