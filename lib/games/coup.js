// 궁정의 거짓말 (쿠 방식 블러핑, 2~6인)
import { shuffle, clone, pick } from './util.js';

export const ROLES = {
  T: { name: '징수관', desc: '세금: 동전 3개 · 원조를 막는다' },
  A: { name: '자객', desc: '암살: 동전 3개를 내고 상대 카드 1장 제거 · ' },
  S: { name: '해적', desc: '약탈: 상대 동전 2개를 뺏는다 · 약탈을 막는다' },
  X: { name: '외교관', desc: '교환: 더미에서 2장을 보고 바꾼다 · 약탈을 막는다' },
  G: { name: '귀부인', desc: '암살을 막는다' },
};
ROLES.A.desc = '암살: 동전 3개를 내고 상대 카드 1장 제거';

export const ACTIONS = {
  income: { label: '수입', note: '동전 +1', },
  aid: { label: '원조', note: '동전 +2 · 징수관이 막을 수 있음', block: ['T'] },
  coup: { label: '쿠데타', note: '동전 7개 · 막을 수 없음', cost: 7, target: true },
  tax: { label: '세금', note: '징수관 주장 · 동전 +3', claim: 'T' },
  assassinate: { label: '암살', note: '자객 주장 · 동전 3개', claim: 'A', cost: 3, target: true, block: ['G'] },
  steal: { label: '약탈', note: '해적 주장 · 동전 2개 뺏기', claim: 'S', target: true, block: ['S', 'X'] },
  exchange: { label: '교환', note: '외교관 주장 · 카드 교체', claim: 'X' },
};

const hidden = (s, p) => s.hands[p].filter(c => !c.open);
export const alive = (s, p) => hidden(s, p).length > 0;
const aliveList = s => s.hands.map((_, p) => p).filter(p => alive(s, p));

function log(s, t) { s.log = [...s.log.slice(-11), t]; }

function checkOver(s) {
  const al = aliveList(s);
  if (al.length <= 1) { s.over = true; s.winners = al; s.phase = 'done'; }
  return s.over;
}

function endTurn(s) {
  if (checkOver(s)) return;
  let p = s.turn;
  do { p = (p + 1) % s.n; } while (!alive(s, p));
  s.turn = p; s.phase = 'action'; s.pending = null; s.passed = [];
}

function loseOne(s, p, cont) {
  s.loseP = p; s.cont = cont;
  const h = s.hands[p].map((c, i) => (c.open ? -1 : i)).filter(i => i >= 0);
  if (h.length <= 1) {
    if (h.length) s.hands[p][h[0]].open = true;
    s.loseP = null;
    if (checkOver(s)) return;
    proceed(s, cont);
  } else s.phase = 'lose';
}

function proceed(s, cont) {
  s.cont = null;
  if (s.over) return;
  if (cont === 'next') return endTurn(s);
  if (cont === 'reopen') {
    const A = ACTIONS[s.pending.kind];
    const t = s.pending.target;
    if (A.block && (t == null || alive(s, t)) && alive(s, s.pending.actor)) {
      s.phase = 'respond'; s.passed = []; s.pending.noChallenge = true; return;
    }
    return resolve(s);
  }
  if (cont === 'resolve') return resolve(s);
}

function resolve(s) {
  const { actor, kind, target } = s.pending;
  if (!alive(s, actor)) return endTurn(s);
  if (kind === 'income') s.coins[actor] += 1;
  if (kind === 'aid') s.coins[actor] += 2;
  if (kind === 'tax') s.coins[actor] += 3;
  if (kind === 'steal') { const g = Math.min(2, s.coins[target]); s.coins[target] -= g; s.coins[actor] += g; }
  if (kind === 'coup' || kind === 'assassinate') {
    if (alive(s, target)) return loseOne(s, target, 'next');
  }
  if (kind === 'exchange') {
    const draw = s.deck.slice(0, 2);
    s.deck = s.deck.slice(2);
    s.exch = [...hidden(s, actor).map(c => c.r), ...draw];
    s.phase = 'exchange';
    return;
  }
  endTurn(s);
}

