// 꿈의 그림 (딕싯 방식, 3~8인). 그림 카드 96장은 코드로 그린 오리지널
import { shuffle, clone, pick } from './util.js';

export const MOTIFS = ['moon', 'key', 'door', 'fish', 'tree', 'eye', 'star', 'house', 'bird', 'boat', 'mountain', 'clock', 'stairs', 'umbrella', 'lantern', 'balloon'];
export const MOTIF_KO = ['달', '열쇠', '문', '물고기', '나무', '눈동자', '별', '집', '새', '배', '산', '시계', '계단', '우산', '등불', '풍선'];
export const MOODS = ['dusk', 'sea', 'forest', 'dream', 'fire', 'snow'];
export const MOOD_KO = ['노을', '바다', '숲', '꿈', '불꽃', '겨울'];
export const FEEL_KO = ['그리움', '고요', '비밀', '설렘', '열정', '외로움'];
export const cardInfo = id => ({ motif: Math.floor(id / 6), mood: id % 6 });
export const keywords = id => { const { motif, mood } = cardInfo(id); return [MOTIF_KO[motif], MOOD_KO[mood], FEEL_KO[mood]]; };
const match = (id, clue) => keywords(id).some(k => clue.includes(k));

function dealUp(s) {
  for (let p = 0; p < s.n; p++) while (s.hands[p].length < 6 && s.deck.length) { s.hands[p].push(s.deck[0]); s.deck = s.deck.slice(1); }
}

function score(s) {
  const T = s.teller;
  const right = Object.entries(s.votes).filter(([, c]) => c === s.tellCard).map(([p]) => +p);
  const others = s.n - 1;
  const gains = Array(s.n).fill(0);
  if (right.length === 0 || right.length === others) {
    for (let p = 0; p < s.n; p++) if (p !== T) gains[p] += 2;
  } else {
    gains[T] += 3; right.forEach(p => (gains[p] += 3));
  }
  Object.entries(s.votes).forEach(([, c]) => { const o = s.owners[c]; if (o !== T) gains[o] += 1; });
  gains.forEach((g, p) => (s.scores[p] += g));
  s.last = { teller: T, clue: s.clue, tellCard: s.tellCard, table: s.table, owners: s.owners, votes: s.votes, gains };
  const need = s.n - 1;
  if (s.scores.some(x => x >= 30) || s.deck.length < s.n) {
    s.over = true;
    const m = Math.max(...s.scores);
    s.winners = s.scores.map((x, p) => (x === m ? p : -1)).filter(p => p >= 0);
    return;
  }
  void need;
  dealUp(s);
  s.teller = (T + 1) % s.n; s.turn = s.teller;
  s.phase = 'tell'; s.clue = ''; s.tellCard = null; s.subs = {}; s.table = []; s.owners = {}; s.votes = {};
}

const G = {
  id: 'dream',
  name: '꿈의 그림',
  tagline: '그림 한 장에 힌트 한 마디. 너무 쉬워도, 너무 어려워도 안 된다',
  players: [3, 8],
  rules: [
    '각자 그림 카드 6장을 받는다. 이번 차례의 이야기꾼은 카드 1장을 몰래 고르고 힌트(단어·문장·감정 무엇이든)를 말한다.',
    '나머지 사람은 자기 카드 중 그 힌트에 어울리는 1장을 몰래 낸다. 카드를 섞어 공개하고, 이야기꾼의 카드가 무엇인지 투표한다(내 카드엔 투표 불가).',
    '모두 맞히거나 아무도 못 맞히면 이야기꾼 0점, 나머지 2점. 그 외에는 이야기꾼과 맞힌 사람이 3점.',
    '내가 낸 카드에 다른 사람이 투표하면 1표당 1점. 30점에 먼저 닿거나 카드가 떨어지면 끝.',
  ],
  setup(n) {
    const deck = shuffle([...Array(96).keys()]);
    const s = { n, deck, hands: Array.from({ length: n }, () => []), scores: Array(n).fill(0), teller: 0, turn: 0, phase: 'tell', clue: '', tellCard: null, subs: {}, table: [], owners: {}, votes: {}, last: null, over: false, winners: null };
    dealUp(s);
    return s;
  },
  waiting(s) {
    if (s.over) return [];
    if (s.phase === 'tell') return [s.teller];
    const others = [...Array(s.n).keys()].filter(p => p !== s.teller);
    if (s.phase === 'submit') return others.filter(p => !(p in s.subs));
    if (s.phase === 'vote') return others.filter(p => !(p in s.votes));
    return [];
  },
  act(s0, seat, a) {
    if (!G.waiting(s0).includes(seat)) throw new Error('지금은 내 차례가 아님');
    const s = clone(s0);
    if (s.phase === 'tell') {
      const clue = String(a.clue || '').trim().slice(0, 40);
      if (a.type !== 'tell' || !s.hands[seat].includes(a.card) || !clue) throw new Error('카드와 힌트를 모두 정해야 함');
      s.tellCard = a.card; s.clue = clue;
      s.hands[seat] = s.hands[seat].filter(c => c !== a.card);
      s.subs = {}; s.phase = 'submit';
      return s;
    }
    if (s.phase === 'submit') {
      if (a.type !== 'submit' || !s.hands[seat].includes(a.card)) throw new Error('내 카드 중 1장을 골라야 함');
      s.subs[seat] = a.card;
      s.hands[seat] = s.hands[seat].filter(c => c !== a.card);
      if (G.waiting(s).length === 0) {
        s.owners = { [s.tellCard]: s.teller };
        Object.entries(s.subs).forEach(([p, c]) => (s.owners[c] = +p));
        s.table = shuffle(Object.keys(s.owners).map(Number));
        s.votes = {}; s.phase = 'vote';
      }
      return s;
    }
    if (s.phase === 'vote') {
      if (a.type !== 'vote' || !s.table.includes(a.card) || s.owners[a.card] === seat) throw new Error('내 카드가 아닌 카드에 투표해야 함');
      s.votes[seat] = a.card;
      if (G.waiting(s).length === 0) score(s);
      return s;
    }
    throw new Error('알 수 없는 단계');
  },
  bot(s, seat) {
    if (s.phase === 'tell') {
      const c = pick(s.hands[seat]);
      const k = keywords(c);
      return { type: 'tell', card: c, clue: Math.random() < 0.5 ? k[0] : `${k[2]}의 ${k[0]}` };
    }
    if (s.phase === 'submit') {
      const m = s.hands[seat].filter(c => match(c, s.clue));
      return { type: 'submit', card: m.length ? pick(m) : pick(s.hands[seat]) };
    }
    if (s.phase === 'vote') {
      const opts = s.table.filter(c => s.owners[c] !== seat);
      const m = opts.filter(c => match(c, s.clue));
      return { type: 'vote', card: m.length ? pick(m) : pick(opts) };
    }
    return null;
  },
  score: (s, p) => `${s.scores[p]}점${!s.over && s.teller === p ? ' · 이야기꾼' : ''}`,
  summary: s => s.scores.map(x => x + '점').join(' : '),
};
export default G;
