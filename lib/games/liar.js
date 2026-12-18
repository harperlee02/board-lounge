// 거짓말 주사위 (라이어스 다이스 방식, 2~6인). 1은 만능(아무 숫자로 셈)
import { clone } from './util.js';

const roll = k => Array.from({ length: k }, () => 1 + Math.floor(Math.random() * 6)).sort();
const total = s => s.dice.reduce((a, d) => a + d.length, 0);
const aliveList = s => s.dice.map((d, p) => (d.length ? p : -1)).filter(p => p >= 0);
export const countFace = (s, f) => s.dice.flat().filter(x => x === f || x === 1).length;

function nextAlive(s, p) { do { p = (p + 1) % s.n; } while (!s.dice[p].length); return p; }

export function minBid(s, f) {
  if (!s.bid) return 1;
  return f > s.bid.f ? s.bid.q : s.bid.q + 1;
}

const G = {
  id: 'liar',
  name: '거짓말 주사위',
  tagline: '컵 속 주사위를 숨기고, 판 전체를 걸고 허세를 부린다',
  players: [2, 6],
  rules: [
    '각자 주사위 5개를 몰래 굴린다. 내 주사위만 볼 수 있다.',
    '돌아가며 "모든 사람의 주사위 중 ○이 최소 △개 있다"고 선언한다. 숫자는 2~6만 부를 수 있고, 1은 만능이라 모든 숫자로 센다.',
    '다음 사람은 개수를 올리거나, 같은 개수에서 더 큰 숫자를 부르거나, "거짓말!"을 외친다.',
    '거짓말을 외치면 모두 공개한다. 선언이 맞았으면 외친 사람이, 틀렸으면 선언한 사람이 주사위 1개를 잃는다.',
    '주사위를 다 잃으면 탈락. 마지막까지 주사위가 남은 사람이 승리.',
  ],
  setup(n) {
    return { n, dice: Array.from({ length: n }, () => roll(5)), turn: 0, bid: null, last: null, round: 1, over: false, winners: null };
  },
  waiting: s => (s.over ? [] : [s.turn]),
  act(s0, seat, a) {
    if (s0.over || seat !== s0.turn) throw new Error('차례가 아님');
    const s = clone(s0);
    if (a.type === 'bid') {
      const q = a.q | 0, f = a.f | 0;
      if (f < 2 || f > 6) throw new Error('2~6만 부를 수 있음');
      if (q < minBid(s, f)) throw new Error('이전 선언보다 높게 불러야 함');
      if (q > total(s)) throw new Error('전체 주사위 수보다 많음');
      s.bid = { q, f, by: seat };
      s.turn = nextAlive(s, seat);
      return s;
    }
    if (a.type === 'call') {
      if (!s.bid) throw new Error('먼저 선언이 있어야 함');
      const c = countFace(s, s.bid.f);
      const loser = c >= s.bid.q ? seat : s.bid.by;
      s.last = { caller: seat, bid: s.bid, count: c, dice: s.dice.map(d => [...d]), loser };
      s.dice[loser] = s.dice[loser].slice(1);
      const al = aliveList(s);
      if (al.length <= 1) { s.over = true; s.winners = al; s.bid = null; return s; }
      s.dice = s.dice.map(d => roll(d.length));
      s.bid = null; s.round++;
      s.turn = s.dice[loser].length ? loser : nextAlive(s, loser);
      return s;
    }
    throw new Error('알 수 없는 행동');
  },
  bot(s, seat) {
    const mine = s.dice[seat];
    const others = total(s) - mine.length;
    const expect = f => mine.filter(x => x === f || x === 1).length + others / 3;
    if (s.bid && s.bid.q > expect(s.bid.f) + 0.6 + Math.random() * 0.6) return { type: 'call' };
    let best = null, bv = -99;
    for (let f = 2; f <= 6; f++) {
      const q = minBid(s, f);
      const v = expect(f) - q + Math.random() * 0.4;
      if (q <= total(s) && v > bv) { bv = v; best = { type: 'bid', q, f }; }
    }
    if (!best || (s.bid && bv < -1.2)) return s.bid ? { type: 'call' } : { type: 'bid', q: 1, f: 6 };
    return best;
  },
  score: (s, p) => (s.dice[p].length ? `주사위 ${s.dice[p].length}` : '탈락'),
  summary: s => `${s.round}라운드 만에 결판`,
};
export default G;
