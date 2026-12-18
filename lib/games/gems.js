// 보석 상인 (스플렌더 방식, 2~4인). 카드는 고정 시드로 새로 생성한 세트
import { shuffle, seeded, clone } from './util.js';

export const COLORS = ['w', 'u', 'g', 'r', 'k'];
export const CNAME = { w: '다이아', u: '사파이어', g: '에메랄드', r: '루비', k: '오닉스', o: '황금' };

function buildCards() {
  const rnd = seeded(20261218);
  const cards = {};
  const plan = [
    { tier: 1, per: 8, pts: [0, 0, 0, 0, 0, 0, 0, 1], sum: [3, 5] },
    { tier: 2, per: 6, pts: [1, 1, 2, 2, 2, 3], sum: [5, 8] },
    { tier: 3, per: 4, pts: [3, 4, 4, 5], sum: [7, 12] },
  ];
  for (const P of plan) for (const c of COLORS) for (let i = 0; i < P.per; i++) {
    const pts = P.pts[i];
    const s = P.sum[0] + Math.floor(rnd() * (P.sum[1] - P.sum[0] + 1)) + (pts >= 3 ? 1 : 0);
    const others = shuffle(COLORS.filter(x => x !== c), rnd);
    const k = P.tier === 1 ? 1 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 2);
    const use = others.slice(0, k);
    const cost = {};
    let left = s;
    use.forEach((x, j) => { const v = j === use.length - 1 ? left : Math.max(1, Math.round(left / (use.length - j) + (rnd() - 0.5) * 2)); cost[x] = Math.min(v, 7); left -= cost[x]; });
    Object.keys(cost).forEach(x => { if (cost[x] <= 0) delete cost[x]; });
    if (!Object.keys(cost).length) cost[use[0]] = s;
    const id = `${P.tier}${c}${i}`;
    cards[id] = { id, tier: P.tier, bonus: c, pts, cost };
  }
  const nobles = [];
  for (let i = 0; i < 10; i++) {
    const cs = shuffle(COLORS, rnd);
    const req = {};
    if (i % 2) cs.slice(0, 2).forEach(x => (req[x] = 4)); else cs.slice(0, 3).forEach(x => (req[x] = 3));
    nobles.push({ id: 'n' + i, pts: 3, req });
  }
  return { cards, nobles };
}
export const { cards: CARDS, nobles: NOBLES } = buildCards();

const gemTotal = pl => Object.values(pl.gems).reduce((a, b) => a + b, 0);
const emptyGems = () => ({ w: 0, u: 0, g: 0, r: 0, k: 0, o: 0 });

export function payFor(pl, card) {
  const pay = emptyGems();
  let gold = 0;
  for (const c of COLORS) {
    const need = Math.max(0, (card.cost[c] || 0) - pl.bonus[c]);
    const use = Math.min(need, pl.gems[c]);
    pay[c] = use; gold += need - use;
  }
  if (gold > pl.gems.o) return null;
  pay.o = gold;
  return pay;
}

function refill(s, tier) {
  const row = s.market[tier - 1];
  for (let i = 0; i < 4; i++) if (!row[i] && s.decks[tier - 1].length) { row[i] = s.decks[tier - 1][0]; s.decks[tier - 1] = s.decks[tier - 1].slice(1); }
}

function endTurn(s, seat) {
  const pl = s.players[seat];
  const nb = s.nobles.find(n => COLORS.every(c => pl.bonus[c] >= (NOBLES.find(x => x.id === n).req[c] || 0)));
  if (nb) { pl.nobles.push(nb); pl.points += 3; s.nobles = s.nobles.filter(x => x !== nb); }
  if (pl.points >= 15) s.final = true;
  s.turn = (seat + 1) % s.n;
  if (s.final && s.turn === 0) {
    s.over = true;
    const best = Math.max(...s.players.map(p => p.points));
    const cands = s.players.map((p, i) => (p.points === best ? i : -1)).filter(i => i >= 0);
    const fewest = Math.min(...cands.map(i => s.players[i].cards.length));
    s.winners = cands.filter(i => s.players[i].cards.length === fewest);
  }
}

