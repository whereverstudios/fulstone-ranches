/* Haystack, roots and inquiry form */
(() => {
  /* a = share of alfalfa, g = grass, n = grain, br = browned by sun or rain */
  const HAY = [
    { id: 'premium-alfalfa', n: 'Premium Alfalfa', s: '2nd and 3rd cutting', d: 'Bright green, leafy and highly palatable. A top choice for horses that need consistent quality nutrition.', mix: [1, 0, 0], br: 0, f: ['horse'] },
    { id: 'premium-orchard', n: 'Premium Orchard Grass', s: 'Grass', d: 'Soft, leafy and green, often blended with bromes and clover. The reliable all-purpose horse hay.', mix: [0, 1, 0], br: 0, f: ['horse'] },
    { id: 'low-carb', n: 'Low-Carb Orchard Grass', s: 'Tested for starch and carbs', d: 'Specifically tested for low starches and carbohydrates. Suited to easy keepers, older horses and metabolic-prone animals.', mix: [0, 1, 0], br: .15, f: ['easy'] },
    { id: 'high-energy', n: 'High-Energy Orchard Grass', s: 'Performance blend', d: 'For working and competition horses. Green and nutritious inside, even when the outside is sun-bleached.', mix: [0, 1, 0], br: .3, f: ['work'] },
    { id: 'weed-free', n: 'Weed-Free Orchard Grass', s: 'Certified by the State of Nevada', d: 'Approved for federal and protected lands: trailheads, parks and wilderness. Look for the official multi-colored twine.', mix: [0, 1, 0], br: 0, f: ['trail', 'horse'], twine: 'multi' },
    { id: 'alfalfa-grass', n: 'Alfalfa Grass Blend', s: '70% alfalfa, 30% grass', d: 'Heavier on alfalfa, with grass for bulk. A versatile feed for horses and donkeys.', mix: [.7, .3, 0], br: 0, f: ['horse'] },
    { id: 'grass-alfalfa', n: 'Grass Alfalfa Blend', s: '70% grass, 30% alfalfa', d: 'Grass-forward with a touch of alfalfa. Extra fiber for horses and livestock with lower protein needs.', mix: [.3, .7, 0], br: 0, f: ['horse'] },
    { id: 'meadow', n: 'Meadow Mix Grass', s: 'Orchard, bromes, clover and more', d: 'A multi-species salad bowl. The natural variety adds nutrition. Great for horses, sheep and goats.', mix: [.1, .9, 0], br: .1, f: ['horse', 'goat'], flowers: 1 },
    { id: 'economy', n: 'Economy Alfalfa', s: '#2 grade', d: 'Slightly off-color or drier, and still solid nutrition. The more economical option.', mix: [1, 0, 0], br: .45, f: [] },
    { id: 'dairy', big: 1, n: 'Dairy Test Hay', s: 'High TDN, high RFV', d: 'Tested hay for milking cows, high in digestible nutrients and relative feed value.', mix: [1, 0, 0], br: 0, f: ['dairy'] },
    { id: 'cow', big: 1, n: 'Cow Hay', s: 'Good quality', d: 'For feeder cattle, bred cows or dry cows.', mix: [.5, .5, 0], br: .25, f: ['beef'] },
    { id: 'spring-grain', big: 1, n: 'Spring Grain Hay', s: 'Oats, barley, wheat', d: 'Green with seed heads. A softer grain hay suitable for horses, cattle, sheep and goats.', mix: [0, .3, .7], br: .1, f: ['beef', 'goat', 'horse'] },
    { id: 'winter-grain', big: 1, n: 'Winter Grain Hay', s: 'Wheat and triticale', d: 'More mature and drier, sometimes straw-like. Nutritious for cattle, and it can double as bedding.', mix: [0, 0, 1], br: .35, f: ['beef'] },
    { id: 'off-grade', big: 1, n: 'Cow-Grade Hay', s: 'Off-grade', d: 'Rained on or discolored, still nutritious. Ideal for cattle and goats.', mix: [.4, .6, 0], br: .75, f: ['beef', 'goat'] },
  ];
  const stack = document.getElementById('stack'), info = document.getElementById('bale-info');
  const picks = new Set(); let current = null;

  /* ---------- paint a bale face out of a few thousand stems ---------- */
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = c => `rgb(${c.map(v => v | 0).join()})`;
  function paint(cv, h, seed) {
    const w = cv.width, H = cv.height, c = cv.getContext('2d');
    let s = seed * 9301 + 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const A = [62, 104, 44], G = [126, 148, 68], N = [203, 170, 84], B = [150, 124, 74];
    c.fillStyle = rgb(lerp([40, 58, 26], [82, 64, 34], Math.max(h.br, h.mix[2] * .7))); c.fillRect(0, 0, w, H);
    const count = h.big ? 3300 : 2300;
    for (let i = 0; i < count; i++) {
      const p = rnd(), k = p < h.mix[0] ? 0 : p < h.mix[0] + h.mix[1] ? 1 : 2;
      let col = lerp([A, G, N][k], B, rnd() < h.br ? .55 + rnd() * .45 : h.br * .25);
      const lit = .55 + rnd() * .85; col = col.map(v => Math.min(255, v * lit));
      c.strokeStyle = c.fillStyle = rgb(col);
      const X = rnd() * w, Y = rnd() * H, a = (rnd() - .5) * (k ? .75 : 1.5) + (rnd() < .12 ? 1.4 : 0), l = (k ? 16 : 8) + rnd() * (k ? 34 : 15);
      c.lineWidth = 1 + rnd() * (k === 2 ? 2.4 : 1.9);
      c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); c.stroke();
      if (k === 0 && rnd() < .6) { c.beginPath(); c.ellipse(X, Y, 3.4, 1.9, a, 0, 7); c.fill(); }
      if (k === 2 && rnd() < .16) for (let j = 0; j < 5; j++) { c.beginPath(); c.ellipse(X + Math.cos(a) * j * 4, Y + Math.sin(a) * j * 4, 3.2, 1.7, a + (j % 2 ? .5 : -.5), 0, 7); c.fill(); }
      if (h.flowers && rnd() < .012) { c.fillStyle = rnd() < .5 ? '#d9a9c4' : '#efe6c0'; c.beginPath(); c.arc(X, Y, 3, 0, 7); c.fill(); }
    }
    /* flake seams */
    const flakes = 9; for (let i = 1; i < flakes; i++) { const X = w * i / flakes + (rnd() - .5) * 8; c.strokeStyle = 'rgba(18,22,6,.3)'; c.lineWidth = 3; c.beginPath(); c.moveTo(X, 0); c.quadraticCurveTo(X + (rnd() - .5) * 14, H / 2, X + (rnd() - .5) * 8, H); c.stroke(); }
    /* rounded light */
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,246,200,.28)'); g.addColorStop(.22, 'rgba(255,246,200,0)'); g.addColorStop(.7, 'rgba(10,16,0,0)'); g.addColorStop(1, 'rgba(10,16,0,.5)'); c.fillStyle = g; c.fillRect(0, 0, w, H);
    /* twine */
    const lines = h.big ? [.14, .29, .43, .57, .71, .86] : [.3, .7];
    lines.forEach(q => { const Y = H * q; c.lineWidth = 6; c.strokeStyle = 'rgba(10,14,0,.4)'; c.beginPath(); c.moveTo(0, Y + 3); c.lineTo(w, Y + 3); c.stroke();
      const cols = h.twine ? ['#f2602e', '#2f62c4', '#f3d548'] : ['#f2602e', '#d94c1d'];
      for (let X = 0, j = 0; X < w; X += 9, j++) { c.strokeStyle = cols[j % cols.length]; c.lineWidth = 4.4; c.beginPath(); c.moveTo(X, Y + 1); c.lineTo(X + 10, Y - 1); c.stroke(); } });
  }

  const rows = [[0, 1, 2, 3], [4, 5, 6, 7, 8], [9, 10, 11, 12, 13]];
  rows.forEach((ids, r) => {
    const row = document.createElement('div'); row.className = 'row row-' + r;
    ids.forEach(i => {
      const h = HAY[i], b = document.createElement('button');
      b.type = 'button'; b.className = 'bale' + (h.big ? ' big' : ''); b.dataset.id = h.id; b.setAttribute('aria-pressed', 'false');
      const cv = document.createElement('canvas'); cv.width = 420; cv.height = h.big ? 330 : 230; cv.setAttribute('aria-hidden', 'true');
      const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = h.n;
      b.append(cv, tag); b.addEventListener('click', () => show(h, true)); row.append(b);
      h.el = b; h.cv = cv;
    });
    stack.append(row);
  });
  /* paint when the stack is close, a bale per frame */
  new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); let i = 0; (function next() { if (i < HAY.length) { paint(HAY[i].cv, HAY[i], ++i); setTimeout(next, 0); } })(); }, { rootMargin: '900px' }).observe(stack);

  const WHO = { horse: 'horses', work: 'working and competition horses', easy: 'easy keepers and older horses', trail: 'pack and trail stock on public land', beef: 'beef cattle', dairy: 'dairy cows', goat: 'sheep and goats' };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  function show(h, user) {
    current = h; HAY.forEach(o => { o.el.setAttribute('aria-pressed', o === h); });
    info.replaceChildren();
    info.append(el('h3', '', h.n), el('p', 'sub', h.s), el('p', '', h.d));
    info.append(el('p', 'fmt', h.big ? 'Big bale, for bulk feeding. Contact the office for wholesale pricing and delivery.' : 'Small bale, about 100 lbs with 18 to 20 flakes. Check your local feed store or ask the office.'));
    const b = el('button', 'btn', picks.has(h.id) ? 'Take it off my list' : 'Add to my inquiry'); b.type = 'button';
    b.addEventListener('click', () => { picks.has(h.id) ? picks.delete(h.id) : picks.add(h.id); show(h); list(); info.querySelector('button').focus({ preventScroll: true }); });
    info.append(b);
    if (picks.size) { const a = el('a', 'more', `Go to my inquiry (${picks.size})`); a.href = '#contact'; info.append(a); }
    if (user && innerWidth < 900) info.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function filter(k) {
    document.querySelectorAll('.who button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
    const hits = HAY.filter(h => h.f.includes(k));
    stack.classList.toggle('filtering', !!k);
    HAY.forEach(h => h.el.classList.toggle('hit', hits.includes(h)));
    document.getElementById('hits').textContent = `${hits.length} ${hits.length === 1 ? 'hay' : 'hays'} for ${WHO[k]}: ${hits.map(h => h.n).join(', ')}.`;
    show(hits.find(h => h.id === 'high-energy' || h.id === 'weed-free' && k === 'trail') || hits[0]);
  }
  document.querySelectorAll('.who button').forEach(b => b.addEventListener('click', () => filter(b.dataset.k)));
  show(HAY[0]);

  /* ---------- inquiry ---------- */
  const form = document.getElementById('inquiry'), chosen = document.getElementById('chosen');
  function list() {
    chosen.replaceChildren(); chosen.hidden = !picks.size; if (!picks.size) return;
    chosen.append(el('p', '', 'Asking about:'));
    const ul = el('ul'); picks.forEach(id => { const h = HAY.find(o => o.id === id), li = el('li', '', h.n), b = el('button', '', 'Remove'); b.type = 'button'; b.setAttribute('aria-label', 'Remove ' + h.n); b.addEventListener('click', () => { picks.delete(id); list(); show(current); }); li.append(b); ul.append(li); });
    chosen.append(ul);
  }
  form.addEventListener('submit', e => {
    e.preventDefault(); const f = new FormData(form), hays = [...picks].map(id => '- ' + HAY.find(o => o.id === id).n);
    const body = [f.get('message'), hays.length ? '\nHay I am interested in:\n' + hays.join('\n') : '', '\n' + f.get('name'), f.get('phone')].filter(Boolean).join('\n');
    location.href = 'mailto:office@fulstoneranches.com?subject=' + encodeURIComponent(`${f.get('topic')} inquiry from ${f.get('name')}`) + '&body=' + encodeURIComponent(body);
    document.getElementById('sent').textContent = 'Your email app should open with the message ready to send. If it doesn’t, call 775-465-2341.';
  });
  document.querySelectorAll('[data-topic]').forEach(a => a.addEventListener('click', () => { form.topic.value = a.dataset.topic; }));

  /* ---------- roots grow down from the bottom of the stack ---------- */
  const rc = document.getElementById('roots'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let segs = [], drawn = 0, going = false;
  function seedRoots() {
    const d = Math.min(devicePixelRatio || 1, 2), w = rc.clientWidth, h = rc.clientHeight; rc.width = w * d; rc.height = h * d;
    const c = rc.getContext('2d'); c.scale(d, d); c.lineCap = 'round'; segs = []; drawn = 0;
    let s = 41; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const grow = (x, y, a, wd, len, t) => { for (let i = 0; i < len && wd > .25; i++) { a += (rnd() - .5) * .55 + (Math.PI / 2 - a) * .045; const nx = x + Math.cos(a) * 7, ny = y + Math.sin(a) * 7; segs.push([t + i, x, y, nx, ny, wd]); x = nx; y = ny; wd *= .978; if (rnd() < .13) grow(x, y, a + (rnd() < .5 ? -1 : 1) * (.5 + rnd() * .6), wd * .6, len * .42, t + i); } };
    for (let x = 10; x < w; x += 26 + rnd() * 42) grow(x, 0, Math.PI / 2 + (rnd() - .5) * .5, 1.2 + rnd() * 2, h / 7 * (.35 + rnd() * .7), rnd() * 12);
    segs.sort((a, b) => a[0] - b[0]);
    return c;
  }
  let rctx = seedRoots(); 
  const putRoots = n => { for (; drawn < n && drawn < segs.length; drawn++) { const [, a, b, c2, d, w] = segs[drawn]; rctx.strokeStyle = 'rgba(226,205,160,.5)'; rctx.lineWidth = w; rctx.beginPath(); rctx.moveTo(a, b); rctx.lineTo(c2, d); rctx.stroke(); } };
  new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); going = true; if (still) return putRoots(1e9); const t0 = performance.now(); (function step(t) { const p = Math.min(1, (t - t0) / 2600); putRoots(segs.length * Math.max(0, p)); if (p < 1) requestAnimationFrame(step); })(t0); }, { threshold: .15 }).observe(rc);
  let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; rctx = seedRoots(); if (going) putRoots(1e9); });
})();
