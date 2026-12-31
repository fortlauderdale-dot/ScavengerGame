(() => {
  const W = 1000, H = 1500, PER_ROUND = 10, STORE = 'scavenger-v1';
  const SCENES = [
    { name: 'Attic', base: '#8a6644', line: '#6f4f32', pattern: 'boards' },
    { name: 'Garden', base: '#5c8250', line: '#76a05f', pattern: 'grass' },
    { name: 'Beach', base: '#d9bd86', line: '#c4a46a', pattern: 'sand' },
  ];
  const canvas = document.getElementById('scene'), ctx = canvas.getContext('2d');
  const stage = document.getElementById('stage'), list = document.getElementById('list');
  const menu = document.getElementById('menu'), done = document.getElementById('done');
  const names = Object.keys(ITEMS), images = {};
  const world = document.createElement('canvas');
  world.width = W * 1.5; world.height = H * 1.5;
  const wctx = world.getContext('2d');

  const svg = n => `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100">${ITEMS[n]}</svg>`;
  const url = n => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(n));

  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, rand) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  let state, targets = [], marks = [], view = { s: 1, x: 0, y: 0 }, min = 1;

  function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE));
      if (s && Number.isInteger(s.seed) && Array.isArray(s.found)) return s;
    } catch (e) {}
    return null;
  }
  const newSeed = () => Math.floor(Math.random() * 1e9);

  function background(scene, rand) {
    wctx.fillStyle = scene.base; wctx.fillRect(0, 0, W, H);
    wctx.strokeStyle = scene.line; wctx.lineCap = 'round';
    if (scene.pattern === 'boards') {
      wctx.lineWidth = 4;
      for (let y = 0, row = 0; y <= H; y += 90, row++) {
        wctx.beginPath(); wctx.moveTo(0, y); wctx.lineTo(W, y); wctx.stroke();
        for (let x = (row % 2) * 170; x < W; x += 340) {
          wctx.beginPath(); wctx.moveTo(x, y); wctx.lineTo(x, y + 90); wctx.stroke();
        }
      }
    } else {
      const grass = scene.pattern === 'grass';
      wctx.lineWidth = grass ? 3 : 4;
      for (let i = 0; i < 3500; i++) {
        const x = rand() * W, y = rand() * H;
        wctx.beginPath(); wctx.moveTo(x, y);
        wctx.lineTo(x + (rand() - .5) * 8, y - (grass ? 8 + rand() * 12 : 1));
        wctx.stroke();
      }
    }
  }

  function stamp(o) {
    wctx.save();
    wctx.translate(o.x, o.y); wctx.rotate(o.a);
    wctx.shadowColor = 'rgba(30,18,10,.45)'; wctx.shadowBlur = 7; wctx.shadowOffsetY = 5;
    wctx.drawImage(images[o.n], -o.d / 2, -o.d / 2, o.d, o.d);
    wctx.restore();
  }

  function build() {
    const rand = rng(state.seed), scene = SCENES[state.level % SCENES.length];
    const pool = shuffle(names.slice(), rand);
    const wanted = pool.slice(0, PER_ROUND), clutter = pool.slice(PER_ROUND);
    let bag = [];
    const next = () => (bag.length ? bag : (bag = shuffle(clutter.slice(), rand))).pop();
    const piece = (x, y, n = next()) => ({ n, x, y, d: 72 + rand() * 30, a: (rand() - .5) * 2.2 });

    // one target per cell so they are spread across the whole scene
    const cells = shuffle([...Array(12).keys()], rand).slice(0, PER_ROUND);
    targets = wanted.map((n, i) => {
      const cx = cells[i] % 3, cy = Math.floor(cells[i] / 3);
      return piece(70 + cx * 287 + rand() * 285, 70 + cy * 340 + rand() * 340, n);
    });
    const clear = (o, k) => targets.every(t => Math.hypot(t.x - o.x, t.y - o.y) > (t.d + o.d) * k);

    background(scene, rand);
    for (const step of [72, 66]) {
      const layer = [];
      for (let y = 20; y < H + 20; y += step)
        for (let x = 20; x < W + 20; x += step)
          layer.push(piece(x + (rand() - .5) * step * .8, y + (rand() - .5) * step * .8));
      shuffle(layer, rand).forEach(stamp);
    }
    targets.forEach(stamp);
    // a last scatter that tucks around the targets without burying them
    for (let i = 0; i < 160; i++) {
      const o = piece(rand() * W, rand() * H);
      if (clear(o, .36)) stamp(o);
    }
    document.getElementById('level').textContent = scene.name;
    renderList();
  }

  function renderList() {
    list.innerHTML = '';
    for (const t of targets) {
      const li = document.createElement('li');
      li.className = state.found.includes(t.n) ? 'found' : '';
      li.innerHTML = `<img src="${url(t.n)}" alt=""><span>${t.n}</span>`;
      list.appendChild(li);
    }
  }

  function clamp() {
    const w = stage.clientWidth, h = stage.clientHeight;
    view.s = Math.min(Math.max(view.s, min), Math.max(min * 6, 1.6));
    const sw = W * view.s, sh = H * view.s;
    view.x = sw <= w ? (w - sw) / 2 : Math.min(0, Math.max(w - sw, view.x));
    view.y = sh <= h ? (h - sh) / 2 : Math.min(0, Math.max(h - sh, view.y));
  }

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, stage.clientWidth, stage.clientHeight);
    ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.x, dpr * view.y);
    ctx.drawImage(world, 0, 0, W, H);
    for (const t of targets) if (state.found.includes(t.n)) ring(t.x, t.y, t.d * .58, '#fff36b');
    for (const m of marks) ring(m.x, m.y, m.r, m.c);
  }
  function ring(x, y, r, color) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(40,20,10,.8)'; ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = color; ctx.stroke();
  }

  function flash(mark, ms) {
    marks.push(mark); draw();
    setTimeout(() => { marks = marks.filter(m => m !== mark); draw(); }, ms);
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1, w = stage.clientWidth, h = stage.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    min = Math.min(w / W, h / H);
    clamp(); draw();
  }
  function fit() { view.s = Math.max(stage.clientWidth / W, stage.clientHeight / H); view.x = view.y = 0; clamp(); }

  function zoomAt(px, py, factor) {
    const before = view.s;
    view.s *= factor; clamp();
    const k = view.s / before;
    view.x = px - (px - view.x) * k; view.y = py - (py - view.y) * k;
    clamp(); draw();
  }

  function tap(px, py) {
    const x = (px - view.x) / view.s, y = (py - view.y) / view.s;
    const hit = targets.find(t => !state.found.includes(t.n) &&
      Math.hypot(t.x - x, t.y - y) <= Math.max(t.d * .46, 20 / view.s));
    if (!hit) { flash({ x, y, r: 14 / view.s, c: '#ff6b5e' }, 350); return; }
    state.found.push(hit.n); save(); renderList(); draw();
    if (state.found.length === targets.length) setTimeout(() => done.hidden = false, 600);
  }

  // one finger drags, two fingers pinch, a still touch is a tap
  const fingers = new Map();
  let moved = 0;
  const at = e => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    if (!fingers.size) moved = 0; else moved = 99;
    fingers.set(e.pointerId, at(e));
    menu.hidden = true;
  });
  canvas.addEventListener('pointermove', e => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    const now = at(e), other = [...fingers].find(([id]) => id !== e.pointerId);
    moved += Math.hypot(now.x - old.x, now.y - old.y);
    fingers.set(e.pointerId, now);
    if (other) {
      const o = other[1];
      const was = Math.hypot(old.x - o.x, old.y - o.y), is = Math.hypot(now.x - o.x, now.y - o.y);
      view.x += (now.x - old.x) / 2; view.y += (now.y - old.y) / 2;
      if (was > 0) zoomAt((now.x + o.x) / 2, (now.y + o.y) / 2, is / was);
    } else {
      view.x += now.x - old.x; view.y += now.y - old.y; clamp(); draw();
    }
  });
  const lift = e => {
    const p = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (p && e.type === 'pointerup' && !fingers.size && moved < 10) tap(p.x, p.y);
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const p = at(e); zoomAt(p.x, p.y, Math.exp(-e.deltaY * .0015));
  }, { passive: false });

  function start(level, seed, found = []) {
    state = { level, seed, found };
    marks = []; done.hidden = menu.hidden = true;
    save(); build(); resize(); fit(); draw();
  }

  document.getElementById('more').onclick = () => menu.hidden = !menu.hidden;
  document.getElementById('hint').onclick = () => {
    menu.hidden = true;
    const t = targets.find(t => !state.found.includes(t.n));
    if (!t) return;
    view.s = Math.max(view.s, min * 2);
    view.x = stage.clientWidth / 2 - t.x * view.s; view.y = stage.clientHeight / 2 - t.y * view.s;
    clamp();
    flash({ x: t.x + 35, y: t.y - 25, r: 130, c: '#ffffff' }, 1800);
  };
  document.getElementById('fresh').onclick = () => start(state.level, newSeed());
  document.getElementById('next').onclick = () => start(state.level + 1, newSeed());
  new ResizeObserver(() => { if (state) resize(); }).observe(stage);

  Promise.all(names.map(n => new Promise((ok, fail) => {
    const img = new Image();
    img.onload = ok; img.onerror = () => fail(new Error(n));
    img.src = url(n); images[n] = img;
  }))).then(() => {
    wctx.scale(1.5, 1.5);
    const s = load();
    if (s) start(s.level, s.seed, s.found); else start(0, newSeed());
    if (state.found.length === targets.length) done.hidden = false;
  });
})();
