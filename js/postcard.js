// The printed page round a postcard: laid out like a leaf from a Mughal album, with flowering plants in the
// margin, ruled lines of gold and colour round the picture, and a scalloped arch with blue and gold corners.
const GOLD = '#b8862f', PALE = '#e6c574', BLUE = '#1d3557', RED = '#a5402a', PAPER = '#f8eed8', LEAF = '#5d7a45';

// a flowering plant growing up from (0, 0), about 100 tall. kind: 0 poppy, 1 iris, 2 tulip, 3 narcissus
export function plant(g, kind) {
  const line = (w, c, d) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(new Path2D(d)); }, fill = (c, d) => { g.fillStyle = c; g.fill(new Path2D(d)); };
  g.lineCap = 'round';
  // leaves, long and curling, in pairs
  for (const s of [-1, 1]) { g.save(); g.scale(s, 1);
    fill(LEAF, 'M0 0C10 -8 24 -14 27 -34C14 -28 3 -18 0 0Z'); fill('#7b9558', 'M0 -4C6 -16 16 -26 15 -48C5 -38 0 -22 0 -4Z');
    line(1, GOLD, 'M1 -2C10 -10 21 -18 26 -32'); g.restore(); }
  line(1.8, LEAF, 'M0 0C1 -26 -1 -48 0 -72'); line(1.4, LEAF, 'M0 -24C-6 -40 -20 -44 -22 -58'); line(1.4, LEAF, 'M0 -24C6 -40 20 -44 22 -58');
  const head = (x, y, k, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k);
    if (kind === 0) { for (let i = 0; i < 5; i++) { g.save(); g.rotate((i - 2) * 0.62); fill(i % 2 ? '#c4503c' : '#b03a2c', 'M0 4C-12 -2 -13 -18 0 -21C13 -18 12 -2 0 4Z'); line(0.8, '#e08a6c', 'M0 0V-15'); g.restore(); } fill(PALE, 'M-4 0A4 4 0 1 1 4 0A4 4 0 1 1 -4 0Z'); }
    if (kind === 1) { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); fill('#54508f', 'M0 0C8 -6 20 -2 19 11C10 11 2 8 0 0Z'); fill('#7d78b8', 'M0 0C4 -10 14 -14 14 -23C4 -22 -1 -12 0 0Z'); g.restore(); } fill('#6a65a6', 'M0 2C-9 -8 -6 -20 0 -26C6 -20 9 -8 0 2Z'); fill('#54508f', 'M0 0C-6 7 -5 14 0 19C5 14 6 7 0 0Z'); line(1.8, PALE, 'M0 1V9'); }
    if (kind === 2) { fill('#c0452e', 'M0 4C-13 2 -13 -14 -9 -24C-5 -18 -3 -16 0 -26C3 -16 5 -18 9 -24C13 -14 13 2 0 4Z'); fill('#dd8a4a', 'M0 3C-5 -4 -4 -16 0 -25C4 -16 5 -4 0 3Z'); }
    if (kind === 3) { for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * 1.0472); fill('#fffaf0', 'M0 0C-7 -5 -5 -15 0 -18C5 -15 7 -5 0 0Z'); line(0.7, '#c9a65a', 'M0 0C-7 -5 -5 -15 0 -18C5 -15 7 -5 0 0Z'); g.restore(); } fill('#e0932c', 'M-5 0A5 5 0 1 1 5 0A5 5 0 1 1 -5 0Z'); }
    g.restore(); };
  head(-22, -60, 0.72, -0.4); head(22, -60, 0.72, 0.4); head(0, -76, 0.95, 0);
}

