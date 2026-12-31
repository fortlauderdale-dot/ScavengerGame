(() => {
  const W = 1344, H = 756, STORE = 'scavenger-v3';
  const canvas = document.getElementById('scene'), ctx = canvas.getContext('2d');
  const stage = document.getElementById('stage'), list = document.getElementById('list');
  const tabs = document.getElementById('tabs'), count = document.getElementById('count');
  const menu = document.getElementById('menu'), done = document.getElementById('done');
  const picture = new Image();
  const items = GROUPS.flatMap((g, group) => g.items.map(([name, ...spots]) => ({ name, spots, group })));

  let found = load(), tab = 0, marks = [], view = { s: 1, x: 0, y: 0 }, min = 1;

  function save() { try { localStorage.setItem(STORE, JSON.stringify(found)); } catch (e) {} }
  function load() {
    try {
      const f = JSON.parse(localStorage.getItem(STORE));
      if (f && typeof f === 'object') return f;
    } catch (e) {}
    return {};
  }
  const total = () => items.filter(t => found[t.name]).length;

  function renderList() {
    count.textContent = `${total()} / ${items.length}`;
    tabs.innerHTML = '';
    GROUPS.forEach((g, i) => {
      const b = document.createElement('button');
      const left = items.filter(t => t.group === i && !found[t.name]).length;
      b.className = (i === tab ? 'on ' : '') + (left ? '' : 'clear');
      b.textContent = g.icon;
      b.setAttribute('aria-label', g.name);
      b.onclick = () => { tab = i; renderList(); };
      tabs.appendChild(b);
    });
    document.getElementById('group').textContent = GROUPS[tab].name;
    list.innerHTML = '';
    for (const t of items.filter(t => t.group === tab)) {
      const li = document.createElement('li');
      li.textContent = t.name;
      li.className = found[t.name] ? 'found' : '';
      list.appendChild(li);
    }
  }

  function clamp() {
    const w = stage.clientWidth, h = stage.clientHeight;
    view.s = Math.min(Math.max(view.s, min), Math.max(min * 6, 4));
    const sw = W * view.s, sh = H * view.s;
    view.x = sw <= w ? (w - sw) / 2 : Math.min(0, Math.max(w - sw, view.x));
    view.y = sh <= h ? (h - sh) / 2 : Math.min(0, Math.max(h - sh, view.y));
  }

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, stage.clientWidth, stage.clientHeight);
    ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.x, dpr * view.y);
    ctx.drawImage(picture, 0, 0, W, H);
    for (const t of items) if (found[t.name]) {
      const [x, y, r] = t.spots[found[t.name] - 1] || t.spots[0];
      ring(x, y, r + 3, '#fff36b');
    }
    for (const m of marks) ring(m.x, m.y, m.r, m.c);
  }
  function ring(x, y, r, color) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(40,20,10,.8)'; ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.stroke();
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
  function fit() { view.s = Math.max(stage.clientWidth / W, stage.clientHeight / H); view.x = (stage.clientWidth - W * view.s) / 2; view.y = 0; clamp(); }

  function zoomAt(px, py, factor) {
    const before = view.s;
    view.s *= factor; clamp();
    const k = view.s / before;
    view.x = px - (px - view.x) * k; view.y = py - (py - view.y) * k;
    clamp(); draw();
  }

  function tap(px, py) {
    const x = (px - view.x) / view.s, y = (py - view.y) / view.s;
    let best = null, near = Infinity;
    for (const t of items) {
      if (found[t.name]) continue;
      t.spots.forEach(([sx, sy, r], i) => {
        const d = Math.hypot(sx - x, sy - y);
        if (d <= Math.max(r, 13 / view.s) && d < near) { best = { t, i }; near = d; }
      });
    }
    if (!best) { flash({ x, y, r: 14 / view.s, c: '#ff6b5e' }, 350); return; }
    found[best.t.name] = best.i + 1; tab = best.t.group;
    save(); renderList(); draw();
    if (total() === items.length) setTimeout(() => done.hidden = false, 600);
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

  document.getElementById('more').onclick = () => menu.hidden = !menu.hidden;
  document.getElementById('hint').onclick = () => {
    menu.hidden = true;
    const left = items.filter(t => !found[t.name]);
    const t = left.find(t => t.group === tab) || left[0];
    if (!t) return;
    tab = t.group; renderList();
    const [x, y] = t.spots[0];
    view.s = Math.max(view.s, min * 3);
    view.x = stage.clientWidth / 2 - x * view.s; view.y = stage.clientHeight / 2 - y * view.s;
    clamp();
    flash({ x: x + 18, y: y - 14, r: 70, c: '#ffffff' }, 1800);
  };
  function restart() {
    found = {}; tab = 0; marks = []; done.hidden = menu.hidden = true;
    save(); renderList(); fit(); draw();
  }
  document.getElementById('over').onclick = restart;
  document.getElementById('again').onclick = restart;

  let ready = false;
  new ResizeObserver(() => { if (ready) resize(); }).observe(stage);
  picture.onload = () => {
    ready = true;
    renderList(); resize(); fit(); draw();
    if (total() === items.length) done.hidden = false;
  };
  picture.src = 'images/level1-beach.jpg';
})();
