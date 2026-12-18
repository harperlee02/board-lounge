// 원탁의 배신자 (아발론·레지스탕스 방식, 5~10인)
import { shuffle, clone, pick } from './util.js';

export const ROLE = {
  seer: { name: '예언자', side: 'good', desc: '배신자가 누구인지 안다. 끝에 정체가 들키면 진다.' },
  knight: { name: '기사', side: 'good', desc: '아무것도 모른다. 원정을 성공시켜라.' },
  hunter: { name: '추적자', side: 'evil', desc: '배신자. 동료를 안다. 끝에 예언자를 찾아내면 역전승.' },
  spy: { name: '첩자', side: 'evil', desc: '배신자. 동료를 안다. 원정을 몰래 실패시켜라.' },
};
export const SIZES = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5] };
const EVIL = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
export const failsNeeded = (n, q) => (q === 3 && n >= 7 ? 2 : 1);
export const isEvil = r => ROLE[r].side === 'evil';

// p가 알고 있는 배신자 목록
export function knownEvil(s, p) {
  const r = s.roles[p];
  if (r === 'seer' || isEvil(r)) return s.roles.map((x, i) => (isEvil(x) && i !== p ? i : -1)).filter(i => i >= 0);
  return [];
}

function finish(s, side) {
  s.over = true; s.winSide = side; s.phase = 'done';
  s.winners = s.roles.map((r, i) => ((ROLE[r].side === side) ? i : -1)).filter(i => i >= 0);
}

