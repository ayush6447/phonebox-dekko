// Colours. As they stand in base.css they are Dekko's own. A theme is a handful of colours, from config.json or, with
// "desktop", pushed by the computer whenever its desktop changes its look; the shades in between are worked out here.

const ACCENTS = ['red', 'orange', 'yellow', 'green', 'cyan', 'purple', 'indigo'];
const isColour = (text) => /^#[0-9a-f]{6}$/i.test(text);
const channels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const mix = (from, to, share) => from.map((value, i) => Math.round(value + (to[i] - value) * share));
const rgb = (colour) => 'rgb(' + colour.join(', ') + ')';

function themeValues(theme) {
  const values = {};
  if (!theme || !isColour(theme.background) || !isColour(theme.foreground)) return values;
  for (const name of ACCENTS) if (isColour(theme[name])) values['--' + name] = theme[name];
  if (isColour(theme.accent)) values['--blue'] = theme.accent;
  if (isColour(theme.purple) && !isColour(theme.indigo)) values['--indigo'] = theme.purple;
  if (PAGE === 'music') return values;   // its background is made from the cover, and white is right on that
  const back = channels(theme.background), ink = channels(theme.foreground);
  const shade = (share) => rgb(mix(back, ink, share));
  return Object.assign(values, {
    '--ink': ink.join(', '), '--text': rgb(ink), '--text-2': 'rgba(' + ink + ', .78)', '--text-3': 'rgba(' + ink + ', .64)',
    '--bg': rgb(back), '--card': shade(.08), '--card-clear': 'rgba(' + mix(back, ink, .08) + ', 0)',
    '--raised': shade(.14), '--pressed': shade(.21), '--strong': shade(.28), '--pane': rgb(mix(back, ink, .1)),
    '--fill': 'rgba(' + ink + ', .13)', '--line': 'rgba(' + ink + ', .16)',
  });
}

// ---- the desktop's wallpaper, dimmed, behind the page. The computer pushes it, so what is on the phone is what is on the desk

const PALE = .78;      // --text-2
const CARD = .64;      // how much of a card is the card; the rest is the picture behind it
const black = { background: '#000000', foreground: '#ffffff' };

const glare = (colour) => colour.map((value) => { value /= 255; return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4; }).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => { const [low, high] = [glare(a), glare(b)].sort((x, y) => x - y); return (high + .05) / (low + .05); };

/** The colours of a picture in 24 by 12 spots. */
function spotsOf(image) {
  const small = document.createElement('canvas'), pen = small.getContext('2d');
  small.width = 24;
  small.height = 12;
  pen.drawImage(image, 0, 0, 24, 12);
  const dots = pen.getImageData(0, 0, 24, 12).data, spots = [];
  for (let i = 0; i < dots.length; i += 4) spots.push([dots[i], dots[i + 1], dots[i + 2]]);
  return spots;
}

/** How strong a picture may be, from `most` down to .14, with every word still easy to read: on the page itself, and the paler
    ones on a card. The brightest spots decide in a dark theme and the darkest in a light one. */
function strengthFor(spots, theme, most) {
  const back = channels(theme.background), ink = channels(theme.foreground), card = mix(back, ink, .08);
  const bright = (spot) => glare(mix(back, spot, .5)), way = glare(ink) > glare(back) ? -1 : 1;
  const worst = [...spots].sort((a, b) => way * (bright(a) - bright(b)))[Math.floor(spots.length * .02)];
  const bare = Math.min(4.6, contrast(ink, back) * .9), pale = Math.min(4.6, contrast(mix(card, ink, PALE), card) * .9);
  for (let strength = most; strength > .14; strength -= .02) {
    const behind = mix(back, worst, strength), through = mix(behind, card, CARD);
    if (contrast(ink, behind) >= bare && contrast(mix(through, ink, PALE), through) >= pale) return strength;
  }
  return .14;
}

const wall = el('div', { id: 'wall', 'aria-hidden': 'true' });
let spots = null, loading = 0, hung = null;

function hang(picture) {
  if (picture === hung) return;      // the computer sends everything again now and then
  hung = picture;
  const turn = ++loading, last = wall.lastElementChild;
  if (typeof picture !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(picture)) {
    spots = null;
    if (last) last.classList.remove('on');
    return paintTheme();
  }
  const image = new Image();
  image.onload = () => {
    if (turn !== loading) return;      // another one came while this one was read
    const next = el('i', { style: { 'background-image': 'url("' + picture + '")' } });
    spots = spotsOf(image);
    wall.append(next);
    void next.offsetWidth;      // so that it fades in
    next.classList.add('on');
    if (last) last.classList.remove('on');
    setTimeout(() => { while (wall.firstChild !== next && next.parentNode && wall.firstChild) wall.firstChild.remove(); }, 700);
    paintTheme();
  };
  image.src = picture;
}

