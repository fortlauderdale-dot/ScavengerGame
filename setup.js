// Only loaded by level2.html?setup=true
(() => {
  const api = window.hunt, DRAFT = 'wife_hunt_setup_' + document.body.dataset.world;
  const base = JSON.stringify(LEVEL);
  // keep unsaved work across reloads, unless config.js has changed since
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT));
    if (d && d.base === base) {
      d.level.sprites.forEach((s, i) => Object.assign(LEVEL.sprites[i], s));
      LEVEL.groups = d.level.groups; LEVEL.word = d.level.word; LEVEL.note = d.level.note;
    }
  } catch (e) {}
  const blank = () => ({ name: '', x: null, y: null, r: 1.2 });
  for (const g of LEVEL.groups) while (g.items.length < 5) g.items.push(blank());

  let pick = { item: 0 };  // {sprite} or {item}
  const current = () => pick.sprite != null ? LEVEL.sprites[pick.sprite] : LEVEL.groups[api.tab].items[pick.item];
  const remember = () => { try { localStorage.setItem(DRAFT, JSON.stringify({ base, level: LEVEL })); } catch (e) {} };

  document.body.classList.add('setup');
  const panel = document.createElement('div');
  panel.id = 'panel';
  document.querySelector('footer').appendChild(panel);

  function field(label, value, set, on, focus) {
    const row = document.createElement('label'), input = document.createElement('input');
    row.textContent = label;
    input.value = value;
    input.className = on ? 'on' : '';
    input.oninput = () => { set(input.value); remember(); };
    input.onfocus = () => {
      if (!focus) return;
      focus();
      panel.querySelectorAll('input').forEach(i => i.classList.toggle('on', i === input));
      api.draw();
    };
    row.appendChild(input);
    panel.appendChild(row);
    return input;
  }

  function build() {
    panel.innerHTML = '';
    const who = document.createElement('div');
    who.id = 'who';
    LEVEL.sprites.forEach((s, i) => {
      const b = document.createElement('button');
      b.textContent = s.id === 'family' ? 'Us' : s.name;
      b.onclick = () => { pick = { sprite: i }; build(); api.focus(s.x, s.y); };
      who.appendChild(b);
    });
    panel.appendChild(who);
    const size = document.createElement('label');
    size.textContent = 'Size';
    const range = document.createElement('input');
    range.type = 'range'; range.id = 'size'; range.min = .3; range.max = 15; range.step = .1;
    const key = () => pick.sprite != null || current().src ? 'w' : 'r';
    range.value = current()[key()];
    range.oninput = () => { current()[key()] = +range.value; remember(); api.draw(); };
    size.appendChild(range);
    panel.appendChild(size);
    const group = LEVEL.groups[api.tab];
    field('Category', group.name, v => group.name = v);
    group.items.forEach((t, i) => field(t.x == null ? `${i + 1}` : `${i + 1} ✓`, t.name, v => t.name = v, pick.item === i, () => {
      pick = { item: i }; range.value = t.src ? t.w : t.r;
    }));
    if (pick.sprite == null && current().src) {
      const drop = document.createElement('button');
      drop.id = 'remove'; drop.textContent = 'Remove sprite';
      drop.onclick = () => { group.items[pick.item] = blank(); remember(); build(); api.renderList(); api.draw(); };
      panel.appendChild(drop);
    }
    field('Secret word (5 letters)', LEVEL.word, v => LEVEL.word = v.slice(0, 5));
    field('Note for finding us', LEVEL.note, v => LEVEL.note = v);
    const out = document.createElement('button');
    out.id = 'export'; out.textContent = 'Export Level Config JSON';
    out.onclick = () => {
      const level = { ...LEVEL, groups: LEVEL.groups.map(g => ({ ...g, items: g.items.filter(t => t.name || t.x != null) })) };
      const text = `const LEVEL = ${JSON.stringify(level, null, 2)};\n`;
      let box = panel.querySelector('textarea');
      if (!box) { box = document.createElement('textarea'); panel.appendChild(box); }
      box.value = text; box.select();
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => out.textContent = 'Copied', () => {});
    };
    panel.appendChild(out);
  }

  const round = v => Math.round(Math.min(100, Math.max(0, v)) * 100) / 100;
  const mover = t => (dx, dy) => { t.x = round(t.x + dx); t.y = round(t.y + dy); };

  api.grab = p => {
    const x = p.x / 100 * api.W, y = p.y / 100 * api.H;
    for (let i = api.sprites.length - 1; i >= 0; i--) {
      const s = api.sprites[i];
      if (!s.art) continue;
      const [w, h] = api.size(s);
      if (Math.abs(x - s.data.x / 100 * api.W) <= w / 2 && Math.abs(y - s.data.y / 100 * api.H) <= h / 2) {
        pick = { sprite: i }; build(); api.draw();
        return mover(s.data);
      }
    }
    for (let g = LEVEL.groups.length - 1; g >= 0; g--) {
      const i = LEVEL.groups[g].items.findIndex(t => {
        if (!t.src || t.x == null) return false;
        const [w, h] = api.itemSize(t);
        return Math.abs(x - t.x / 100 * api.W) <= w / 2 && Math.abs(y - t.y / 100 * api.H) <= h / 2;
      });
      if (i >= 0) {
        api.setTab(g); lastTab = g; pick = { item: i }; build(); api.draw();
        return mover(LEVEL.groups[g].items[i]);
      }
    }
    const items = LEVEL.groups[api.tab].items;
    const i = items.findIndex(t => t.x != null && Math.hypot(x - t.x / 100 * api.W, y - t.y / 100 * api.H) <= t.r / 100 * api.W);
    if (i < 0) return null;
    pick = { item: i }; build(); api.draw();
    return mover(items[i]);
  };
  api.tap = p => {
    if (pick.sprite != null) return;
    const items = LEVEL.groups[api.tab].items, t = items[pick.item];
    if (t.src) return;
    if (t.x != null && Math.hypot((p.x - t.x) / 100 * api.W, (p.y - t.y) / 100 * api.H) <= t.r / 100 * api.W) return;
    const first = t.x == null;
    t.x = round(p.x); t.y = round(p.y);
    const next = items.findIndex(o => o.x == null);
    if (first && next >= 0) pick = { item: next };
    remember(); build(); api.draw();
  };
  let lastTab = 0;
  api.changed = () => {
    if (api.tab !== lastTab) { pick = { item: 0 }; lastTab = api.tab; }
    remember(); build(); api.draw();
  };

  api.overlay = () => {
    LEVEL.groups[api.tab].items.forEach((t, i) => {
      if (t.x == null) return;
      if (!t.src) return api.ring(t.x / 100 * api.W, t.y / 100 * api.H, t.r / 100 * api.W, pick.item === i ? '#fff36b' : '#ffffff');
      if (pick.sprite == null && pick.item === i) box(t.x, t.y, api.itemSize(t));
    });
    if (pick.sprite != null) {
      const s = api.sprites[pick.sprite];
      box(s.data.x, s.data.y, api.size(s));
    }
  };
  function box(x, y, [w, h]) {
    api.ctx.strokeStyle = '#fff36b'; api.ctx.lineWidth = 1;
    api.ctx.strokeRect(x / 100 * api.W - w / 2, y / 100 * api.H - h / 2, w, h);
  }

  // The sprite box: every picture uploaded to images/sprites, ready to drag onto the scene.
  const tray = document.createElement('div');
  tray.id = 'tray';
  document.body.insertBefore(tray, document.querySelector('footer'));

  function add(file, at) {
    const src = 'images/sprites/' + file, groups = LEVEL.groups;
    const free = t => t.x == null && !t.src;
    let g = api.tab, i = pick.sprite == null && free(groups[g].items[pick.item]) ? pick.item : -1;
    for (let n = 0; n < groups.length && i < 0; n++) {
      g = (api.tab + n) % groups.length;
      i = groups[g].items.findIndex(t => free(t) && !t.name);
    }
    if (i < 0) { g = api.tab; i = groups[g].items.push(blank()) - 1; }
    const like = LEVEL.sprites.find(s => s.id === 'nala') || LEVEL.sprites[0];
    const name = groups[g].items[i].name || file.replace(/\.\w+$/, '').replace(/_/g, ' ');
    groups[g].items[i] = { name, src, x: round(at.x), y: round(at.y), w: like.w };
    api.setTab(g); lastTab = g; pick = { item: i };
    remember(); build(); api.load(src);
  }

  function thumb(file) {
    const b = document.createElement('figure'), img = document.createElement('img'), label = document.createElement('figcaption');
    img.src = 'images/sprites/' + file; img.draggable = false;
    label.textContent = file.replace(/\.\w+$/, '').replace(/_/g, ' ');
    b.append(img, label);
    b.onpointerdown = e => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      const ghost = img.cloneNode();
      ghost.id = 'ghost';
      document.body.appendChild(ghost);
      const move = ev => { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; };
      const end = ev => {
        ghost.remove();
        b.onpointermove = b.onpointerup = b.onpointercancel = null;
        const at = ev.type === 'pointerup' && api.point(ev.clientX, ev.clientY);
        if (at) add(file, at);
      };
      move(e);
      b.onpointermove = move; b.onpointerup = b.onpointercancel = end;
    };
    tray.appendChild(b);
  }

  const family = LEVEL.sprites.map(s => s.src.split('/').pop());
  fetch('https://api.github.com/repos/fortlauderdale-dot/ScavengerGame/contents/images/sprites', { cache: 'no-store' })
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(list => list.map(f => f.name).filter(n => /\.(png|webp)$/i.test(n) && !family.includes(n)).forEach(thumb))
    .catch(() => [...new Set(LEVEL.groups.flatMap(g => g.items).filter(t => t.src).map(t => t.src.split('/').pop()))].forEach(thumb));
  build();
})();
