// 넘버 코드 (다빈치 코드 방식 추리 게임, 2~4인)
// 타일: 0~11 검정·하양 24장. 같은 숫자면 검정이 왼쪽.
const key = t => t.n * 2 + (t.c === 'w' ? 1 : 0);
const sortHand = h => [...h].sort((a, b) => key(a) - key(b));
const shuffle = a => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const alive = s => s.hands.map((h, p) => (h.some(t => !t.open) ? p : -1)).filter(p => p >= 0);

function beginTurn(s) {
  s.drawn = null;
  s.phase = 'guess';
  if (s.pool.length) {
    const t = { ...s.pool[0], open: false };
    s.pool = s.pool.slice(1);
    s.hands[s.turn] = sortHand([...s.hands[s.turn], t]);
    s.drawn = t.id;
  }
}

function endTurn(s) {
  const al = alive(s);
  if (al.length <= 1) { s.over = true; s.winners = al; s.phase = 'done'; return; }
  let p = s.turn;
  do { p = (p + 1) % s.n; } while (!al.includes(p));
  s.turn = p;
  beginTurn(s);
}

const clone = s => ({ ...s, hands: s.hands.map(h => h.map(t => ({ ...t }))), pool: [...s.pool] });

export function candidates(s, viewer, target, idx) {
  const hand = s.hands[target];
  const t = hand[idx];
  const seen = new Set();
  s.hands.forEach((h, p) => h.forEach(x => { if (x.open || p === viewer) seen.add(x.id); }));
  let lo = -1, hi = 99;
  for (let k = idx - 1; k >= 0; k--) if (hand[k].open || target === viewer) { lo = key(hand[k]); break; }
  for (let k = idx + 1; k < hand.length; k++) if (hand[k].open || target === viewer) { hi = key(hand[k]); break; }
  const out = [];
  for (let n = 0; n <= 11; n++) {
    const id = t.c + n, k = n * 2 + (t.c === 'w' ? 1 : 0);
    if (k > lo && k < hi && !seen.has(id)) out.push(n);
  }
  return out;
}

export default {
  id: 'coda',
  name: '넘버 코드',
  tagline: '상대의 숨겨진 숫자 타일을 추리해서 맞힌다',
  players: [2, 4],
  rules: [
    '0~11 숫자가 적힌 검정·하양 타일 24장. 2~3인은 4장, 4인은 3장씩 받는다.',
    '내 타일은 항상 작은 숫자부터 왼쪽에 놓이고, 같은 숫자면 검정이 왼쪽이다. 상대는 색만 볼 수 있다.',
    '내 차례에 더미에서 1장을 가져온 뒤, 상대의 숨은 타일 하나를 골라 숫자를 맞힌다.',
    '맞히면 그 타일이 공개되고, 계속 맞히거나 멈출 수 있다. 틀리면 방금 가져온 내 타일이 공개된다. 더미가 비었으면 내 숨은 타일 중 가장 왼쪽 것이 공개된다.',
    '타일이 전부 공개되면 탈락. 마지막까지 남은 사람이 승리.',
  ],
  setup(n) {
    const tiles = [];
    for (let k = 0; k <= 11; k++) for (const c of ['b', 'w']) tiles.push({ id: c + k, n: k, c });
    const deck = shuffle(tiles);
    const per = n === 4 ? 3 : 4;
    const hands = Array.from({ length: n }, (_, p) => sortHand(deck.slice(p * per, p * per + per).map(t => ({ ...t, open: false }))));
    const s = { n, hands, pool: deck.slice(n * per), turn: 0, phase: 'guess', drawn: null, over: false, winners: null, last: null };
    beginTurn(s);
    return s;
  },
  act(s0, seat, a) {
    if (s0.over || seat !== s0.turn) throw new Error('차례가 아님');
    const s = clone(s0);
    if (a.type === 'stop') {
      if (s.phase !== 'more') throw new Error('한 번은 맞혀야 함');
      s.last = { by: seat, stop: true };
      endTurn(s);
      return s;
    }
    if (a.type !== 'guess') throw new Error('알 수 없는 행동');
    const h = s.hands[a.target];
    if (a.target === seat || !h || !h[a.idx] || h[a.idx].open) throw new Error('고를 수 없는 타일');
    const t = h[a.idx];
    if (t.n === a.n) {
      t.open = true;
      s.last = { by: seat, target: a.target, idx: a.idx, n: a.n, ok: true };
      s.phase = 'more';
      const al = alive(s);
      if (al.length <= 1) { s.over = true; s.winners = al; s.phase = 'done'; }
      else if (!al.includes(seat)) endTurn(s);
      return s;
    }
    const mine = s.hands[seat];
    let rev = mine.find(x => x.id === s.drawn && !x.open) || mine.find(x => !x.open);
    if (rev) rev.open = true;
    s.last = { by: seat, target: a.target, idx: a.idx, n: a.n, ok: false, revealed: rev?.id };
    endTurn(s);
    return s;
  },
  bot(s, seat) {
    let best = null, bc = 99;
    s.hands.forEach((h, p) => {
      if (p === seat) return;
      h.forEach((t, i) => {
        if (t.open) return;
        const c = candidates(s, seat, p, i);
        if (c.length && c.length < bc) { bc = c.length; best = { target: p, idx: i, c }; }
      });
    });
    if (s.phase === 'more' && (!best || bc > 2 || (bc === 2 && Math.random() < 0.6))) return { type: 'stop' };
    if (!best) {
      for (let p = 0; p < s.n; p++) if (p !== seat) {
        const i = s.hands[p].findIndex(t => !t.open);
        if (i >= 0) return { type: 'guess', target: p, idx: i, n: Math.floor(Math.random() * 12) };
      }
    }
    return { type: 'guess', target: best.target, idx: best.idx, n: best.c[Math.floor(Math.random() * best.c.length)] };
  },
  score: (s, p) => `${s.hands[p].filter(t => !t.open).length}장 숨김`,
  summary: () => '마지막까지 숫자를 지켜냈다',
};
