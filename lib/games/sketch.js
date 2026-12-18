// 그림 이어 그리기 (텔레스트레이션 방식, 3~8인, 사람끼리만)
import { shuffle, clone } from './util.js';

export const WORDS = ['고양이', '우주비행사', '피자', '눈사람', '롤러코스터', '해적', '공룡', '아이스크림', '소방관', '무지개', '로봇', '캠핑',
  '거북이', '마법사', '스케이트보드', '라면', '등대', '외계인', '서핑', '벚꽃', '유령', '비행기', '도서관', '팝콘', '펭귄', '피아노', '선인장',
  '축구', '지하철', '드래곤', '케이크', '해바라기', '낚시', '토끼', '헬리콥터', '바나나', '닌자', '화산', '컵라면', '자전거', '문어', '눈싸움',
  '편의점', '불꽃놀이', '기린', '배드민턴', '치킨', '노래방', '고래', '시험공부', '산타', '햄버거', '사자', '우산', '병원', '택배', '양치질', '수영장'];
export const SIZE = 200;
export const MAX_POINTS = 600;

// 단계 k에서 p가 맡는 그림책 번호
export const bookFor = (s, p, k) => (p - (k - 1) + s.n * 10) % s.n;
export const stepKind = k => (k % 2 === 1 ? 'draw' : 'guess');

function validStrokes(st) {
  if (!Array.isArray(st) || st.length > 300) return false;
  let pts = 0;
  for (const x of st) {
    if (!x || !Array.isArray(x.p) || x.p.length % 2 || typeof x.c !== 'string' || x.c.length > 9) return false;
    if (x.p.some(v => !Number.isInteger(v) || v < 0 || v > SIZE)) return false;
    pts += x.p.length / 2;
  }
  return pts <= MAX_POINTS;
}

const G = {
  id: 'sketch',
  name: '그림 이어 그리기',
  tagline: '그림 → 추측 → 그림. 전달될수록 엉뚱해지는 단어 릴레이',
  players: [3, 8],
  noBots: true,
  rules: [
    '각자 제시어가 적힌 그림책을 받는다. 첫 단계에서 모두 동시에 자기 제시어를 그린다.',
    '그림책은 한 칸씩 옆으로 넘어간다. 받은 그림이 무엇인지 글로 추측하고, 다음 사람은 그 추측을 다시 그린다.',
    '모두가 모든 그림책을 한 번씩 거치면 끝. 처음 단어가 어떻게 변했는지 함께 펼쳐 본다.',
    '점수는 없다. 제일 웃긴 그림책을 같이 골라보자. 봇 없이 사람 3명 이상이 필요해.',
  ],
  setup(n) {
    const words = shuffle(WORDS).slice(0, n);
    return { n, books: words.map((w, b) => [{ kind: 'word', by: b, text: w }]), step: 1, subs: [], over: false, winners: null, turn: 0 };
  },
  waiting(s) {
    if (s.over) return [];
    return [...Array(s.n).keys()].filter(p => !s.subs.includes(p));
  },
  act(s0, seat, a) {
    if (!G.waiting(s0).includes(seat)) throw new Error('이번 단계는 이미 제출함');
    const s = clone(s0);
    const kind = stepKind(s.step);
    const b = bookFor(s, seat, s.step);
    if (kind === 'draw') {
      if (a.type !== 'draw' || !validStrokes(a.strokes) || !a.strokes.length) throw new Error('그림을 그려야 함 (너무 길면 지우고 다시)');
      s.books[b][s.step] = { kind: 'draw', by: seat, strokes: a.strokes };
    } else {
      const text = String(a.text || '').trim().slice(0, 30);
      if (a.type !== 'guess' || !text) throw new Error('추측을 적어야 함');
      s.books[b][s.step] = { kind: 'guess', by: seat, text };
    }
    s.subs.push(seat);
    if (s.subs.length === s.n) {
      s.subs = [];
      s.step++;
      if (s.step > s.n) { s.over = true; s.winners = [...Array(s.n).keys()]; }
    }
    return s;
  },
  bot() { return null; },
  score: (s, p) => (s.over ? '완성' : s.subs.includes(p) ? '제출 완료' : stepKind(s.step) === 'draw' ? '그리는 중' : '추측 중'),
  summary: () => '그림책을 펼쳐 처음 단어가 어떻게 변했는지 확인해 봐',
};
export default G;
