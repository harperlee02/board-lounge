// 타일 러미 (루미큐브 방식, 2~4인)
// 색 4가지 × 1~13 × 2벌 + 조커 2장 = 106장
export const COLORS = ['r', 'b', 'y', 'k'];
const shuffle = a => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

export function makeTiles() {
  const t = {};
  for (const c of COLORS) for (let n = 1; n <= 13; n++) for (const k of [0, 1]) t[`${c}${n}-${k}`] = { id: `${c}${n}-${k}`, c, n };
  t['j-0'] = { id: 'j-0', j: true };
  t['j-1'] = { id: 'j-1', j: true };
  return t;
}
export const TILES = makeTiles();

export function kind(ids) {
  const ts = ids.map(id => TILES[id]);
  if (ts.length < 3) return null;
  const nj = ts.filter(t => !t.j);
  if (!nj.length) return 'run';
  if (nj.every(t => t.n === nj[0].n) && new Set(nj.map(t => t.c)).size === nj.length && ts.length <= 4) return 'group';
  if (nj.every(t => t.c === nj[0].c) && new Set(nj.map(t => t.n)).size === nj.length) {
    const lo = Math.min(...nj.map(t => t.n)), hi = Math.max(...nj.map(t => t.n));
    if (hi - lo + 1 <= ts.length && ts.length <= 13) return 'run';
  }
  return null;
}

function runStart(ids) {
  const nj = ids.map(id => TILES[id]).filter(t => !t.j);
  const len = ids.length;
  if (!nj.length) return 1;
  const lo = Math.min(...nj.map(t => t.n));
  return Math.max(1, Math.min(lo, 14 - len));
}

export function arrange(ids) {
  const k = kind(ids);
  const ts = ids.map(id => TILES[id]);
  if (k === 'group') return [...ts.filter(t => !t.j).sort((a, b) => COLORS.indexOf(a.c) - COLORS.indexOf(b.c)), ...ts.filter(t => t.j)].map(t => t.id);
  if (k === 'run') {
    const start = runStart(ids);
    const slots = Array(ids.length).fill(null);
    const jokers = ts.filter(t => t.j);
    ts.filter(t => !t.j).forEach(t => (slots[t.n - start] = t.id));
    return slots.map(x => x ?? jokers.shift().id);
  }
  return [...ids].sort((a, b) => tileOrder(a) - tileOrder(b));
}

export function tileOrder(id) { const t = TILES[id]; return t.j ? 999 : COLORS.indexOf(t.c) * 20 + t.n; }

export function setValue(ids) {
  const k = kind(ids);
  const nj = ids.map(id => TILES[id]).filter(t => !t.j);
  if (k === 'group') return nj[0].n * ids.length;
  if (k === 'run') { const s = runStart(ids); let v = 0; for (let i = 0; i < ids.length; i++) v += s + i; return v; }
  return 0;
}

export const rackValue = rack => rack.reduce((a, id) => a + (TILES[id].j ? 30 : TILES[id].n), 0);
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));

function next(s) {
  const n = { ...s, turn: (s.turn + 1) % s.n };
  return n;
}

function finishByPass(s) {
  const v = s.racks.map(rackValue), m = Math.min(...v);
  return { ...s, over: true, winners: v.map((x, k) => (x === m ? k : -1)).filter(k => k >= 0) };
}

// 랙에서만 세트 찾기 (봇용)
function findSets(rack) {
  const ts = rack.map(id => TILES[id]).filter(t => !t.j);
  const used = new Set(), sets = [];
  for (const c of COLORS) {
    const byN = {};
    ts.filter(t => t.c === c).forEach(t => { if (!byN[t.n]) byN[t.n] = t.id; });
    let cur = [];
    for (let n = 1; n <= 14; n++) {
      if (byN[n]) cur.push(byN[n]);
      else { if (cur.length >= 3) { sets.push(cur); cur.forEach(x => used.add(x)); } cur = []; }
    }
  }
  for (let n = 1; n <= 13; n++) {
    const g = [];
    for (const c of COLORS) { const t = ts.find(t => t.n === n && t.c === c && !used.has(t.id)); if (t) g.push(t.id); }
    if (g.length >= 3) { sets.push(g); g.forEach(x => used.add(x)); }
  }
  return sets;
}

