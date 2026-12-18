// 광산의 배신자 (사보타지 방식, 3~10인)
import { shuffle, clone, pick } from './util.js';

export const W = 11, H = 7;
export const START = { x: 1, y: 3 };
export const GOALS = [{ x: 9, y: 1 }, { x: 9, y: 3 }, { x: 9, y: 5 }];
const N = 1, E = 2, S = 4, Wd = 8;
export const DIRS = [[N, 0, -1, S], [E, 1, 0, Wd], [S, 0, 1, N], [Wd, -1, 0, E]];
export const TOOLS = { pick: '곡괭이', lamp: '랜턴', cart: '수레' };

export const rot = m => ((m & N) ? S : 0) | ((m & S) ? N : 0) | ((m & E) ? Wd : 0) | ((m & Wd) ? E : 0);

function buildDeck() {
  const paths = [[15, 0, 5], [7, 0, 3], [11, 0, 2], [13, 0, 3], [14, 0, 2], [5, 0, 3], [10, 0, 5], [3, 0, 3], [6, 0, 3], [9, 0, 1], [12, 0, 1],
    [15, 1, 1], [7, 1, 1], [11, 1, 1], [5, 1, 1], [10, 1, 1], [3, 1, 1], [6, 1, 1], [1, 1, 1], [2, 1, 1]];
  const cards = [];
  let k = 0;
  paths.forEach(([m, dead, c]) => { for (let i = 0; i < c; i++) cards.push({ id: 'p' + k++, kind: 'path', m, dead: !!dead }); });
  ['pick', 'lamp', 'cart'].forEach(t => { for (let i = 0; i < 3; i++) cards.push({ id: 'b' + k++, kind: 'break', tool: t }); });
  ['pick', 'lamp', 'cart'].forEach(t => { for (let i = 0; i < 2; i++) cards.push({ id: 'f' + k++, kind: 'fix', tools: [t] }); });
  [['pick', 'lamp'], ['pick', 'cart'], ['lamp', 'cart']].forEach(t => cards.push({ id: 'f' + k++, kind: 'fix', tools: t }));
  for (let i = 0; i < 6; i++) cards.push({ id: 'm' + k++, kind: 'map' });
  for (let i = 0; i < 3; i++) cards.push({ id: 'x' + k++, kind: 'rock' });
  return Object.fromEntries(cards.map(c => [c.id, c]));
}
export const CARDS = buildDeck();

const key = (x, y) => `${x},${y}`;
const inB = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
const isGoal = (x, y) => GOALS.findIndex(g => g.x === x && g.y === y);

// 시작점에서 이어진(통과 가능한) 칸들
export function reach(grid) {
  const seen = new Set([key(START.x, START.y)]);
  const q = [[START.x, START.y]];
  while (q.length) {
    const [x, y] = q.shift();
    const t = grid[key(x, y)];
    if (!t || t.dead) continue;
    for (const [bit, dx, dy, back] of DIRS) {
      if (!(t.m & bit)) continue;
      const nx = x + dx, ny = y + dy, n = grid[key(nx, ny)];
      if (!n || n.hidden || !(n.m & back) || seen.has(key(nx, ny))) continue;
      seen.add(key(nx, ny)); q.push([nx, ny]);
    }
  }
  return seen;
}

export function canPlace(grid, x, y, m) {
  if (!inB(x, y) || grid[key(x, y)]) return false;
  let touch = false, link = false;
  const R = reach(grid);
  for (const [bit, dx, dy, back] of DIRS) {
    const n = grid[key(x + dx, y + dy)];
    if (!n) continue;
    if (n.hidden) { if (m & bit) touch = true; continue; }
    touch = true;
    if (!!(m & bit) !== !!(n.m & back)) return false;
    if ((m & bit) && R.has(key(x + dx, y + dy)) && !n.dead) link = true;
  }
  return touch && link;
}

