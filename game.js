(() => {
  const W = 1344, KEY = 'wife_hunt_progress', WORLD = document.body.dataset.world;
  const setup = new URLSearchParams(location.search).get('setup') === 'true';
  const $ = id => document.getElementById(id);
  const canvas = $('scene'), ctx = canvas.getContext('2d'), stage = $('stage');
  const picture = new Image();
  let H = 756, cover = 1, min = 1, view = { s: 1, x: 0, y: 0 }, tab = 0, marks = [];
  let found = load(), shown = null;

  const items = () => LEVEL.groups.flatMap((g, gi) => g.items.map((t, i) => ({ t, gi, id: `${gi}:${t.name}` }))).filter(o => o.t.name && o.t.x != null);
  const spots = t => [[t.x, t.y, t.r], ...(t.also || [])];
  const px = t => t.x / 100 * W, py = t => t.y / 100 * H, pw = v => v / 100 * W;

  function store() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function load() { return store()[WORLD] || {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ ...store(), [WORLD]: found })); } catch (e) {} }

  // Each sprite is trimmed to what is visible, and the white sticker edge is peeled off so it sits in the crowd.
  const art = {}, loading = {};
  function prepare(src) {
    return loading[src] ||= new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        const data = g.getImageData(0, 0, c.width, c.height), d = data.data, w = c.width, h = c.height;
        const clear = (x, y) => x < 0 || y < 0 || x >= w || y >= h || d[(y * w + x) * 4 + 3] < 40;
        for (let pass = 0; pass < Math.ceil(Math.max(w, h) / 120); pass++) {
          const peel = [];
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const k = (y * w + x) * 4;
            if (d[k + 3] >= 40 && Math.min(d[k], d[k + 1], d[k + 2]) > 205 && (clear(x - 1, y) || clear(x + 1, y) || clear(x, y - 1) || clear(x, y + 1))) peel.push(k);
          }
          for (const k of peel) d[k + 3] = 0;
        }
        g.putImageData(data, 0, 0);
        let x0 = w, y0 = h, x1 = 0, y1 = 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!clear(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        art[src] = { art: c, box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1] };
        resolve();
      };
      img.onerror = resolve;
      img.src = src;
    });
  }
  const sprites = LEVEL.sprites.map(s => ({ data: s, src: s.src }));
  const size = s => { const w = pw(s.data.w); return [w, w * s.box[3] / s.box[2]]; };
  const itemSize = t => { const b = art[t.src]?.box, w = pw(t.w); return [w, b ? w * b[3] / b[2] : w]; };
  function paint(a, x, y, w, h) {
    ctx.fillStyle = 'rgba(60,35,20,.22)';
    ctx.beginPath(); ctx.ellipse(x, y + h * .47, w * .42, h * .06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(a.art, ...a.box, x - w / 2, y - h / 2, w, h);
  }
  function redrawFront(outlines) {
    for (const outline of outlines || []) {
      ctx.save(); ctx.beginPath();
      for (const [a, b] of outline) ctx.lineTo(a / 100 * W, b / 100 * H);
      ctx.clip(); ctx.drawImage(picture, 0, 0, W, H); ctx.restore();
    }
  }

  function renderList() {
    const all = items();
    const counted = all.length ? all : LEVEL.sprites.map(s => ({ id: s.id }));
    $('count').textContent = `${counted.filter(o => found[o.id]).length} / ${counted.length}`;
    // categories show up once they have items (setup always shows them)
    const used = LEVEL.groups.map((g, i) => setup || all.some(o => o.gi === i));
    if (!used[tab]) tab = Math.max(used.indexOf(true), 0);
    $('tabs').hidden = !used.includes(true);
    $('tabs').innerHTML = '';
    LEVEL.groups.forEach((g, i) => {
      if (!used[i]) return;
      const b = document.createElement('button');
      const mine = all.filter(o => o.gi === i), done = mine.length && mine.every(o => found[o.id]);
      b.className = (i === tab ? 'on ' : '') + (done ? 'clear' : '');
      b.textContent = g.name;
      b.onclick = () => { tab = i; renderList(); api.changed(); };
      $('tabs').appendChild(b);
    });
    $('group').textContent = LEVEL.groups[tab].name;
    fill($('list'), all.filter(o => o.gi === tab).map(o => [o.t.name, found[o.id]]));
    fill($('family'), LEVEL.sprites.map(s => [s.name, found[s.id]]));
    renderSecret(all);
  }
  function fill(ul, rows) {
    ul.innerHTML = '';
    for (const [name, got] of rows) {
      const li = document.createElement('li');
      li.textContent = name; li.className = got ? 'found' : '';
      ul.appendChild(li);
    }
  }
  function renderSecret(all) {
    const open = LEVEL.groups.map((g, i) => { const m = all.filter(o => o.gi === i); return m.length > 0 && m.every(o => found[o.id]); });
    $('secret').innerHTML = '';
    open.forEach((yes, i) => {
      const span = document.createElement('span');
      span.textContent = yes ? (LEVEL.word[i] || '').toUpperCase() : '';
      if (yes && shown && !shown[i]) span.className = 'new';
      $('secret').appendChild(span);
    });
    shown = open;
  }

  function clamp() {
    const w = stage.clientWidth, h = stage.clientHeight;
    view.s = Math.min(Math.max(view.s, min), cover * 5);
    const sw = W * view.s, sh = H * view.s;
    view.x = sw <= w ? (w - sw) / 2 : Math.min(0, Math.max(w - sw, view.x));
    view.y = sh <= h ? (h - sh) / 2 : Math.min(0, Math.max(h - sh, view.y));
  }
  function draw() {
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, stage.clientWidth, stage.clientHeight);
    ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.x, dpr * view.y);
    if (picture.naturalWidth) ctx.drawImage(picture, 0, 0, W, H);
    // sprites that are list items (setup also shows ones without a name yet)
    for (const t of LEVEL.groups.flatMap(g => g.items)) if (t.src && t.x != null && art[t.src] && (setup || t.name)) {
      paint(art[t.src], px(t), py(t), ...itemSize(t));
      redrawFront(t.front);
    }
    for (const s of sprites) if (s.art) {
      const [w, h] = size(s), x = px(s.data), y = py(s.data);
      paint(s, x, y, w, h);
      redrawFront(s.data.front);
      if (!setup && found[s.data.id]) ring(x, y, Math.max(w, h) / 2 + 3, '#fff36b');
    }
    if (!setup) for (const o of items()) if (found[o.id]) {
      const [a, b, r] = spots(o.t)[found[o.id] - 1] || spots(o.t)[0];
      if (o.t.src) { ring(a / 100 * W, b / 100 * H, Math.max(...itemSize(o.t)) / 2 + 3, '#fff36b'); continue; }
      // a sprite already has its own circle
      if (!sprites.some(s => s.art && found[s.data.id] && Math.abs(a / 100 * W - px(s.data)) <= size(s)[0] / 2 && Math.abs(b / 100 * H - py(s.data)) <= size(s)[1] / 2)) ring(a / 100 * W, b / 100 * H, pw(r) + 3, '#fff36b');
    }
    for (const m of marks) ring(m.x, m.y, m.r, m.c);
    api.overlay();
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

  // sounds are generated in the browser, so there are no audio files
  let audio;
  function tone(at, from, to, length, type, volume = .25) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(volume, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + length);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length);
  }
  const sounds = {
    nala() { tone(0, 320, 120, .16, 'sawtooth'); tone(.24, 340, 120, .18, 'sawtooth'); },
    eevee() { tone(0, 650, 1150, .09, 'square', .12); tone(.14, 700, 1250, .1, 'square', .12); },
    falafel() { tone(0, 520, 900, .25, 'triangle'); tone(.24, 900, 430, .45, 'triangle'); },
    family() { [523, 659, 784, 1047].forEach((f, i) => tone(i * .12, f, f, .7, 'sine')); }
  };

  function tap(sx, sy) {
    const x = (sx - view.x) / view.s, y = (sy - view.y) / view.s, slack = 12 / view.s;
    for (const s of sprites) {
      if (!s.art || found[s.data.id]) continue;
      const [w, h] = size(s);
      if (Math.abs(x - px(s.data)) <= Math.max(w * .45, slack) && Math.abs(y - py(s.data)) <= Math.max(h * .48, slack)) {
        found[s.data.id] = true;
        // a list item circled on top of this sprite counts too
        for (const o of items()) if (!o.t.src && Math.abs(px(o.t) - px(s.data)) <= w / 2 && Math.abs(py(o.t) - py(s.data)) <= h / 2) found[o.id] = true;
        save(); renderList(); draw();
        if (items().length && items().every(o => found[o.id])) setTimeout(() => $('done').hidden = false, 600);
        sounds[s.data.id]?.();
        if (s.data.id === 'family') { $('notetext').textContent = LEVEL.note; $('note').hidden = false; }
        return;
      }
    }
    let best = null, near = Infinity, spot = 0;
    for (const o of items()) {
      if (found[o.id]) continue;
      if (o.t.src) {
        const [w, h] = itemSize(o.t), d = Math.hypot(px(o.t) - x, py(o.t) - y);
        if (Math.abs(px(o.t) - x) <= Math.max(w * .45, slack) && Math.abs(py(o.t) - y) <= Math.max(h * .48, slack) && d < near) { best = o; near = d; spot = 1; }
        continue;
      }
      spots(o.t).forEach(([a, c, r], i) => {
        const d = Math.hypot(a / 100 * W - x, c / 100 * H - y);
        if (d <= Math.max(pw(r), 13 / view.s) && d < near) { best = o; near = d; spot = i + 1; }
      });
    }
    if (!best) { flash({ x, y, r: 14 / view.s, c: '#ff6b5e' }, 350); return; }
    found[best.id] = spot; tab = best.gi; save(); renderList(); draw();
    if (items().length && items().every(o => found[o.id])) setTimeout(() => $('done').hidden = false, 600);
  }

  function zoomAt(x, y, factor) {
    const before = view.s;
    view.s *= factor; clamp();
    const k = view.s / before;
    view.x = x - (x - view.x) * k; view.y = y - (y - view.y) * k;
    clamp(); draw();
  }
  const fingers = new Map();
  let moved = 0, held = null;
  const at = e => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const world = p => ({ x: (p.x - view.x) / view.s / W * 100, y: (p.y - view.y) / view.s / H * 100 });
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    if (e.type === 'pointerdown' && window.AudioContext) { audio ||= new AudioContext(); audio.resume(); }
    if (!fingers.size) { moved = 0; held = api.grab(world(at(e))); } else { moved = 99; held = null; }
    fingers.set(e.pointerId, at(e));
    $('menu').hidden = true;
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
    } else if (held) {
      held((now.x - old.x) / view.s / W * 100, (now.y - old.y) / view.s / H * 100); draw();
    } else {
      view.x += now.x - old.x; view.y += now.y - old.y; clamp(); draw();
    }
  });
  const lift = e => {
    const p = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (held) api.changed();
    if (p && e.type === 'pointerup' && !fingers.size && moved < 10) setup ? api.tap(world(p)) : tap(p.x, p.y);
    if (!fingers.size) held = null;
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const p = at(e); zoomAt(p.x, p.y, Math.exp(-e.deltaY * .0015));
  }, { passive: false });

  $('more').onclick = () => $('menu').hidden = !$('menu').hidden;
  $('close').onclick = () => $('note').hidden = true;
  $('keep').onclick = () => $('done').hidden = true;
  $('hint').onclick = () => {
    $('menu').hidden = true;
    const left = items().filter(o => !found[o.id]);
    const o = left.find(o => o.gi === tab) || left[0];
    if (!o) return;
    tab = o.gi; renderList();
    view.s = Math.max(view.s, cover * 2.5);
    view.x = stage.clientWidth / 2 - px(o.t) * view.s; view.y = stage.clientHeight / 2 - py(o.t) * view.s;
    clamp();
    flash({ x: px(o.t) + 18, y: py(o.t) - 14, r: 70, c: '#ffffff' }, 1800);
  };
  $('over').onclick = () => {
    found = {}; shown = null; tab = 0; $('menu').hidden = true;
    save(); renderList(); fit(); draw();
  };

  function fit() {
    view.s = cover; view.x = (stage.clientWidth - W * cover) / 2; view.y = 0; clamp();
  }
  function resize() {
    const dpr = window.devicePixelRatio || 1, w = stage.clientWidth, h = stage.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    min = Math.min(w / W, h / H); cover = Math.max(w / W, h / H);
    clamp(); draw();
  }

  // setup.js replaces these when ?setup=true
  const api = {
    grab: () => null, tap() {}, changed() {}, overlay() {},
    W, sprites, size, draw, renderList, ring, ctx, art, itemSize,
    load: src => prepare(src).then(draw),
    setTab(i) { tab = i; renderList(); },
    // where on the picture a screen point is, or null if it's off the picture
    point(cx, cy) {
      const b = canvas.getBoundingClientRect(), p = world({ x: cx - b.left, y: cy - b.top });
      const inside = cx >= b.left && cx <= b.right && cy >= b.top && cy <= b.bottom;
      return inside && p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100 ? p : null;
    },
    focus(x, y) {
      view.s = cover * 3; clamp();
      view.x = stage.clientWidth / 2 - x / 100 * W * view.s; view.y = stage.clientHeight / 2 - y / 100 * H * view.s;
      clamp(); draw();
    },
    get H() { return H; }, get tab() { return tab; }
  };

  function start() {
    const added = LEVEL.groups.flatMap(g => g.items).filter(t => t.src).map(t => t.src);
    Promise.all([...sprites.map(s => s.src), ...added].map(prepare)).then(() => {
      for (const s of sprites) Object.assign(s, art[s.src]);
      let ready = false;
      const go = () => {
        if (picture.naturalWidth) H = W * picture.naturalHeight / picture.naturalWidth;
        ready = true;
        renderList(); resize(); fit(); draw();
      };
      new ResizeObserver(() => { if (ready) resize(); }).observe(stage);
      picture.onload = picture.onerror = go;
      picture.src = LEVEL.image;
    });
  }

  if (setup) {
    window.hunt = api;
    const script = document.createElement('script');
    script.src = 'setup.js?' + Date.now();
    script.onload = start;
    document.body.appendChild(script);
  } else start();
})();
