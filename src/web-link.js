// Public links can select a built-in figure and move one object in the demo.
// Never interpret a fragment as project data, markup, a path or a URL to fetch.
export function demoPosition(x, y) {
  return {
    x: Math.round(Math.min(390, Math.max(135, x))),
    y: Math.round(Math.min(495, Math.max(418, y))),
  };
}

export function previewLink(x, y) {
  const pos = demoPosition(x, y);
  return '#mapk/' + pos.x + '/' + pos.y;
}
