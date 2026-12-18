// 리버시 (8x8). 0 = 흑(선공), 1 = 백
const D = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const ROW = [100,-20,10,5,5,10,-20,100];
const W = [
  ROW,
  [-20,-50,-2,-2,-2,-2,-50,-20],
  [10,-2,1,1,1,1,-2,10],
  [5,-2,1,0,0,1,-2,5],
  [5,-2,1,0,0,1,-2,5],
  [10,-2,1,1,1,1,-2,10],
  [-20,-50,-2,-2,-2,-2,-50,-20],
  ROW,
].flat();

export function flips(b, i, p) {
  if (b[i] !== null) return [];
  const r = Math.floor(i / 8), c = i % 8, out = [];
  for (const [dr, dc] of D) {
    let rr = r + dr, cc = c + dc;
    const line = [];
    while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === 1 - p) {
      line.push(rr * 8 + cc); rr += dr; cc += dc;
    }
    if (line.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === p) out.push(...line);
  }
  return out;
}

export function legal(b, p) {
  const m = [];
  for (let i = 0; i < 64; i++) if (flips(b, i, p).length) m.push(i);
  return m;
}

const count = (b, p) => b.filter(x => x === p).length;

export default {
  id: 'reversi',
  name: '리버시',
  tagline: '상대 돌을 사이에 끼워 내 색으로 뒤집는다',
  players: [2, 2],
  rules: [
    '흑이 먼저 둔다. 상대 돌을 내 돌 두 개 사이에 일직선(가로·세로·대각선)으로 끼우는 자리에만 둘 수 있다.',
    '끼워진 상대 돌은 모두 내 색으로 뒤집힌다.',
    '둘 곳이 없으면 차례가 넘어간다. 둘 다 둘 곳이 없으면 끝.',
    '판 위에 내 돌이 더 많은 쪽이 승리.',
  ],
  setup() {
    const b = Array(64).fill(null);
    b[27] = 1; b[28] = 0; b[35] = 0; b[36] = 1;
    return { board: b, turn: 0, over: false, last: -1, flipped: [], msg: '', winners: null };
  },
  act(s, seat, a) {
    if (s.over || seat !== s.turn) throw new Error('차례가 아님');
    const f = flips(s.board, a.i, seat);
    if (!f.length) throw new Error('둘 수 없는 자리');
    const b = [...s.board];
    b[a.i] = seat; f.forEach(j => (b[j] = seat));
    const n = { ...s, board: b, last: a.i, flipped: f, msg: '' };
    if (legal(b, 1 - seat).length) n.turn = 1 - seat;
    else if (legal(b, seat).length) { n.turn = seat; n.msg = '상대가 둘 곳이 없어 한 번 쉽니다'; }
    else {
      n.over = true;
      const x = count(b, 0), y = count(b, 1);
      n.winners = x === y ? [0, 1] : [x > y ? 0 : 1];
    }
    return n;
  },
  bot(s, seat) {
    let best = null, bs = -1e9;
    for (const i of legal(s.board, seat)) {
      const f = flips(s.board, i, seat);
      const b = [...s.board]; b[i] = seat; f.forEach(j => (b[j] = seat));
      const sc = W[i] + f.length * 2 - legal(b, 1 - seat).length * 1.5 + Math.random();
      if (sc > bs) { bs = sc; best = i; }
    }
    return { i: best };
  },
  score: (s, p) => count(s.board, p),
  summary: s => `흑 ${count(s.board, 0)} : ${count(s.board, 1)} 백`,
};
