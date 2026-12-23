// RUNO Katakuti (কাটাকুটি): noughts and crosses for 2 to 4 players. Pure rules: no screen, no network.
// Classic is the big game: nine small boards in a 3 x 3 frame. Three in a row wins a small board; the square you play
// in sends the next player to that small board (a finished board means they may play anywhere). Three small boards in
// a row wins the game; if the frame fills up first, the most small boards wins.
// Quick is the moving game: 3 in a row on 3 x 3 (2 players), 4 x 4 (3 players) or 5 x 5 (4 players), but everyone keeps
// only three marks: a fourth one wipes out your oldest (in the 2-player game the very first mark may not take the centre).
// A long game with no line is a draw.
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// every line of `need` squares on an S x S board
export function linesOf(S, need = 3) { const out = []; for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const l = []; for (let k = 0; k < need; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || cc < 0 || rr >= S || cc >= S) break; l.push(rr * S + cc); } if (l.length === need) out.push(l); } return out; }
const L3 = linesOf(3);
export const SYM = ['X', 'O', '△', '□'];
export const RULES = { classic: { ult: true }, quick: { ult: false } };
const won = (cells, lines, p) => lines.some(l => l.every(i => cells[i] === p));

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = Math.max(2, Math.min(4, n | 0)); const R = RULES[rules] || RULES.classic;
    Object.assign(this, { n, rnd, rules, ult: R.ult, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0, phase: 'play', last: null, line: null });
    if (this.ult) { this.cells = Array(81).fill(-1); this.small = Array(9).fill(-1); this.active = -1; this.S = 9; }
    else { this.S = n + 1; this.cells = Array(this.S * this.S).fill(-1); this.hist = [...Array(n)].map(() => []); this.plies = 0; this.cap = 30 + n * 10; }
    this.turn = Math.floor(rnd() * n); this.first = this.turn;
  }
  get lines() { return this.ult ? L3 : linesOf(this.S, 3); }
  open(b) { return this.small[b] === -1; }
  moves() {
    if (this.over) return []; const out = [];
    if (!this.ult) { const ctr = this.n === 2 && this.plies === 0 ? 4 : -1; this.cells.forEach((v, i) => { if (v < 0 && i !== ctr) out.push({ t: 'put', i }); }); return out; }
    for (let b = 0; b < 9; b++) if (this.open(b) && (this.active < 0 || this.active === b)) for (let c = 0; c < 9; c++) if (this.cells[b * 9 + c] < 0) out.push({ t: 'put', i: b * 9 + c });
    return out;
  }
  act(p, a) {
    if (this.over || p !== this.turn || !a || a.t !== 'put') return false; const i = a.i | 0;
    if (!this.moves().some(m => m.i === i)) return false;
    const res = { t: 'put', i };
    if (!this.ult) {
      if (this.hist[p].length >= 3) { const old = this.hist[p].shift(); this.cells[old] = -1; res.gone = old; }
      this.cells[i] = p; this.hist[p].push(i); this.plies++;
      const l = linesOf(this.S, 3).find(l => l.every(j => this.cells[j] === p));
      if (l) { this.line = l; res.line = l; this.last = { p, ...res }; this.finish([p]); res.end = true; return res; }
      if (this.plies >= this.cap || this.cells.every(v => v >= 0)) { this.last = { p, ...res }; this.finish([...Array(this.n).keys()]); res.draw = true; res.end = true; return res; }
    } else {
      this.cells[i] = p;
      const b = Math.floor(i / 9), c = i % 9, sub = this.cells.slice(b * 9, b * 9 + 9);
      const l = L3.find(l => l.every(j => sub[j] === p));
      if (l) { this.small[b] = p; res.small = b; res.subLine = l.map(j => b * 9 + j); }
      else if (sub.every(v => v >= 0)) { this.small[b] = -2; res.full = b; }
      const big = L3.find(l => l.every(j => this.small[j] === p));
      if (big) { this.line = big; res.line = big; this.last = { p, ...res }; this.finish([p]); res.end = true; return res; }
      this.active = this.open(c) ? c : -1; res.active = this.active;
      if (this.small.every(v => v !== -1)) { const cnt = q => this.small.filter(v => v === q).length, top = Math.max(...[...Array(this.n).keys()].map(cnt)); this.last = { p, ...res }; this.finish([...Array(this.n).keys()].filter(q => cnt(q) === top)); res.count = true; res.end = true; return res; }
    }
    this.last = { p, ...res }; this.turn = (this.turn + 1) % this.n; if (this.turn === this.first) this.round++; return res;
  }
  finish(w) { this.phase = 'over'; this.over = true; this.winners = w; this.winner = w[0]; this.turn = this.winner; this.gained = w.length === this.n ? 15 : 40; this.prize = this.gained; }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) { return g.over || p !== g.turn ? [] : g.moves(); }
