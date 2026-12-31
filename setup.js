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
  for (const g of LEVEL.groups) while (g.items.length < 5) g.items.push({ name: '', x: null, y: null, r: 1.2 });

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
    const key = () => pick.sprite != null ? 'w' : 'r';
    range.value = current()[key()];
    range.oninput = () => { current()[key()] = +range.value; remember(); api.draw(); };
    size.appendChild(range);
    panel.appendChild(size);
    const group = LEVEL.groups[api.tab];
    field('Category', group.name, v => group.name = v);
    group.items.forEach((t, i) => field(t.x == null ? `${i + 1}` : `${i + 1} ✓`, t.name, v => t.name = v, pick.item === i, () => {
      pick = { item: i }; range.value = t.r;
    }));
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
    const items = LEVEL.groups[api.tab].items;
    const i = items.findIndex(t => t.x != null && Math.hypot(x - t.x / 100 * api.W, y - t.y / 100 * api.H) <= t.r / 100 * api.W);
    if (i < 0) return null;
    pick = { item: i }; build(); api.draw();
    return mover(items[i]);
  };
  api.tap = p => {
    if (pick.sprite != null) return;
    const items = LEVEL.groups[api.tab].items, t = items[pick.item];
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
      if (t.x != null) api.ring(t.x / 100 * api.W, t.y / 100 * api.H, t.r / 100 * api.W, pick.item === i ? '#fff36b' : '#ffffff');
    });
    if (pick.sprite != null) {
      const s = api.sprites[pick.sprite], [w, h] = api.size(s);
      api.ctx.strokeStyle = '#fff36b'; api.ctx.lineWidth = 1;
      api.ctx.strokeRect(s.data.x / 100 * api.W - w / 2, s.data.y / 100 * api.H - h / 2, w, h);
    }
  };
  build();
})();