// the outline of a scalloped arch over a window from x to x + w: it springs from a small step at each side and rises to a point
export function arch(x, y, w, rise, down) {
  const p = new Path2D(), n = 5, step = 0.045, pts = [];
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push([step + (1 - step) * (1 - Math.cos(a)), Math.pow(Math.sin(a), 1.12)]); }
  const half = (s) => { // s = 1: left side, going up; the right side is its mirror image
    const X = (q) => s > 0 ? x + q * w / 2 : x + w - q * w / 2, Y = (q) => y + rise * (1 - q), out = [];
    for (let i = 0; i < n; i++) {
      const ax = X(pts[i][0]), ay = Y(pts[i][1]), bx = X(pts[i + 1][0]), by = Y(pts[i + 1][1]), dx = bx - ax, dy = by - ay, k = 0.36, nx = dy * s * k, ny = -dx * s * k;
      out.push(i < n - 1 ? [ax, ay, ax + dx * 0.1 + nx, ay + dy * 0.1 + ny, ax + dx * 0.9 + nx, ay + dy * 0.9 + ny, bx, by] : [ax, ay, ax + dx * 0.15, ay - rise * 0.13, bx - dx * 0.12, by + rise * 0.1, bx, by]); // the last one sweeps up into the point
    }
    return out;
  };
  p.moveTo(x, down); p.lineTo(x, y + rise); const l = half(1), r = half(-1); p.lineTo(l[0][0], l[0][1]);
  for (const c of l) p.bezierCurveTo(...c.slice(2));
  for (const c of r.reverse()) p.bezierCurveTo(c[4], c[5], c[2], c[3], c[0], c[1]);
  p.lineTo(x + w, y + rise); p.lineTo(x + w, down); p.closePath(); return p;
}

// gold vines curling through a corner
function vine(g, w, h) {
  g.strokeStyle = PALE; g.lineCap = 'round';
  const curl = (x, y, r, a, s, deep) => { // a tendril winding inwards, with leaves on the way
    g.lineWidth = Math.max(1.6, r * 0.05); g.beginPath();
    for (let i = 0; i <= 44; i++) { const t = i / 44, q = a + s * t * 7.4, k = r * (1 - t * 0.8); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * k, y + Math.sin(q) * k); }
    g.stroke();
    for (let i = 1; i < 9; i++) { const t = i / 10, q = a + s * t * 7.4, k = r * (1 - t * 0.8), out = r * 0.17; g.save(); g.translate(x + Math.cos(q) * k, y + Math.sin(q) * k); g.rotate(q + (i % 2 ? 0.7 : 2.6) * s); g.fillStyle = i % 2 ? PALE : '#7fa38a'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(out * 0.5, -out * 0.42, out, 0); g.quadraticCurveTo(out * 0.5, out * 0.42, 0, 0); g.fill(); g.restore(); }
    g.save(); g.translate(x, y); for (let i = 0; i < 6; i++) { g.rotate(1.0472); g.fillStyle = deep ? '#d9745a' : '#f3e3c0'; g.beginPath(); g.ellipse(r * 0.13, 0, r * 0.12, r * 0.075, 0, 0, 7); g.fill(); } g.fillStyle = PALE; g.beginPath(); g.arc(0, 0, r * 0.06, 0, 7); g.fill(); g.restore();
  };
curl(84, 92, 74, 0.4, 1, true); curl(222, 58, 48, 3.4, -1, false); curl(52, 214, 46, -1.4, -1, false); curl(318, 38, 30, 3.3, 1, true); curl(30, 298, 26, -1.4, 1, true); curl(388, 24, 18, 3.3, -1, false);
}

export const PAGE = { W: 1200, H: 1500, x: 124, y: 124, w: 952, h: 1064 }; // the page, and the window for the picture

