// Shortcuts: tap an app to open it or bring it forward, tap again to hide it, hold to close it. Key combinations have
// nothing to close: a tap that takes a little longer presses them too.
// The page knows only an id, a name and a picture for each. What an id opens stays on the Mac.

const { grid, dock } = CONFIG;
const appNodes = new Map();
const keys = new Set([...grid, ...dock].filter((app) => app.keys).map((app) => app.id));

function appIcon(app) {
  if (!app.icon) return lightUp(el('div', { class: 'icon' }, app.glyph ? glyph(app.glyph) : app.letter), ...app.colors.map(channels));
  const node = lightUp(el('div', { class: 'icon' }, el('div', { class: 'art', style: { 'background-image': 'url("' + app.icon + '")' } })), [150, 152, 162]);
  const image = new Image();
  image.onload = () => {
    const { tone, full } = lookAt(image);
    if (tone) lightUp(node, tone);
    node.classList.toggle('full', full);
  };
  image.src = app.icon;
  return node;
}

/** The colour of a key, and the one it has further down, if that is another. */
function lightUp(node, tone, low) {
  for (const one of [node, node.parentNode]) if (one) one.style.setProperty('--tone', tone.join(', '));
  if (low) node.style.setProperty('--low', low.join(', '));
  return node;
}

/** The colour of an icon, which is that of its strongest spots, or null for one in black and white. `full`: it is a tile already, up to its corners. */
function lookAt(image) {
  const small = document.createElement('canvas'), pen = small.getContext('2d'), size = 16;
  small.width = small.height = size;
  pen.drawImage(image, 0, 0, size, size);
  const dots = pen.getImageData(0, 0, size, size).data, sum = [0, 0, 0];
  let weight = 0;
  for (let i = 0; i < dots.length; i += 4) {
    const spot = [dots[i], dots[i + 1], dots[i + 2]], most = Math.max(...spot), strong = (most - Math.min(...spot)) / 255 * dots[i + 3] / 255;
    if (strong < .2) continue;
    spot.forEach((value, n) => { sum[n] += value * strong * strong; });
    weight += strong * strong;
  }
  const seen = (x, y) => dots[(y * size + x) * 4 + 3] > 90, end = size - 2;
  const full = seen(1, 1) && seen(end, 1) && seen(1, end) && seen(end, end);
  if (weight < 1.5) return { tone: null, full };
  const mean = sum.map((value) => value / weight), up = 235 / Math.max(...mean);      // as bright as a lamp, however dark the icon is
  return { tone: mean.map((value) => Math.round(value * up)), full };
}

function addApp(app, parent) {
  const node = el('div', { class: 'app', 'data-id': app.id, 'aria-label': app.name },
    appIcon(app), el('div', { class: 'name clip' }, app.name), el('div', { class: 'dot' }));
  node.style.setProperty('--n', appNodes.size % Math.ceil(grid.length / 2 || 1));
  node.style.setProperty('--tone', node.firstChild.style.getPropertyValue('--tone'));      // for the bar under it
  appNodes.set(app.id, node);
  parent.append(node);
}

grid.forEach((app) => addApp(app, $('grid')));
dock.forEach((app) => addApp(app, $('dock')));

pressable($('deck'), '.app', {
  tap: (node) => run('open-' + node.dataset.id),
  hold(node) {
    if (keys.has(node.dataset.id)) return run('open-' + node.dataset.id);
    node.classList.add('closing');
    setTimeout(() => node.classList.remove('closing'), 600);
    run('close-' + node.dataset.id);
  },
});

onPush('running', (ids) => {
  appNodes.forEach((node, id) => node.classList.toggle('running', ids.includes(id)));
});

// A command of your own has ended: a tick or a cross on it for a moment.
onPush('ran', ({ id, ok }, fresh) => {
  const node = appNodes.get(id);
  if (!node || !fresh) return;
  const badge = el('div', { class: ok ? 'badge' : 'badge failed' }, glyph(ok ? 'check' : 'cross'));
  node.querySelectorAll('.badge').forEach((old) => old.remove());
  node.append(badge);
  setTimeout(() => badge.remove(), ok ? 1800 : 4000);
});

// Which page of tiles this is, where there are several
if (CONFIG.more.length) $('dots').append(...['shortcuts', ...CONFIG.more].map((name) => name === PAGE ? el('i', { class: 'here' }, CONFIG.title || say('Apps')) : el('i')));

// The keys rise once, when the panel comes on. Not on each swipe: that would keep one waiting
if (PAGE === 'shortcuts') {
  $('deck').classList.add('enter');
  setTimeout(() => $('deck').classList.remove('enter'), 1200);
}

// Only counts, no sizes: a frame can start without a size, so anything measured here could be 0. page.css does the rest.
const columns = Math.max(Math.min(4, grid.length), Math.ceil(grid.length / 2), 1), upright = grid.length > 4 ? 3 : 2;
for (const [name, value] of Object.entries({ columns, widest: Math.max(CONFIG.widest, dock.length), upright, rows: Math.ceil(grid.length / upright), docked: dock.length })) {
  document.documentElement.style.setProperty('--' + name, value);
}
document.documentElement.classList.toggle('no-dock', !dock.length);
