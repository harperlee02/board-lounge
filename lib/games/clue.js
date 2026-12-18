// 저택의 비밀 (클루 방식 추리, 3~6인)
import { shuffle, clone, pick } from './util.js';

export const CATS = {
  s: ['집사 한', '요리사 박', '정원사 최', '운전기사 정', '가정교사 윤', '주치의 강'],
  w: ['촛대', '독약병', '밧줄', '단검', '골동 시계', '파이프 렌치'],
  r: ['서재', '응접실', '주방', '온실', '당구장', '도서관', '식당', '무도회장', '와인 저장고'],
};
export const ALL = [...CATS.s.map(x => 's:' + x), ...CATS.w.map(x => 'w:' + x), ...CATS.r.map(x => 'r:' + x)];
export const label = id => id.slice(2);

function nextIn(s, p) { do { p = (p + 1) % s.n; } while (s.out[p] && !allOut(s)); return p; }
const allOut = s => s.out.every(Boolean);

function endTurn(s) {
  const live = s.out.map((o, p) => (o ? -1 : p)).filter(p => p >= 0);
  if (live.length === 0) { s.over = true; s.winners = []; return; }
  if (live.length === 1 && s.n > 1) { s.over = true; s.winners = live; s.lastStanding = true; return; }
  s.turn = nextIn(s, s.turn); s.phase = 'suggest'; s.pending = null;
}

// 봇·메모용: p가 확실히 아는 카드(자기 카드, 받아본 카드)
export function knownCards(s, p) {
  const k = new Set(s.hands[p]);
  s.shown.filter(x => x.to === p).forEach(x => k.add(x.card));
  return k;
}

export function deduce(s, p) {
  const k = knownCards(s, p);
  const sure = new Set();
  s.log.filter(e => e.by === p && e.shower == null && !e.accuse).forEach(e => [e.s, e.w, e.r].forEach(c => { if (!s.hands[p].includes(c)) sure.add(c); }));
  const res = {};
  for (const cat of ['s', 'w', 'r']) {
    const opts = ALL.filter(c => c[0] === cat && !k.has(c));
    const sureOne = [...sure].find(c => c[0] === cat);
    res[cat] = sureOne ? [sureOne] : opts;
  }
  return res;
}

const G = {
  id: 'clue',
  name: '저택의 비밀',
  tagline: '범인·흉기·장소. 증거 카드를 지워 나가며 진상을 맞힌다',
  players: [3, 6],
  rules: [
    '범인 6명·흉기 6개·장소 9곳 중 각 1장이 몰래 "사건 봉투"에 들어가고, 나머지 카드는 모두에게 나눠진다.',
    '내 차례에 범인·흉기·장소 하나씩 골라 추측을 말한다. 왼쪽 사람부터 차례로, 셋 중 하나라도 가진 첫 사람이 그중 1장을 나에게만 몰래 보여준다.',
    '추측 뒤에 바로 고발할 수도 있다. 고발은 한 번뿐: 맞히면 승리, 틀리면 탈락(카드 보여주기는 계속한다).',
    '추리 노트에는 내 카드와 내가 본 카드가 자동으로 지워진다.',
  ],
  setup(n) {
    const sol = { s: 's:' + pick(CATS.s), w: 'w:' + pick(CATS.w), r: 'r:' + pick(CATS.r) };
    const rest = shuffle(ALL.filter(c => !Object.values(sol).includes(c)));
    const hands = Array.from({ length: n }, () => []);
    rest.forEach((c, i) => hands[i % n].push(c));
    return { n, sol, hands, turn: 0, phase: 'suggest', pending: null, out: Array(n).fill(false), shown: [], log: [], over: false, winners: null };
  },
  waiting(s) {
    if (s.over) return [];
    if (s.phase === 'show') return [s.pending.shower];
    return [s.turn];
  },
  act(s0, seat, a) {
    if (!G.waiting(s0).includes(seat)) throw new Error('지금은 내 차례가 아님');
    const s = clone(s0);
    const valid = x => x && ALL.includes(x.s) && ALL.includes(x.w) && ALL.includes(x.r) && x.s[0] === 's' && x.w[0] === 'w' && x.r[0] === 'r';
    if (a.type === 'accuse' && (s.phase === 'suggest' || s.phase === 'after')) {
      if (!valid(a)) throw new Error('범인·흉기·장소를 모두 골라야 함');
      const ok = a.s === s.sol.s && a.w === s.sol.w && a.r === s.sol.r;
      s.log.push({ by: seat, accuse: true, ok, s: a.s, w: a.w, r: a.r });
      if (ok) { s.over = true; s.winners = [seat]; return s; }
      s.out[seat] = true;
      endTurn(s);
      return s;
    }
    if (s.phase === 'suggest' && a.type === 'suggest') {
      if (!valid(a)) throw new Error('범인·흉기·장소를 모두 골라야 함');
      let shower = null;
      for (let k = 1; k < s.n; k++) {
        const p = (seat + k) % s.n;
        if (s.hands[p].some(c => c === a.s || c === a.w || c === a.r)) { shower = p; break; }
      }
      s.pending = { by: seat, s: a.s, w: a.w, r: a.r, shower };
      if (shower == null) { s.log.push({ ...s.pending }); s.phase = 'after'; }
      else s.phase = 'show';
      return s;
    }
    if (s.phase === 'show' && a.type === 'show') {
      const P = s.pending;
      if (![P.s, P.w, P.r].includes(a.card) || !s.hands[seat].includes(a.card)) throw new Error('추측에 나온 내 카드 중 하나를 보여줘야 함');
      s.shown.push({ to: P.by, from: seat, card: a.card });
      s.log.push({ ...P });
      s.phase = 'after';
      return s;
    }
    if (s.phase === 'after' && a.type === 'end') { endTurn(s); return s; }
    throw new Error('지금 할 수 없는 행동');
  },
  bot(s, seat) {
    if (s.phase === 'show') {
      const P = s.pending;
      const mine = [P.s, P.w, P.r].filter(c => s.hands[seat].includes(c));
      const again = mine.find(c => s.shown.some(x => x.from === seat && x.to === P.by && x.card === c));
      return { type: 'show', card: again || pick(mine) };
    }
    const d = deduce(s, seat);
    if (d.s.length === 1 && d.w.length === 1 && d.r.length === 1) return { type: 'accuse', s: d.s[0], w: d.w[0], r: d.r[0] };
    if (s.phase === 'after') return { type: 'end' };
    const choose = cat => (d[cat].length ? pick(d[cat]) : pick(ALL.filter(c => c[0] === cat)));
    // 이미 확정된 항목은 내 카드로 바꿔 넣어 다른 항목 정보를 더 얻는다
    const mineOf = cat => s.hands[seat].find(c => c[0] === cat);
    const sel = cat => (d[cat].length === 1 && mineOf(cat) && Math.random() < 0.7 ? mineOf(cat) : choose(cat));
    return { type: 'suggest', s: sel('s'), w: sel('w'), r: sel('r') };
  },
  score: (s, p) => (s.out[p] ? '탈락' : `카드 ${s.hands[p].length}`),
  summary: s => `진상: ${label(s.sol.s)} · ${label(s.sol.w)} · ${label(s.sol.r)}${s.lastStanding ? ' (마지막 생존자 승리)' : ''}`,
};
export default G;