function challenge(s, by) {
  const P = s.pending;
  const onBlock = !!P.block;
  const who = onBlock ? P.block.by : P.actor;
  const role = onBlock ? P.block.as : ACTIONS[P.kind].claim;
  const card = s.hands[who].find(c => !c.open && c.r === role);
  if (card) {
    log(s, `${s.names[by]}의 의심 실패: ${s.names[who]}은(는) 진짜 ${ROLES[role].name}였다`);
    s.deck = shuffle([...s.deck, role]);
    card.r = s.deck[0]; s.deck = s.deck.slice(1);
    loseOne(s, by, onBlock ? 'next' : 'reopen');
  } else {
    log(s, `${s.names[by]}의 의심 성공: ${s.names[who]}은(는) ${ROLES[role].name}가 아니었다`);
    loseOne(s, who, onBlock ? 'resolve' : 'next');
  }
}

export function canBlock(s, p) {
  const P = s.pending;
  if (s.phase !== 'respond' || !P || P.block) return [];
  const A = ACTIONS[P.kind];
  if (!A.block) return [];
  if (P.kind !== 'aid' && P.target !== p) return [];
  return A.block;
}

const G = {
  id: 'coup',
  name: '궁정의 거짓말',
  tagline: '가진 척, 없는 척. 거짓말로 궁정에서 살아남는다',
  players: [2, 6],
  rules: [
    '역할 카드 5종이 3장씩 15장. 각자 비공개 카드 2장과 동전 2개로 시작한다. 카드 2장이 모두 공개되면 탈락.',
    '내 차례에 행동 하나를 한다. 수입(+1)·원조(+2)·쿠데타(7개, 상대 카드 1장 제거)는 누구나 할 수 있다.',
    '역할 행동은 그 카드가 없어도 "있다고 주장"할 수 있다: 세금(징수관 +3), 암살(자객, 3개 내고 제거), 약탈(해적, 2개 뺏기), 교환(외교관).',
    '다른 사람은 주장을 의심할 수 있다. 거짓이면 주장한 사람이, 진짜면 의심한 사람이 카드 1장을 잃는다.',
    '원조는 징수관, 암살은 귀부인, 약탈은 해적·외교관으로 막을 수 있고, 막는 것도 거짓말일 수 있다.',
    '동전이 10개 이상이면 반드시 쿠데타. 마지막까지 살아남은 사람이 승리.',
  ],
  setup(n, names) {
    const deck = shuffle(['T', 'A', 'S', 'X', 'G'].flatMap(r => [r, r, r]));
    const hands = Array.from({ length: n }, (_, p) => [{ r: deck[p * 2], open: false }, { r: deck[p * 2 + 1], open: false }]);
    return {
      n, names: names || Array.from({ length: n }, (_, p) => `P${p + 1}`), hands, deck: deck.slice(n * 2),
      coins: Array(n).fill(n === 2 ? 1 : 2), turn: 0, phase: 'action', pending: null, passed: [], log: [],
      over: false, winners: null,
    };
  },
  waiting(s) {
    if (s.over) return [];
    if (s.phase === 'action' || s.phase === 'exchange') return [s.phase === 'exchange' ? s.pending.actor : s.turn];
    if (s.phase === 'lose') return [s.loseP];
    if (s.phase === 'respond') {
      const ex = s.pending.block ? s.pending.block.by : s.pending.actor;
      return aliveList(s).filter(p => p !== ex && !s.passed.includes(p));
    }
    return [];
  },
  act(s0, seat, a) {
    const s = clone(s0);
    if (s.over || !G.waiting(s).includes(seat)) throw new Error('지금은 내 차례가 아님');
    if (s.phase === 'action') {
      if (a.type !== 'act') throw new Error('행동을 골라야 함');
      const A = ACTIONS[a.kind];
      if (!A) throw new Error('알 수 없는 행동');
      if (s.coins[seat] >= 10 && a.kind !== 'coup') throw new Error('동전 10개 이상이면 쿠데타만 가능');
      if (A.cost && s.coins[seat] < A.cost) throw new Error('동전이 모자람');
      if (A.target && (a.target === seat || a.target == null || !alive(s, a.target))) throw new Error('대상을 골라야 함');
      if (A.cost) s.coins[seat] -= A.cost;
      s.pending = { actor: seat, kind: a.kind, target: A.target ? a.target : null };
      log(s, `${s.names[seat]}: ${A.label}${A.target ? ' → ' + s.names[a.target] : ''}`);
      if (!A.claim && !A.block) { resolve(s); return s; }
      s.phase = 'respond'; s.passed = [];
      return s;
    }
    if (s.phase === 'respond') {
      const P = s.pending;
      if (a.type === 'pass') {
        s.passed.push(seat);
        if (!G.waiting(s).length) {
          if (P.block) { log(s, `${s.names[P.block.by]}이(가) ${ROLES[P.block.as].name}로 막았다`); endTurn(s); }
          else resolve(s);
        }
        return s;
      }
      if (a.type === 'challenge') {
        if (P.block ? false : (!ACTIONS[P.kind].claim || P.noChallenge)) throw new Error('의심할 수 없음');
        challenge(s, seat);
        return s;
      }
      if (a.type === 'block') {
        if (!canBlock(s, seat).includes(a.as)) throw new Error('막을 수 없음');
        P.block = { by: seat, as: a.as };
        s.passed = [];
        log(s, `${s.names[seat]}: ${ROLES[a.as].name}라며 막기`);
        return s;
      }
      throw new Error('알 수 없는 행동');
    }
    if (s.phase === 'lose') {
      const c = s.hands[seat][a.i];
      if (a.type !== 'lose' || !c || c.open) throw new Error('잃을 카드를 골라야 함');
      c.open = true; s.loseP = null;
      if (checkOver(s)) return s;
      proceed(s, s.cont);
      return s;
    }
    if (s.phase === 'exchange') {
      const keepN = hidden(s, seat).length;
      const keep = [...new Set(a.keep || [])];
      if (a.type !== 'keep' || keep.length !== keepN || keep.some(i => i < 0 || i >= s.exch.length)) throw new Error(`${keepN}장을 골라야 함`);
      const kept = keep.map(i => s.exch[i]);
      const back = s.exch.filter((_, i) => !keep.includes(i));
      let k = 0;
      s.hands[seat].forEach(c => { if (!c.open) c.r = kept[k++]; });
      s.deck = shuffle([...s.deck, ...back]);
      s.exch = null;
      endTurn(s);
      return s;
    }
    throw new Error('알 수 없는 단계');
  },
  bot(s, seat) {
    const mine = hidden(s, seat).map(c => c.r);
    const others = aliveList(s).filter(p => p !== seat);
    const seenCount = r => mine.filter(x => x === r).length + s.hands.flat().filter(c => c.open && c.r === r).length;
    if (s.phase === 'action') {
      const rich = [...others].sort((a, b) => hidden(s, b).length - hidden(s, a).length || s.coins[b] - s.coins[a])[0];
      if (s.coins[seat] >= 7) return { type: 'act', kind: 'coup', target: rich };
      if (mine.includes('A') && s.coins[seat] >= 3) return { type: 'act', kind: 'assassinate', target: rich };
      if (mine.includes('T')) return { type: 'act', kind: 'tax' };
      if (mine.includes('S')) { const t = [...others].sort((a, b) => s.coins[b] - s.coins[a])[0]; if (s.coins[t] > 0) return { type: 'act', kind: 'steal', target: t }; }
      if (mine.includes('X') && Math.random() < 0.4) return { type: 'act', kind: 'exchange' };
      if (Math.random() < 0.3) return { type: 'act', kind: 'tax' };
      return { type: 'act', kind: Math.random() < 0.5 ? 'income' : 'aid' };
    }
    if (s.phase === 'respond') {
      const P = s.pending;
      const blocks = canBlock(s, seat);
      if (blocks.length) {
        const real = blocks.find(r => mine.includes(r));
        if (real) return { type: 'block', as: real };
        if (P.kind === 'assassinate' && mine.length === 1 && Math.random() < 0.6) return { type: 'block', as: 'G' };
      }
      const role = P.block ? P.block.as : (P.noChallenge ? null : ACTIONS[P.kind].claim);
      if (role) {
        if (seenCount(role) >= 3) return { type: 'challenge' };
        const stake = (P.target === seat || (P.block && P.actor === seat)) ? 0.25 : 0.06;
        if (Math.random() < stake * (seenCount(role) + 1)) return { type: 'challenge' };
      }
      return { type: 'pass' };
    }
    if (s.phase === 'lose') {
      const h = s.hands[seat].map((c, i) => (c.open ? -1 : i)).filter(i => i >= 0);
      return { type: 'lose', i: pick(h) };
    }
    if (s.phase === 'exchange') {
      const keepN = mine.length;
      const order = s.exch.map((r, i) => [i, { A: 5, T: 4, G: 3, S: 2, X: 1 }[r] + Math.random()]).sort((a, b) => b[1] - a[1]);
      return { type: 'keep', keep: order.slice(0, keepN).map(x => x[0]) };
    }
    return { type: 'pass' };
  },
  score: (s, p) => (alive(s, p) ? `동전 ${s.coins[p]} · 카드 ${hidden(s, p).length}` : '탈락'),
  summary: () => '마지막까지 거짓말을 지켜냈다',
};
export default G;