export function legalBuys(s, seat) {
  const pl = s.players[seat];
  return [...s.market.flat().filter(Boolean), ...pl.reserved].filter(id => payFor(pl, CARDS[id]));
}

const G = {
  id: 'gems',
  name: '보석 상인',
  tagline: '보석을 모아 카드를 사고, 할인으로 더 큰 거래를 노린다',
  players: [2, 4],
  rules: [
    '내 차례에 하나만 한다: 서로 다른 보석 3개 가져오기 / 4개 이상 남은 색의 같은 보석 2개 가져오기 / 카드 1장 예약(황금 1개 획득, 최대 3장) / 카드 1장 구매.',
    '구매한 카드는 그 색의 영구 할인이 되고, 카드에 적힌 만큼 명성 점수를 준다. 황금은 아무 색 대신 낼 수 있다.',
    '보석은 최대 10개까지만 가질 수 있다.',
    '할인 조건을 채우면 귀족이 찾아와 3점을 준다.',
    '누군가 15점에 닿으면 그 바퀴를 끝까지 돈 뒤 점수가 가장 높은 사람이 승리. 동점이면 카드가 적은 사람.',
  ],
  setup(n) {
    const tok = { 2: 4, 3: 5, 4: 7 }[n] || 4;
    const decks = [1, 2, 3].map(t => shuffle(Object.keys(CARDS).filter(id => CARDS[id].tier === t)));
    const s = {
      n, bank: { w: tok, u: tok, g: tok, r: tok, k: tok, o: 5 }, decks, market: [[], [], []],
      nobles: shuffle(NOBLES.map(x => x.id)).slice(0, n + 1),
      players: Array.from({ length: n }, () => ({ gems: emptyGems(), bonus: { w: 0, u: 0, g: 0, r: 0, k: 0 }, cards: [], reserved: [], points: 0, nobles: [] })),
      turn: 0, final: false, over: false, winners: null, last: null,
    };
    [1, 2, 3].forEach(t => refill(s, t));
    return s;
  },
  waiting: s => (s.over ? [] : [s.turn]),
  act(s0, seat, a) {
    if (s0.over || seat !== s0.turn) throw new Error('차례가 아님');
    const s = clone(s0);
    const pl = s.players[seat];
    if (a.type === 'take') {
      const cs = [...new Set(a.colors || [])];
      const avail = COLORS.filter(c => s.bank[c] > 0).length;
      if (cs.length !== Math.min(3, avail) || cs.length !== (a.colors || []).length) throw new Error('서로 다른 보석 3개를 골라야 함');
      if (cs.some(c => !COLORS.includes(c) || s.bank[c] < 1)) throw new Error('남은 보석이 없음');
      if (gemTotal(pl) + cs.length > 10) throw new Error('보석은 10개까지');
      cs.forEach(c => { s.bank[c]--; pl.gems[c]++; });
      s.last = { by: seat, text: `보석 ${cs.map(c => CNAME[c]).join('·')}` };
    } else if (a.type === 'take2') {
      if (!COLORS.includes(a.color) || s.bank[a.color] < 4) throw new Error('4개 이상 남은 색만 2개 가져올 수 있음');
      if (gemTotal(pl) + 2 > 10) throw new Error('보석은 10개까지');
      s.bank[a.color] -= 2; pl.gems[a.color] += 2;
      s.last = { by: seat, text: `${CNAME[a.color]} 2개` };
    } else if (a.type === 'reserve') {
      if (pl.reserved.length >= 3) throw new Error('예약은 3장까지');
      let id = null;
      if (a.id) {
        const t = s.market.findIndex(r => r.includes(a.id));
        if (t < 0) throw new Error('시장에 없는 카드');
        s.market[t][s.market[t].indexOf(a.id)] = null; id = a.id; refill(s, t + 1);
      } else if (a.tier) {
        if (!s.decks[a.tier - 1].length) throw new Error('더미가 비었음');
        id = s.decks[a.tier - 1][0]; s.decks[a.tier - 1] = s.decks[a.tier - 1].slice(1);
      } else throw new Error('카드를 골라야 함');
      pl.reserved.push(id);
      if (s.bank.o > 0 && gemTotal(pl) < 10) { s.bank.o--; pl.gems.o++; }
      s.last = { by: seat, text: '카드 예약' };
    } else if (a.type === 'buy') {
      const card = CARDS[a.id];
      const fromRes = pl.reserved.includes(a.id);
      const t = s.market.findIndex(r => r.includes(a.id));
      if (!card || (!fromRes && t < 0)) throw new Error('살 수 없는 카드');
      const pay = payFor(pl, card);
      if (!pay) throw new Error('보석이 모자람');
      Object.entries(pay).forEach(([c, v]) => { pl.gems[c] -= v; s.bank[c] += v; });
      pl.bonus[card.bonus]++; pl.points += card.pts; pl.cards.push(a.id);
      if (fromRes) pl.reserved = pl.reserved.filter(x => x !== a.id);
      else { s.market[t][s.market[t].indexOf(a.id)] = null; refill(s, t + 1); }
      s.last = { by: seat, text: `${CNAME[card.bonus]} 카드 구매${card.pts ? ` (+${card.pts}점)` : ''}` };
    } else if (a.type === 'pass') {
      s.last = { by: seat, text: '넘김' };
      s.passes = (s.passes || 0) + 1;
    } else throw new Error('알 수 없는 행동');
    if (a.type !== 'pass') s.passes = 0;
    // 모두가 한 바퀴 내내 넘기면 더 진행할 수 없으니 현재 점수로 끝낸다
    if (s.passes >= s.n) { s.final = true; }
    endTurn(s, seat);
    if (s.passes >= s.n && !s.over) {
      s.over = true;
      const best = Math.max(...s.players.map(p => p.points));
      s.winners = s.players.map((p, i) => (p.points === best ? i : -1)).filter(i => i >= 0);
    }
    return s;
  },
  bot(s, seat) {
    const pl = s.players[seat];
    const buys = legalBuys(s, seat);
    if (buys.length) {
      const sc = id => { const c = CARDS[id]; return c.pts * 3 + (c.tier === 1 ? 1 : 0) + Math.random(); };
      const best = buys.sort((a, b) => sc(b) - sc(a))[0];
      if (CARDS[best].pts > 0 || gemTotal(pl) >= 7 || Math.random() < 0.6) return { type: 'buy', id: best };
    }
    const market = [...s.market.flat().filter(Boolean), ...pl.reserved];
    const short = id => COLORS.reduce((a, c) => a + Math.max(0, (CARDS[id].cost[c] || 0) - pl.bonus[c] - pl.gems[c]), 0) - pl.gems.o;
    const target = market.sort((a, b) => (short(a) - CARDS[a].pts * 0.8) - (short(b) - CARDS[b].pts * 0.8))[0];
    const need = target ? COLORS.filter(c => (CARDS[target].cost[c] || 0) - pl.bonus[c] - pl.gems[c] > 0) : [];
    const room = 10 - gemTotal(pl);
    const avail = COLORS.filter(c => s.bank[c] > 0);
    const want = Math.min(3, avail.length);
    if (room >= want && want > 0) {
      const cs = [...need.filter(c => s.bank[c] > 0), ...avail.filter(c => !need.includes(c)).sort(() => Math.random() - 0.5)].slice(0, want);
      return { type: 'take', colors: cs };
    }
    if (room >= 2) { const c = need.find(x => s.bank[x] >= 4) || avail.find(x => s.bank[x] >= 4); if (c) return { type: 'take2', color: c }; }
    if (pl.reserved.length < 3 && target && !pl.reserved.includes(target)) return { type: 'reserve', id: target };
    if (pl.reserved.length < 3 && s.decks[0].length) return { type: 'reserve', tier: 1 };
    return { type: 'pass' };
  },
  score: (s, p) => `${s.players[p].points}점`,
  summary: s => s.players.map(p => p.points + '점').join(' : '),
};
export default G;
