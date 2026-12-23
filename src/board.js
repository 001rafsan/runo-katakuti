// The Katakuti board on the table: a chalk grid (nine small grids in the big game), 3D marks for each player
// (cross, ring, triangle, square), a glow on the small boards you may play in, and a bar across the winning line.
// In the moving game the mark that will fade next is see-through. Tap a square to play.
import { THREE, PI, V, INK, ink, lights, slab, clock, pulse, boardRoot, ground, inkText } from './kit3d.js';
import { L } from './scene.js';

export const COL = ['#e5233a', '#1f78e0', '#1a9c48', '#f2b705'];
const BW = 5.2;
function mark(p, size) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: COL[p], transparent: true }), add = geo => { const a = new THREE.Mesh(geo, m), o = new THREE.Mesh(geo, ink); o.scale.setScalar(1.12); a.add(o); g.add(a); return a; };
  const r = size * .36, t = size * .09;
  if (p === 0) for (const a of [PI / 4, -PI / 4]) { const b = add(new THREE.BoxGeometry(size * .82, t * 1.6, t * 1.8)); b.rotation.y = a; }
  else { const seg = [64, 64, 3, 4][p], ring = add(new THREE.TorusGeometry(r, t, 10, seg).rotateX(PI / 2)); if (p === 3) ring.rotation.y = PI / 4; if (p === 2) ring.rotation.y = PI / 2; }
  g.userData.m = m; return g;
}
export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .3), C = clock();
  let CS = .44, GAP = .16, S = 9, ult = true, built = '';
  const holder = new THREE.Group(); root.add(holder);
  const pos = i => { if (ult) { const b = Math.floor(i / 9), c = i % 9, X = (b % 3) * 3 + c % 3, Y = Math.floor(b / 3) * 3 + Math.floor(c / 3), off = 4 * CS + GAP; return V(X * CS + (b % 3) * GAP - off, .14, Y * CS + Math.floor(b / 3) * GAP - off); } return V((i % S - (S - 1) / 2) * CS, .14, (Math.floor(i / S) - (S - 1) / 2) * CS); };
  const boardCenter = b => { const off = 4 * CS + GAP; return V(((b % 3) * 3 + 1) * CS + (b % 3) * GAP - off, .14, (Math.floor(b / 3) * 3 + 1) * CS + Math.floor(b / 3) * GAP - off); };
  const glows = [...Array(9)].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fff36a', transparent: true, opacity: .22, depthWrite: false })); m.visible = false; root.add(m); return m; });
  const covers = [...Array(9)].map(() => { const g = new THREE.Group(); g.visible = false; root.add(g); return g; });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1, .05, .07), new THREE.MeshBasicMaterial({ color: '#fff36a' })); bar.visible = false; root.add(bar);
  let marks = new Map(), state = null, me = 0, on = false;
  function build(G) {
    ult = G.ult; S = G.S; if (ult) { CS = .44; GAP = .16; } else { CS = Math.min(1.05, 3.9 / S); GAP = 0; }
    holder.clear(); const g = new THREE.Group(); holder.add(g);
    slab(g, BW, BW, (c, w, h) => {
      const k = w / BW, P = v => [(v.x + BW / 2) * k, (v.z + BW / 2) * k]; c.fillStyle = '#20402c'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 200; i++) { c.fillStyle = 'rgba(255,255,255,.025)'; c.beginPath(); c.arc((i * 97) % w, (i * 61) % h, 30 + i % 40, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(245,245,235,.9)'; c.lineCap = 'round';
      const lineAt = (a, b, wd) => { c.lineWidth = wd; c.beginPath(); c.moveTo(...P(a)); c.lineTo(...P(b)); c.stroke(); };
      if (ult) { for (let b = 0; b < 9; b++) { const o = boardCenter(b); for (const d of [-.5, .5]) { lineAt(V(o.x + d * CS, 0, o.z - 1.45 * CS), V(o.x + d * CS, 0, o.z + 1.45 * CS), 7); lineAt(V(o.x - 1.45 * CS, 0, o.z + d * CS), V(o.x + 1.45 * CS, 0, o.z + d * CS), 7); } }
        c.strokeStyle = '#ffe14a'; const e = 4.5 * CS + GAP; for (const d of [-1, 1]) { const x = d * (1.5 * CS + GAP / 2); lineAt(V(x, 0, -e), V(x, 0, e), 12); lineAt(V(-e, 0, x), V(e, 0, x), 12); } }
      else { const e = S * CS / 2; for (let k2 = 1; k2 < S; k2++) { const x = -e + k2 * CS; lineAt(V(x, 0, -e), V(x, 0, e), 10); lineAt(V(-e, 0, x), V(e, 0, x), 10); } }
      inkText(c, 'KATAKUTI', w / 2, h * .04, 36, '#ffe14a'); c.lineWidth = 10; c.strokeStyle = INK; c.strokeRect(5, 5, w - 10, h - 10);
    }, { edge: '#5a3a1a' });
    glows.forEach((m, b) => { m.scale.set(3 * CS + .06, 1, 3 * CS + .06); m.position.copy(boardCenter(b)).setY(.145); });
    marks.forEach(o => root.remove(o)); marks = new Map(); built = G.rules + G.S;
  }
  function cover(b, who) { const g = covers[b]; g.clear(); g.visible = who !== -1; if (who === -1) return; const plate = new THREE.Mesh(new THREE.PlaneGeometry(3 * CS, 3 * CS).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: who >= 0 ? COL[who] : '#777', transparent: true, opacity: .45, depthWrite: false })); plate.position.y = .03; g.add(plate); if (who >= 0) { const m = mark(who, 3 * CS); m.position.y = .12; g.add(m); } g.position.copy(boardCenter(b)); }
  function place(G) {
    if (built !== G.rules + G.S) build(G);
    const seen = new Set();
    G.cells.forEach((v, i) => { if (v < 0) return; const key = i + ':' + v; seen.add(key); if (!marks.has(key)) { const o = mark(v, CS); o.position.copy(pos(i)).setY(.17); root.add(o); marks.set(key, o); } });
    for (const [k, o] of marks) if (!seen.has(k)) { root.remove(o); marks.delete(k); }
    const fading = !G.ult && !G.over && G.hist?.[G.turn]?.length >= 3 ? G.hist[G.turn][0] : -1;
    for (const [k, o] of marks) { const i = +k.split(':')[0]; o.userData.m.opacity = i === fading ? .4 : 1; o.scale.setScalar(1); }
    if (G.ult) G.small.forEach((v, b) => cover(b, v)); else covers.forEach(c => { c.visible = false; });
    if (G.line) { const a = G.ult ? boardCenter(G.line[0]) : pos(G.line[0]), b = G.ult ? boardCenter(G.line[2]) : pos(G.line[G.line.length - 1]); bar.visible = true; bar.position.copy(a).add(b).multiplyScalar(.5).setY(.36); bar.scale.x = a.distanceTo(b) + CS; bar.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); bar.material.color.set(COL[G.winner]); } else bar.visible = false;
  }
  function glow() { const G = state; glows.forEach(m => { m.visible = false; }); if (!G || !G.ult || G.over) return; const mine = on && G.turn === me; for (let b = 0; b < 9; b++) if (G.small[b] === -1 && (G.active < 0 || G.active === b)) { glows[b].visible = true; glows[b].material.color.set(mine ? '#fff36a' : '#ffffff'); glows[b].material.opacity = mine ? .25 : .1; } }
  function cellAt(x, y) { const p = ground(camera, root, x, y, .14); if (!p || !state) return -1; let best = -1, d = CS * .55; for (let i = 0; i < state.cells.length; i++) { const q = pos(i), e = Math.max(Math.abs(q.x - p.x), Math.abs(q.z - p.z)); if (e < d) { d = e; best = i; } } return best; }
  return {
    root,
    async sync(G, viewer, { instant = false, res } = {}) {
      me = viewer;
      if (!instant && res && state && res.t === 'put') {
        state = G; place(G); const o = marks.get(res.i + ':' + G.cells[res.i]);
        if (o) await C.tween(.25, e => { o.scale.setScalar(.2 + e * .8 + Math.sin(e * PI) * .25); o.position.y = .17 + Math.sin(e * PI) * .25; });
        if (res.small != null) { const g = covers[res.small]; await C.tween(.35, e => { g.scale.setScalar(.6 + e * .4); }); g.scale.setScalar(1); }
      }
      state = G; place(G); glow();
    },
    hilite(G, viewer, v) { me = viewer; state = G; on = v; glow(); },
    pointer(type, { x, y, G, can, choose }) {
      if (!can || !on || !G || G.over || G.turn !== me) return type === 'move' ? '' : false;
      const i = cellAt(x, y), ok = i >= 0 && G.moves().some(m => m.i === i);
      if (type === 'move') return ok ? 'pointer' : '';
      if (type !== 'down' || !ok) return false; choose({ t: 'put', i }); return true;
    },
    screen(i) { const w = root.localToWorld(pos(i)).project(camera); return [(w.x + 1) / 2 * innerWidth, (1 - w.y) / 2 * innerHeight]; },
    update(dt, T) { root.scale.setScalar(L.tall ? .9 : 1); root.position.z = L.tall ? -.35 : .3; C.update(dt); const k = .2 + Math.sin(T * 4) * .08; glows.forEach(m => { if (m.visible && m.material.color.getHex() === 0xfff36a) m.material.opacity = k; }); },
    clear() { on = false; glow(); },
  };
}