export async function drawPage(g, title, sub, foot) {
  const { W, H, x, y, w, h } = PAGE;
  // the picture is already on the page: everything else is laid round and over it
  const window_ = arch(x, y + 26, w, 380, y + h), corners = new Path2D(); corners.rect(x - 1, y - 1, w + 2, 407); corners.addPath(window_);
  g.save(); g.beginPath(); g.rect(x, y, w, 406); g.clip(); g.fillStyle = BLUE; g.fill(corners, 'evenodd');
  g.save(); g.clip(corners, 'evenodd'); g.translate(x, y); vine(g, w / 2, 330); g.translate(w, 0); g.scale(-1, 1); vine(g, w / 2, 330); g.restore();
  g.restore();
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.lineJoin = 'round'; g.lineWidth = 15; g.strokeStyle = PALE; g.stroke(window_); g.lineWidth = 9; g.strokeStyle = '#fbf3e0'; g.stroke(window_); g.lineWidth = 2.5; g.strokeStyle = RED; g.stroke(window_); g.restore();

  // the margin: warm paper flecked with gold
  const paper = new Path2D(); paper.rect(0, 0, W, H); paper.rect(x, y, w, h); g.save(); g.clip(paper, 'evenodd');
  const wash = g.createLinearGradient(0, 0, W, H); wash.addColorStop(0, '#fbf3e1'); wash.addColorStop(0.5, PAPER); wash.addColorStop(1, '#f3e5c8'); g.fillStyle = wash; g.fillRect(0, 0, W, H);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(190,142,54,${0.15 + r() * 0.4})`; g.fillRect(r() * W, r() * H, 1 + r() * 3.2, 1 + r() * 2.4); }
  const put = (px, py, k, kind, flip = 1) => { g.save(); g.translate(px, py); g.scale(k * flip, k); plant(g, kind); g.restore(); };
  for (let i = 0; i < 9; i++) for (const sd of [0, 1]) put(sd ? W - 58 : 58, 268 + i * 116, 0.94, (i + sd) % 4); // up the sides
  for (let i = 0; i < 10; i++) put(120 + i * 106.7, 101, 0.76, (i < 5 ? i : 9 - i) % 4);
  g.restore();
  // ruled lines round the picture and the page
  const rule = (d, lw, c) => { g.lineWidth = lw; g.strokeStyle = c; g.strokeRect(x - d, y - d, w + d * 2, h + d * 2); };
  rule(3, 6, PALE); rule(8, 3, BLUE); rule(12.500, 4, GOLD); rule(16.500, 1.500, RED);
  g.lineWidth = 5; g.strokeStyle = GOLD; g.strokeRect(13, 13, W - 26, H - 26); g.lineWidth = 1.5; g.strokeStyle = RED; g.strokeRect(20, 20, W - 40, H - 40);

  // the title panel under the picture, with a star at each end
  await Promise.all([document.fonts.load('600 92px Cormorant'), document.fonts.load('500 46px Cormorant')]).catch(() => {});
  const ty = y + h + 34, th = 200, tx = 124, tw = W - 248, notch = 26, panel = new Path2D();
  panel.moveTo(tx + notch, ty); panel.lineTo(tx + tw - notch, ty); panel.quadraticCurveTo(tx + tw - notch, ty + notch, tx + tw, ty + notch); panel.lineTo(tx + tw, ty + th - notch); panel.quadraticCurveTo(tx + tw - notch, ty + th - notch, tx + tw - notch, ty + th); panel.lineTo(tx + notch, ty + th); panel.quadraticCurveTo(tx + notch, ty + th - notch, tx, ty + th - notch); panel.lineTo(tx, ty + notch); panel.quadraticCurveTo(tx + notch, ty + notch, tx + notch, ty); panel.closePath();
  g.fillStyle = '#fffaf0'; g.fill(panel); g.lineWidth = 8; g.strokeStyle = PALE; g.stroke(panel); g.lineWidth = 2.5; g.strokeStyle = RED; g.stroke(panel);
  for (const px of [tx + 62, tx + tw - 62]) { g.save(); g.translate(px, ty + th / 2); for (const [k, c] of [[34, BLUE], [25, PALE], [17, RED]]) { g.fillStyle = c; for (const a of [0, Math.PI / 4]) { g.save(); g.rotate(a); g.fillRect(-k * 0.76, -k * 0.76, k * 1.52, k * 1.52); g.restore(); } } g.fillStyle = PALE; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.restore(); }
  g.textAlign = 'center'; g.fillStyle = '#23160f'; g.font = '600 90px Cormorant, Georgia, serif'; g.fillText(title, W / 2, ty + 102);
  let size = 44; g.fillStyle = '#923f21'; do { g.font = `500 ${size}px Cormorant, Georgia, serif`; size -= 2; } while (g.measureText(sub).width > tw - 230 && size > 26); g.fillText(sub, W / 2, ty + 160);
  g.fillStyle = 'rgba(35,22,15,.62)'; g.font = '500 23px system-ui, sans-serif'; g.fillText(foot, W / 2, ty + th + 44);
}