function revealGoals(s) {
  const R = reach(s.grid);
  for (let i = 0; i < 3; i++) {
    const g = GOALS[i], cell = s.grid[key(g.x, g.y)];
    if (!cell.hidden) continue;
    for (const [bit, dx, dy, back] of DIRS) {
      const nk = key(g.x + dx, g.y + dy), n = s.grid[nk];
      if (n && !n.hidden && !n.dead && R.has(nk) && (n.m & back)) {
        cell.hidden = false; cell.m = 15;
        s.revealed[i] = true;
        if (i === s.gold) { s.over = true; s.winSide = 'dig'; s.winners = s.roles.map((r, p) => (r === 'dig' ? p : -1)).filter(p => p >= 0); }
        break;
      }
    }
  }
}

function draw(s, seat) { if (s.deck.length) { s.hands[seat].push(s.deck[0]); s.deck = s.deck.slice(1); } }

function endTurn(s) {
  if (s.over) return;
  if (!s.deck.length && s.hands.every(h => !h.length)) {
    s.over = true; s.winSide = 'sab'; s.winners = s.roles.map((r, p) => (r === 'sab' ? p : -1)).filter(p => p >= 0); return;
  }
  let p = s.turn;
  for (let i = 0; i < s.n; i++) { p = (p + 1) % s.n; if (s.hands[p].length) break; }
  s.turn = p;
}

