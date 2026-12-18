// 오목 (15x15, 다섯 이상 연속이면 승리). 0 = 흑(선공), 1 = 백
export const SIZE = 15;
const DIRS = [[0,1],[1,0],[1,1],[1,-1]];

function at(b, r, c) {
  if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return -2;
  const v = b[r * SIZE + c];
  return v === null ? -1 : v;
}

function line(b, i, p, dr, dc) {
  const r = Math.floor(i / SIZE), c = i % SIZE;
  let n = 1, open = 0;
  let rr = r + dr, cc = c + dc;
  while (at(b, rr, cc) === p) { n++; rr += dr; cc += dc; }
  if (at(b, rr, cc) === -1) open++;
  rr = r - dr; cc = c - dc;
  while (at(b, rr, cc) === p) { n++; rr -= dr; cc -= dc; }
  if (at(b, rr, cc) === -1) open++;
  return [n, open];
}

export function wins(b, i, p) {
  return DIRS.some(([dr, dc]) => line(b, i, p, dr, dc)[0] >= 5);
}

function value(b, i, p) {
  let s = 0;
  for (const [dr, dc] of DIRS) {
    const [n, open] = line(b, i, p, dr, dc);
    if (n >= 5) s += 100000;
    else if (n === 4) s += open === 2 ? 10000 : open ? 1200 : 0;
    else if (n === 3) s += open === 2 ? 1000 : open ? 120 : 0;
    else if (n === 2) s += open === 2 ? 100 : open ? 12 : 0;
    else s += open;
  }
  return s;
}

export default {
  id: 'omok',
  name: '오목',
  tagline: '가로·세로·대각선으로 다섯 개를 먼저 잇는다',
  players: [2, 2],
  rules: [
    '흑이 먼저 둔다. 번갈아 빈 교차점에 돌을 하나씩 놓는다.',
    '가로·세로·대각선 중 한 방향으로 다섯 개 이상을 먼저 이으면 승리.',
    '판이 가득 차면 무승부. 이 사이트는 금수 없는 자유룰.',
  ],
  setup() {
    return { board: Array(SIZE * SIZE).fill(null), turn: 0, over: false, last: -1, winners: null, line: null, moves: 0 };
  },
  act(s, seat, a) {
    if (s.over || seat !== s.turn) throw new Error('차례가 아님');
    if (s.board[a.i] !== null || a.i < 0 || a.i >= SIZE * SIZE) throw new Error('빈 칸 아님');
    const b = [...s.board]; b[a.i] = seat;
    const n = { ...s, board: b, last: a.i, turn: 1 - seat, moves: s.moves + 1 };
    if (wins(b, a.i, seat)) { n.over = true; n.winners = [seat]; }
    else if (n.moves >= SIZE * SIZE) { n.over = true; n.winners = [0, 1]; }
    return n;
  },
  bot(s, seat) {
    const b = s.board;
    if (s.moves === 0) return { i: Math.floor(SIZE * SIZE / 2) };
    let best = -1, bs = -1;
    for (let i = 0; i < b.length; i++) {
      if (b[i] !== null) continue;
      const r = Math.floor(i / SIZE), c = i % SIZE;
      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr++)
        for (let dc = -2; dc <= 2; dc++) if (at(b, r + dr, c + dc) >= 0) { near = true; break; }
      if (!near) continue;
      const t = [...b]; t[i] = seat;
      const o = [...b]; o[i] = 1 - seat;
      const sc = value(t, i, seat) * 1.1 + value(o, i, 1 - seat) + Math.random() * 3;
      if (sc > bs) { bs = sc; best = i; }
    }
    return { i: best };
  },
  score: (s, p) => (p === 0 ? '흑' : '백'),
  summary: s => (s.winners?.length === 2 ? '무승부' : `${s.moves}수 만에 승부`),
};