const G = {
  id: 'avalon',
  name: '원탁의 배신자',
  tagline: '원정대 속 숨은 배신자를 찾아라. 5~10명이 하는 정체 숨기기 게임',
  players: [5, 10],
  rules: [
    '모두 비밀 역할을 받는다. 선한 편(예언자·기사)과 배신자 편(추적자·첩자)이 있고, 배신자는 서로를 안다. 예언자는 배신자가 누군지 안다.',
    '대장이 원정대원을 고르면 전원이 동시에 찬성·반대 투표한다. 과반이 찬성해야 출발하고, 아니면 대장이 넘어간다. 5번 연속 부결되면 배신자 편 승리.',
    '원정대원은 몰래 성공·실패 카드를 낸다. 선한 편은 성공만 낼 수 있다. 실패가 1장이라도 나오면 원정 실패(7인 이상 네 번째 원정은 2장 필요).',
    '원정 3번이 먼저 실패하면 배신자 편 승리. 3번 성공하면, 마지막으로 추적자가 예언자를 지목한다. 맞히면 배신자 편의 역전승.',
  ],
  setup(n) {
    const roles = shuffle(['seer', 'hunter', ...Array(EVIL[n] - 1).fill('spy'), ...Array(n - EVIL[n] - 1).fill('knight')]);
    return {
      n, roles, leader: Math.floor(Math.random() * n), quest: 0, results: [], rejects: 0, phase: 'team',
      team: [], votes: {}, cards: {}, history: [], over: false, winners: null, winSide: null, turn: 0,
    };
  },
  waiting(s) {
    if (s.over) return [];
    if (s.phase === 'team') return [s.leader];
    if (s.phase === 'vote') return [...Array(s.n).keys()].filter(p => !(p in s.votes));
    if (s.phase === 'quest') return s.team.filter(p => !(p in s.cards));
    if (s.phase === 'assassin') return [s.roles.indexOf('hunter')];
    return [];
  },
  act(s0, seat, a) {
    if (!G.waiting(s0).includes(seat)) throw new Error('지금은 내 차례가 아님');
    const s = clone(s0);
    if (s.phase === 'team') {
      const t = [...new Set(a.team || [])];
      if (a.type !== 'team' || t.length !== SIZES[s.n][s.quest] || t.some(p => p < 0 || p >= s.n)) throw new Error(`원정대 ${SIZES[s.n][s.quest]}명을 골라야 함`);
      s.team = t; s.votes = {}; s.phase = 'vote';
      return s;
    }
    if (s.phase === 'vote') {
      if (a.type !== 'vote') throw new Error('투표해야 함');
      s.votes[seat] = !!a.yes;
      if (Object.keys(s.votes).length === s.n) {
        const yes = Object.values(s.votes).filter(Boolean).length;
        const ok = yes * 2 > s.n;
        s.history.push({ quest: s.quest, leader: s.leader, team: s.team, votes: s.votes, ok });
        s.leader = (s.leader + 1) % s.n; s.turn = s.leader;
        if (ok) { s.phase = 'quest'; s.cards = {}; s.rejects = 0; }
        else {
          s.rejects++;
          if (s.rejects >= 5) finish(s, 'evil');
          else { s.phase = 'team'; s.team = []; }
        }
      }
      return s;
    }
    if (s.phase === 'quest') {
      if (a.type !== 'quest') throw new Error('카드를 내야 함');
      if (!a.success && !isEvil(s.roles[seat])) throw new Error('선한 편은 성공만 낼 수 있음');
      s.cards[seat] = !!a.success;
      if (Object.keys(s.cards).length === s.team.length) {
        const fails = Object.values(s.cards).filter(x => !x).length;
        const ok = fails < failsNeeded(s.n, s.quest);
        s.results.push({ ok, fails, team: s.team });
        s.quest++; s.team = []; s.cards = {};
        const good = s.results.filter(r => r.ok).length, bad = s.results.length - good;
        if (bad >= 3) finish(s, 'evil');
        else if (good >= 3) s.phase = 'assassin';
        else s.phase = 'team';
      }
      return s;
    }
    if (s.phase === 'assassin') {
      if (a.type !== 'accuse' || a.target == null || isEvil(s.roles[a.target])) throw new Error('선한 편 한 명을 지목해야 함');
      s.accused = a.target;
      finish(s, s.roles[a.target] === 'seer' ? 'evil' : 'good');
      return s;
    }
    throw new Error('알 수 없는 단계');
  },
  bot(s, seat) {
    const me = s.roles[seat];
    const evil = isEvil(me);
    const known = new Set(knownEvil(s, seat));
    const others = [...Array(s.n).keys()].filter(p => p !== seat);
    // 실패한 원정의 멤버일수록 의심 (나는 내가 결백한 걸 안다)
    const susp = Array(s.n).fill(0);
    s.results.forEach(r => {
      const pool = r.team.filter(p => p !== seat);
      if (!pool.length) return;
      if (!r.ok) pool.forEach(p => (susp[p] += r.fails / pool.length));
      else pool.forEach(p => (susp[p] -= 0.15));
    });
    // 실패한 원정을 찬성한 사람도 조금 의심
    s.history.filter(h => h.ok).forEach((h, i) => {
      const res = s.results[s.history.filter(x => x.ok).indexOf(h)];
      if (res && !res.ok) Object.entries(h.votes).forEach(([p, v]) => { if (v && +p !== seat && !h.team.includes(+p)) susp[+p] += 0.15; });
      void i;
    });
    known.forEach(p => (susp[p] += 5));
    if (s.phase === 'team') {
      const size = SIZES[s.n][s.quest];
      if (evil) {
        const pool = shuffle(others.filter(p => !known.has(p))).sort((a, b) => susp[a] - susp[b]);
        const lead = Math.random() < 0.8 ? [seat] : [];
        return { type: 'team', team: [...lead, ...pool.slice(0, size - lead.length)] };
      }
      const pool = shuffle(others).sort((a, b) => susp[a] - susp[b]);
      return { type: 'team', team: [seat, ...pool.slice(0, size - 1)] };
    }
    if (s.phase === 'vote') {
      if (s.rejects >= 4) return { type: 'vote', yes: !evil || s.team.some(p => isEvil(s.roles[p])) };
      if (evil) return { type: 'vote', yes: s.team.some(p => isEvil(s.roles[p])) || Math.random() < 0.45 };
      const risky = s.team.some(p => p !== seat && susp[p] >= 0.45);
      if (me === 'seer') {
        const bad = s.team.some(p => known.has(p));
        return { type: 'vote', yes: bad ? Math.random() < 0.3 : Math.random() < 0.85 };
      }
      if (risky) return { type: 'vote', yes: s.rejects >= 3 && Math.random() < 0.4 };
      if (s.team.includes(seat)) return { type: 'vote', yes: true };
      return { type: 'vote', yes: s.quest === 0 ? Math.random() < 0.7 : s.rejects >= 2 || Math.random() < 0.35 };
    }
    if (s.phase === 'quest') {
      if (!evil) return { type: 'quest', success: true };
      const evilOnTeam = s.team.filter(p => isEvil(s.roles[p]));
      const shouldFail = evilOnTeam[0] === seat || failsNeeded(s.n, s.quest) > 1;
      // 신뢰를 쌓으려고 첫 원정에서는 성공을 내기도 한다
      const bluff = s.quest === 0 ? 0.45 : 0.25;
      return { type: 'quest', success: shouldFail ? Math.random() < bluff : true };
    }
    if (s.phase === 'assassin') {
      const goods = others.filter(p => !isEvil(s.roles[p]));
      const evilTeam = h => h.team.some(x => isEvil(s.roles[x]));
      const score = p => s.history.filter(h => evilTeam(h) && h.votes[p] === false).length
        - s.history.filter(h => !evilTeam(h) && h.votes[p] === false).length + Math.random() * 3;
      return { type: 'accuse', target: goods.sort((a, b) => score(b) - score(a))[0] ?? pick(goods) };
    }
    return null;
  },
  score: (s, p) => (s.over ? ROLE[s.roles[p]].name : s.phase === 'team' && s.leader === p ? '대장' : s.team.includes(p) ? '원정대' : ''),
  summary: s => (s.winSide === 'good' ? '선한 편 승리' : '배신자 편 승리') + (s.accused != null ? ` · 추적자가 지목: ${s.roles[s.accused] === 'seer' ? '예언자 적중' : '빗나감'}` : ''),
};
export default G;