const SAB = { 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
const HAND = n => (n <= 5 ? 6 : n <= 7 ? 5 : 4);

// 이어진 길에서 열린 쪽으로 뻗을 수 있는 빈 칸 중 목표까지 가장 가까운 거리
export function frontierDist(s, grid, seat) {
  const R = reach(grid);
  const pk = s.peeks[seat] || {};
  const goldKnown = Object.keys(pk).find(i => pk[i] === 'gold');
  const targets = GOALS.map((g, i) => ({ ...g, i }))
    .filter(g => (goldKnown != null ? String(g.i) === goldKnown : pk[g.i] !== 'stone' && !(s.revealed[g.i] && g.i !== s.gold)));
  let best = 99, open = 0;
  for (const k of R) {
    const t = grid[k];
    if (!t || t.dead) continue;
    const [x, y] = k.split(',').map(Number);
    for (const [bit, dx, dy] of DIRS) {
      if (!(t.m & bit)) continue;
      const nx = x + dx, ny = y + dy;
      if (!inB(nx, ny)) continue;
      const n = grid[key(nx, ny)];
      if (n && !n.hidden) continue;
      open++;
      for (const g of targets) best = Math.min(best, Math.abs(g.x - nx) + Math.abs(g.y - ny));
    }
  }
  return best - Math.min(open, 6) * 0.05;
}

const G = {
  id: 'mine',
  name: '광산의 배신자',
  tagline: '금맥까지 길을 이어라. 단, 우리 중에 방해꾼이 있다',
  players: [3, 10],
  rules: [
    '각자 몰래 광부 또는 방해꾼 역할을 받는다. 광부는 출발점에서 금맥까지 길을 잇고, 방해꾼은 그걸 막는다.',
    '오른쪽 끝 세 칸 중 하나만 진짜 금이다. 지도 카드를 쓰면 한 칸을 몰래 확인할 수 있다.',
    '내 차례에 카드 1장을 쓰고 1장을 뽑는다: 길 카드 놓기(이웃과 모양이 맞고 출발점과 이어져야 함, 180도 회전 가능) / 도구 망가뜨리기 / 도구 고치기 / 지도 / 낙석(길 1장 제거) / 카드 1장 버리기.',
    '도구가 하나라도 망가진 사람은 길을 놓을 수 없다. 막다른 길 카드는 이어져 보여도 통하지 않는다.',
    '금맥까지 길이 이어지면 광부 승리. 카드가 모두 떨어질 때까지 못 이으면 방해꾼 승리.',
  ],
  setup(n) {
    const nsab = SAB[n] || 1;
    const roles = shuffle([...Array(nsab).fill('sab'), ...Array(n - nsab).fill('dig')]);
    const deck = shuffle(Object.keys(CARDS));
    const hs = HAND(n);
    const hands = Array.from({ length: n }, (_, p) => deck.slice(p * hs, p * hs + hs));
    const grid = { [key(START.x, START.y)]: { m: 15, start: true } };
    GOALS.forEach(g => (grid[key(g.x, g.y)] = { m: 15, hidden: true, goal: true }));
    return {
      n, roles, hands, deck: deck.slice(n * hs), grid, gold: Math.floor(Math.random() * 3), revealed: [false, false, false],
      broken: Array.from({ length: n }, () => []), peeks: Array.from({ length: n }, () => ({})), turn: 0, last: null,
      over: false, winners: null, winSide: null,
    };
  },
  waiting: s => (s.over ? [] : [s.turn]),
  act(s0, seat, a) {
    if (s0.over || seat !== s0.turn) throw new Error('차례가 아님');
    const s = clone(s0);
    const hand = s.hands[seat];
    if (!hand.includes(a.card)) throw new Error('내 손에 없는 카드');
    const c = CARDS[a.card];
    if (a.type === 'discard') {
      s.last = { by: seat, text: '카드 1장 버림' };
    } else if (c.kind === 'path') {
      if (s.broken[seat].length) throw new Error('도구가 망가져서 길을 놓을 수 없음');
      const m = a.rot ? rot(c.m) : c.m;
      if (!canPlace(s.grid, a.x, a.y, m)) throw new Error('여기에는 놓을 수 없음');
      s.grid[key(a.x, a.y)] = { m, dead: c.dead, id: c.id };
      s.last = { by: seat, text: c.dead ? '막다른 길 설치' : '길 연결' };
      revealGoals(s);
    } else if (c.kind === 'break') {
      if (a.target == null || a.target === seat || s.broken[a.target].includes(c.tool)) throw new Error('망가뜨릴 수 없음');
      s.broken[a.target].push(c.tool);
      s.last = { by: seat, text: `${TOOLS[c.tool]} 망가뜨림 → `, target: a.target };
    } else if (c.kind === 'fix') {
      const t = a.target ?? seat;
      const tool = c.tools.find(x => s.broken[t].includes(x) && (!a.tool || a.tool === x));
      if (!tool) throw new Error('고칠 도구가 없음');
      s.broken[t] = s.broken[t].filter(x => x !== tool);
      s.last = { by: seat, text: `${TOOLS[tool]} 수리 → `, target: t };
    } else if (c.kind === 'map') {
      if (![0, 1, 2].includes(a.goal)) throw new Error('목적지를 골라야 함');
      s.peeks[seat][a.goal] = a.goal === s.gold ? 'gold' : 'stone';
      s.last = { by: seat, text: `${a.goal + 1}번 목적지를 지도로 확인` };
    } else if (c.kind === 'rock') {
      const t = s.grid[key(a.x, a.y)];
      if (!t || t.start || t.goal) throw new Error('놓인 길 카드를 골라야 함');
      delete s.grid[key(a.x, a.y)];
      s.last = { by: seat, text: '낙석으로 길 1장 제거' };
    } else throw new Error('알 수 없는 행동');
    s.hands[seat] = hand.filter(x => x !== a.card);
    draw(s, seat);
    endTurn(s);
    return s;
  },
  bot(s, seat) {
    const hand = s.hands[seat];
    const sab = s.roles[seat] === 'sab';
    const others = [...Array(s.n).keys()].filter(p => p !== seat);
    const cards = hand.map(id => CARDS[id]);
    const base = frontierDist(s, s.grid, seat);
    const placements = (c) => {
      const out = [];
      for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) for (const r of [false, true]) {
        const m = r ? rot(c.m) : c.m;
        if (canPlace(s.grid, x, y, m)) {
          const g = { ...s.grid, [key(x, y)]: { m, dead: c.dead } };
          out.push({ x, y, rot: r, d: frontierDist(s, g, seat), ahead: x });
        }
      }
      return out;
    };
    if (!sab) {
      if (s.broken[seat].length) {
        const fix = cards.find(c => c.kind === 'fix' && c.tools.some(t => s.broken[seat].includes(t)));
        if (fix) return { type: 'play', card: fix.id, target: seat };
      } else {
        let best = null;
        for (const c of cards.filter(c => c.kind === 'path' && !c.dead)) for (const p of placements(c)) {
          if (p.d <= base + 0.01 && (!best || p.d < best.d)) best = { ...p, card: c.id };
        }
        if (best) return { type: 'play', card: best.card, x: best.x, y: best.y, rot: best.rot };
      }
      const map = cards.find(c => c.kind === 'map');
      const unknown = [0, 1, 2].filter(i => !s.peeks[seat][i] && !s.revealed[i]);
      if (map && unknown.length > 1 && !Object.values(s.peeks[seat]).includes('gold')) return { type: 'play', card: map.id, goal: unknown[0] };
      const fixO = cards.find(c => c.kind === 'fix' && others.some(p => c.tools.some(t => s.broken[p].includes(t))));
      if (fixO) { const t = others.find(p => fixO.tools.some(x => s.broken[p].includes(x))); return { type: 'play', card: fixO.id, target: t }; }
      const junk = cards.find(c => c.kind === 'path' && c.dead) || cards.find(c => c.kind === 'break') || cards.find(c => c.kind === 'rock') || cards[0];
      return { type: 'discard', card: junk.id };
    }
    // 방해꾼
    const dead = cards.filter(c => c.kind === 'path' && c.dead);
    if (!s.broken[seat].length && dead.length) {
      let best = null;
      for (const c of dead) for (const p of placements(c)) if (!best || p.ahead > best.ahead) best = { ...p, card: c.id };
      if (best && best.ahead >= 4 && Math.random() < 0.7) return { type: 'play', card: best.card, x: best.x, y: best.y, rot: best.rot };
    }
    const brk = cards.find(c => c.kind === 'break');
    if (brk && Math.random() < 0.5) {
      const t = others.filter(p => !s.broken[p].includes(brk.tool));
      if (t.length) return { type: 'play', card: brk.id, target: pick(t) };
    }
    const rock = cards.find(c => c.kind === 'rock');
    if (rock) {
      const tiles = Object.entries(s.grid).filter(([, t]) => !t.start && !t.goal).map(([k]) => k.split(',').map(Number)).sort((a, b) => b[0] - a[0]);
      if (tiles.length && tiles[0][0] >= 4) return { type: 'play', card: rock.id, x: tiles[0][0], y: tiles[0][1] };
    }
    if (!s.broken[seat].length) {
      // 위장을 위해 가끔 엉뚱한 방향으로 길 놓기
      const path = cards.find(c => c.kind === 'path');
      if (path) { const ps = placements(path).filter(p => p.d >= base); if (ps.length) { const p = pick(ps); return { type: 'play', card: path.id, x: p.x, y: p.y, rot: p.rot }; } }
    }
    const junk = cards.find(c => c.kind === 'fix') || cards.find(c => c.kind === 'map') || cards[0];
    return { type: 'discard', card: junk.id };
  },
  score: (s, p) => (s.over ? (s.roles[p] === 'sab' ? '방해꾼' : '광부') : s.broken[p].length ? `고장: ${s.broken[p].map(t => TOOLS[t]).join('·')}` : `카드 ${s.hands[p].length}`),
  summary: s => (s.winSide === 'dig' ? '광부들이 금맥을 찾았다' : '방해꾼이 끝까지 막아냈다'),
};
export default G;