export default {
  id: 'rummi',
  name: '타일 러미',
  tagline: '숫자 타일로 줄과 묶음을 만들어 먼저 다 내려놓는다',
  players: [2, 4],
  rules: [
    '1~13 숫자 타일 4색 2벌과 조커 2장. 각자 14장을 받는다.',
    '같은 색 연속 숫자 3장 이상(줄) 또는 같은 숫자 다른 색 3~4장(묶음)을 만들어 테이블에 낸다. 조커는 아무 타일 대신 쓸 수 있다.',
    '첫 등록은 내 타일만으로 합계 30 이상을 내야 한다. 등록 후에는 테이블의 타일을 자유롭게 재배치할 수 있다.',
    '턴을 마칠 때 테이블의 모든 세트가 올바르고, 내 타일을 1장 이상 냈어야 한다. 낼 게 없으면 1장을 뽑고 넘긴다.',
    '타일을 먼저 다 내려놓으면 승리. 더미가 떨어져 모두 넘기면 남은 숫자 합이 가장 작은 사람이 승리.',
  ],
  setup(n) {
    const deck = shuffle(Object.keys(TILES));
    const racks = Array.from({ length: n }, (_, p) => deck.slice(p * 14, p * 14 + 14));
    return { n, racks, pool: deck.slice(n * 14), table: [], melded: Array(n).fill(false), turn: 0, passes: 0, over: false, winners: null, last: null };
  },
  act(s, seat, a) {
    if (s.over || seat !== s.turn) throw new Error('차례가 아님');
    if (a.type === 'draw') {
      let n;
      if (s.pool.length) {
        const racks = s.racks.map((r, k) => (k === seat ? [...r, s.pool[0]] : r));
        n = { ...s, racks, pool: s.pool.slice(1), passes: 0, last: { by: seat, drew: true } };
      } else {
        n = { ...s, passes: s.passes + 1, last: { by: seat, passed: true } };
        if (n.passes >= s.n) return finishByPass(n);
      }
      return next(n);
    }
    if (a.type !== 'commit') throw new Error('알 수 없는 행동');
    const table = (a.table || []).filter(x => x.length);
    const flat = table.flat();
    const old = s.table.flat();
    const rack = s.racks[seat];
    if (new Set(flat).size !== flat.length) throw new Error('중복 타일');
    if (!old.every(id => flat.includes(id))) throw new Error('테이블 타일이 빠짐');
    const used = flat.filter(id => !old.includes(id));
    if (!used.length) throw new Error('내 타일을 1장 이상 내야 함');
    if (!used.every(id => rack.includes(id))) throw new Error('내 타일이 아님');
    if (!table.every(set => kind(set))) throw new Error('올바르지 않은 세트');
    if (!s.melded[seat]) {
      const remaining = [...table];
      for (const o of s.table) {
        const k = remaining.findIndex(x => sameSet(x, o));
        if (k < 0) throw new Error('첫 등록 전에는 테이블을 바꿀 수 없음');
        remaining.splice(k, 1);
      }
      if (!remaining.every(set => set.every(id => used.includes(id)))) throw new Error('첫 등록은 내 타일만');
      const v = remaining.reduce((acc, set) => acc + setValue(set), 0);
      if (v < 30) throw new Error('첫 등록은 30 이상');
    }
    const racks = s.racks.map((r, k) => (k === seat ? r.filter(id => !used.includes(id)) : r));
    const melded = s.melded.map((m, k) => (k === seat ? true : m));
    const n = { ...s, table: table.map(arrange), racks, melded, passes: 0, last: { by: seat, played: used.length } };
    if (!racks[seat].length) return { ...n, over: true, winners: [seat] };
    return next(n);
  },
  bot(s, seat) {
    const rack = s.racks[seat];
    const sets = findSets(rack);
    const used = new Set(sets.flat());
    let table = s.table.map(x => [...x]);
    if (!s.melded[seat]) {
      const v = sets.reduce((a, x) => a + setValue(x), 0);
      if (!sets.length || v < 30) return { type: 'draw' };
      return { type: 'commit', table: [...table, ...sets] };
    }
    table = [...table, ...sets];
    for (const id of rack) {
      if (used.has(id)) continue;
      for (let k = 0; k < table.length; k++) {
        const cand = [...table[k], id];
        if (kind(cand)) { table[k] = cand; used.add(id); break; }
      }
    }
    if (!used.size) return { type: 'draw' };
    return { type: 'commit', table };
  },
  score: (s, p) => `${s.racks[p].length}장`,
  summary: s => s.racks.map(r => r.length + '장').join(' · '),
};
