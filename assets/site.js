// Menu
const btn = document.querySelector('.menu'), nav = document.querySelector('.nav');
const setMenu = open => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); };
btn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); } });

// Project filter
const buttons = [...document.querySelectorAll('.filters button')], items = [...document.querySelectorAll('.plist li[data-c]')];
const status = document.getElementById('count');
buttons.forEach(b => b.addEventListener('click', () => {
  buttons.forEach(x => x.setAttribute('aria-pressed', x === b));
  const c = b.dataset.f;
  items.forEach(i => { i.hidden = c !== 'all' && !i.dataset.c.split(' ').includes(c); });
  status.textContent = items.filter(i => !i.hidden).length + ' projects shown';
}));

// Trace: a simulated ECG at 500 Hz with 50 Hz mains noise and baseline drift.
// The filtered side is computed here with a 20 ms moving average, exactly one
// mains period, which cancels 50 Hz; a 0.6 s average is then subtracted for drift.
const cv = document.getElementById('trace'), ctx = cv.getContext('2d'), range = document.getElementById('split');
const FS = 500, SEC = 8, N = FS * SEC, PAD = 300;
const waves = [[-.20, .025, .13], [-.035, .009, -.12], [0, .011, 1], [.035, .010, -.24], [.24, .045, .27]];
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
const beats = []; for (let t = -.4; t < SEC + 1.6;) { beats.push(t); t += .84 + rnd() * .09; }
const raw = Float32Array.from({ length: N + 2 * PAD }, (_, k) => {
  const t = (k - PAD) / FS; let v = 0;
  for (const b of beats) if (Math.abs(t - b) < .5) for (const [m, s, a] of waves) v += a * Math.exp(-((t - b - m) ** 2) / (2 * s * s));
  return v + .17 * Math.sin(2 * Math.PI * 50 * t) + .16 * Math.sin(2 * Math.PI * .23 * t + 1) + .05 * rnd();
});
const avg = (x, w) => { const y = new Float32Array(x.length), h = w >> 1; let s = 0;
  for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= w) s -= x[i - w]; if (i >= h) y[i - h] = s / Math.min(i + 1, w); } return y; };
const smooth = avg(raw, 10), drift = avg(smooth, 300), clean = smooth.map((v, i) => v - drift[i]);

function draw() {
  const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, r.width, r.height);
  const px = Math.max(150, r.width / SEC), thumb = 44, x = thumb / 2 + range.value / 1000 * (r.width - thumb);
  const line = (data, from, to, color, w) => {
    ctx.save(); ctx.beginPath(); ctx.rect(from, 0, to - from, r.height); ctx.clip(); ctx.beginPath();
    for (let i = 0; i < N; i++) { const X = i / FS * px; if (X > to + 2) break; if (X < from - 2) continue;
      ctx.lineTo(X, r.height * .68 - data[i + PAD] * r.height * .44); }
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
  };
  line(raw, 0, x, '#1d4d56', 1.1); line(clean, x, r.width, '#c1621a', 2);
}
range.addEventListener('input', draw); new ResizeObserver(draw).observe(cv);
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const end = +range.value, t0 = performance.now(); let stop = false;
  ['pointerdown', 'keydown'].forEach(e => range.addEventListener(e, () => stop = true, { once: true }));
  const step = t => { if (stop) return; const p = Math.min((t - t0) / 1600, 1), e = 1 - (1 - p) ** 3;
    range.value = 1000 - (1000 - end) * e; draw(); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
draw();
