// 요트 다이스 (2~4인). 주사위 5개, 한 턴에 최대 3번 굴림, 12칸 점수표
export const CATS = [
  ['ones', '1'], ['twos', '2'], ['threes', '3'], ['fours', '4'], ['fives', '5'], ['sixes', '6'],
  ['choice', '초이스'], ['four', '포 카인드'], ['full', '풀 하우스'],
  ['small', '스몰 스트레이트'], ['large', '라지 스트레이트'], ['yacht', '요트'],
];
const UPPER = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
const BASE = { ones: 2, twos: 5, threes: 8, fours: 11, fives: 14, sixes: 17, choice: 21, four: 10, full: 12, small: 9, large: 10, yacht: 8 };

const sum = d => d.reduce((a, b) => a + b, 0);
function counts(d) { const c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(x => c[x]++); return c; }
function hasRun(d, len) {
  const u = new Set(d);
  for (let s = 1; s + len - 1 <= 6; s++) {
    let ok = true;
    for (let k = s; k < s + len; k++) if (!u.has(k)) { ok = false; break; }
    if (ok) return true;
  }
  return false;
}

export function scoreFor(cat, d) {
  const c = counts(d);
  const ui = UPPER.indexOf(cat);
  if (ui >= 0) return c[ui + 1] * (ui + 1);
  if (cat === 'choice') return sum(d);
  if (cat === 'four') return c.some(x => x >= 4) ? sum(d) : 0;
  if (cat === 'full') { const s = c.filter(x => x).sort().join(); return s === '2,3' ? sum(d) : 0; }
  if (cat === 'small') return hasRun(d, 4) ? 15 : 0;
  if (cat === 'large') return hasRun(d, 5) ? 30 : 0;
  if (cat === 'yacht') return c.some(x => x === 5) ? 50 : 0;
  return 0;
}

export function upper(sheet) { return UPPER.reduce((a, k) => a + (sheet[k] ?? 0), 0); }
export function total(sheet) {
  const u = upper(sheet);
  return CATS.reduce((a, [k]) => a + (sheet[k] ?? 0), 0) + (u >= 63 ? 35 : 0);
}

const roll = () => 1 + Math.floor(Math.random() * 6);

export default {
  id: 'yacht',
  name: '요트 다이스',
  tagline: '주사위 다섯 개로 족보를 맞춰 최고 점수를 노린다',
  players: [1, 4],
  rules: [
    '내 차례에 주사위 5개를 최대 3번까지 굴린다. 남길 주사위를 눌러 고정한 채로 다시 굴릴 수 있다.',
    '굴린 뒤에는 점수표의 빈 칸 하나에 반드시 점수를 적는다. 맞지 않으면 0점으로 적어야 한다.',
    '1~6 칸 합계가 63점 이상이면 보너스 35점.',
    '포 카인드·풀 하우스는 주사위 합, 스몰 스트레이트 15점, 라지 스트레이트 30점, 요트 50점.',
    '모두 12칸을 채우면 끝. 총점이 가장 높은 사람이 승리.',
  ],
  setup(n) {
    return {
      n, turn: 0, over: false, winners: null,
      dice: [1, 1, 1, 1, 1], held: [false, false, false, false, false], rolls: 0,
      sheets: Array.from({ length: n }, () => ({})), last: null,
    };
  },
  act(s, seat, a) {
    if (s.over || seat !== s.turn) throw new Error('차례가 아님');
    if (a.type === 'roll') {
      if (s.rolls >= 3) throw new Error('굴림 횟수 초과');
      const held = s.rolls === 0 ? [false, false, false, false, false] : (a.held || s.held);
      return { ...s, held, dice: s.dice.map((v, k) => (held[k] ? v : roll())), rolls: s.rolls + 1 };
    }
    if (a.type === 'score') {
      if (!s.rolls) throw new Error('먼저 굴려야 함');
      if (!CATS.some(([k]) => k === a.cat) || s.sheets[seat][a.cat] != null) throw new Error('칸 불가');
      const sheets = s.sheets.map((sh, k) => (k === seat ? { ...sh, [a.cat]: scoreFor(a.cat, s.dice) } : sh));
      const n = { ...s, sheets, rolls: 0, held: [false, false, false, false, false], last: { seat, cat: a.cat, pts: scoreFor(a.cat, s.dice) } };
      n.turn = (seat + 1) % s.n;
      if (sheets.every(sh => CATS.every(([k]) => sh[k] != null))) {
        n.over = true;
        const t = sheets.map(total), m = Math.max(...t);
        n.winners = t.map((v, k) => (v === m ? k : -1)).filter(k => k >= 0);
      }
      return n;
    }
    throw new Error('알 수 없는 행동');
  },
  bot(s, seat) {
    const sh = s.sheets[seat];
    const open = CATS.map(([k]) => k).filter(k => sh[k] == null);
    const bestCat = () => {
      let b = open[0], bs = -1e9;
      for (const k of open) { const v = scoreFor(k, s.dice) - BASE[k]; if (v > bs) { bs = v; b = k; } }
      return [b, bs];
    };
    if (s.rolls === 0) return { type: 'roll' };
    if (s.rolls < 3) {
      const [k, gain] = bestCat();
      const strong = ['yacht', 'large', 'full', 'small'].includes(k) && scoreFor(k, s.dice) > 0;
      if (!(strong && gain > 5)) {
        const c = counts(s.dice);
        let held;
        const runWanted = (open.includes('large') || open.includes('small')) && new Set(s.dice).size >= 4;
        if (runWanted) {
          const seen = new Set();
          held = s.dice.map(v => { if (seen.has(v)) return false; seen.add(v); return true; });
        } else {
          let best = 6;
          for (let v = 6; v >= 1; v--) if (c[v] > c[best]) best = v;
          held = s.dice.map(v => v === best);
        }
        return { type: 'roll', held };
      }
    }
    return { type: 'score', cat: bestCat()[0] };
  },
  score: (s, p) => total(s.sheets[p]),
  summary: s => s.sheets.map(total).join(' : '),
};