// squares of a set of cells (a board) where player q would complete a line right now
function threats(cells, lines, q) { const out = new Set(); for (const l of lines) { const mine = l.filter(i => cells[i] === q).length, empty = l.filter(i => cells[i] < 0); if (mine === l.length - 1 && empty.length === 1) out.add(empty[0]); } return out; }
// bots: win now, block the next player, keep the opponent out of good boards (and in the moving game, mind the fading marks)
export function think(g, rnd = Math.random) {
  if (g.over) return null; const p = g.turn, ms = g.moves(), nx = (p + 1) % g.n;
  if (!g.ult) {
    const L = g.lines, S = g.S, c0 = (S - 1) / 2;
    // the board as it will be when player q next places a mark (their oldest one fades if they already have three)
    const fade = (cells, q) => { const c = cells.slice(); if (g.hist[q].length >= 3) c[g.hist[q][0]] = -1; return c; };
    const mine = fade(g.cells, p), win = threats(mine, L, p); for (const m of ms) if (win.has(m.i) && mine[m.i] < 0) return m;
    let best = null, s = -Infinity;
    for (const m of ms) { const after = mine.slice(); after[m.i] = p; let v = rnd() * .8 - Math.hypot(Math.floor(m.i / S) - c0, m.i % S - c0) * .3;
      for (let k = 1; k < g.n; k++) { const q = (p + k) % g.n, before = threats(fade(g.cells, q), L, q), now = threats(fade(after, q), L, q); if (before.has(m.i)) v += k === 1 ? 12 : 6; if (k === 1 && now.size) v -= 9; }
      v += threats(after, L, p).size * 3;
      if (v > s) { s = v; best = m; } }
    return best;
  }
  let best = null, s = -Infinity;
  for (const m of ms) {
    const b = Math.floor(m.i / 9), c = m.i % 9, sub = g.cells.slice(b * 9, b * 9 + 9); let v = rnd() * .6;
    if (threats(sub, L3, p).has(c)) { v += 20; const sm = g.small.slice(); sm[b] = p; if (won(sm, L3, p)) v += 200; else if (threats(sm, L3, p).size) v += 4; }
    for (let k = 1; k < g.n; k++) if (threats(sub, L3, (p + k) % g.n).has(c)) { v += k === 1 ? 14 : 8; const sm = g.small.slice(); sm[b] = (p + k) % g.n; if (won(sm, L3, (p + k) % g.n)) v += 40; }
    // where does this send the next player?
    const after = g.cells.slice(); after[m.i] = p; const sendOpen = g.small[c] === -1 && !(c === b && threats(sub, L3, p).has(c));
    if (!sendOpen) v -= 5; else { const tsub = after.slice(c * 9, c * 9 + 9); if (threats(tsub, L3, nx).size) { v -= 10; const sm = g.small.slice(); sm[c] = nx; if (won(sm, L3, nx)) v -= 60; } }
    if (c === 4) v += 1.5; else if (c % 2 === 0) v += .8;
    if (v > s) { s = v; best = m; }
  }
  return best;
}
export function applyMove(g, p, a) { if (!a || a.t !== 'put') return false; return g.act(p, a); }
export function sanitize(m) { if (String(m?.t) !== 'put') return null; return { t: 'put', i: Math.max(0, Math.min(80, m.i | 0)) }; }
export function waitFor(g, a, res) { if (a.t === 'deal') return 1500; return res?.small != null ? 1100 : 650; }
export const GAME = { id: 'katakuti', min: 2, max: 4, modes: [2, 3, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