// ---- or the picture PhoneBox has behind its pages, if the user wants to see that one ("wallpaper": "phonebox")

// The darkest and the brightest grey it may have (settings.py). No page is told which picture it is, so the veil in front of it is
// as strong as the worst one needs.
const BEHIND = CONFIG.behind && CONFIG.behind.map((grey) => [grey, grey, grey]);

// ---- or soft colours of Dekko's own ("wallpaper": "glass"). They have no edges, so what lies on them looks like glass without any blur,
// which an old phone would have to work out again for every frame

const GLASS = CONFIG.glass && PAGE !== 'music';
let through = 1;      // how much of the user's own picture is seen
if (GLASS) {
  wall.append(el('i', { class: 'on' }));
  const [, own] = getComputedStyle(document.documentElement).getPropertyValue('--picture').match(/url\("?(data:[^")]+)/) || [], image = new Image();
  if (own) through = .3;      // until it was looked at
  image.onload = () => { spots = spotsOf(image); paintTheme(); };
  if (own) image.src = own;
}

/** As much of the picture as leaves every word easy to read, on the page itself and on glass, whose brightest part is the dock. */
function glassStrength(spots, back, ink) {
  const way = glare(ink) > glare(back) ? -1 : 1, worst = [...spots].sort((a, b) => way * (glare(a) - glare(b)))[Math.floor(spots.length * .02)];
  const plain = mix(back, ink, .13), bare = Math.min(4.6, contrast(ink, back) * .9), pale = Math.min(4.6, contrast(mix(plain, ink, PALE), plain) * .95);
  for (let strength = 1; strength > .2; strength -= .02) {
    const behind = mix(back, worst, strength), glass = mix(behind, ink, .13);
    if (contrast(ink, behind) >= bare && contrast(mix(glass, ink, PALE), glass) >= pale) return strength;
  }
  return .2;
}

// ---- painting

let themed = [], theme = CONFIG.theme;
function paintTheme() {
  const values = themeValues(theme), style = document.documentElement.style, seen = BEHIND || (GLASS ? null : spots);
  if (seen) {
    const now = PAGE !== 'music' && theme && isColour(theme.background) && isColour(theme.foreground) ? theme : black, back = channels(now.background);      // Music's words are white in every theme
    const card = mix(back, channels(now.foreground), now === black ? .11 : .08), strength = strengthFor(seen, now, BEHIND ? 1 : .6);
    if (PAGE !== 'music') Object.assign(values, { '--wall': strength.toFixed(2), '--solid': rgb(card), '--card': 'rgba(' + card + ', ' + CARD + ')' });
    if (BEHIND) values['--veil'] = window.dekkoLayer ? 'transparent' : 'rgba(' + back + ', ' + (1 - strength).toFixed(2) + ')';      // one is enough: a page inside this one lies on it too
  }
  if (GLASS) {
    const now = theme && isColour(theme.background) && isColour(theme.foreground) ? theme : black, back = channels(now.background), ink = channels(now.foreground);
    if (spots) through = glassStrength(spots, back, ink);
    Object.assign(values, { '--wall': 1, '--shade': 'rgba(' + back + ', ' + (1 - through).toFixed(2) + ')',      // painted into the picture once: seen through, it would be mixed anew for every frame
      '--solid': rgb(mix(back, ink, .13)), '--card': 'rgba(' + ink + ', .09)', '--pane': rgb(mix(back, ink, .1)) });
  }
  document.documentElement.classList.toggle('glass', !!GLASS);
  document.documentElement.classList.toggle('clear', !!BEHIND);
  document.documentElement.classList.toggle('walled', !!(spots || GLASS));
  themed.forEach((name) => style.removeProperty(name));
  themed = Object.keys(values);
  themed.forEach((name) => style.setProperty(name, values[name]));
}

paintTheme();
onPush('theme', (colours) => { theme = colours || CONFIG.theme; paintTheme(); });
if (PAGE !== 'music' && !BEHIND) {      // that one has the cover behind it
  document.body.prepend(wall);
  if (!GLASS) onPush('wallpaper', hang);
}
