import coda from './coda.js';
import reversi from './reversi.js';
import omok from './omok.js';
import rummi from './rummi.js';
import yacht from './yacht.js';
import coup from './coup.js';
import liar from './liar.js';
import gems from './gems.js';
import avalon from './avalon.js';
import clue from './clue.js';
import mine from './mine.js';
import dream from './dream.js';
import sketch from './sketch.js';

export const LIST = [avalon, coup, coda, clue, mine, liar, gems, rummi, dream, sketch, yacht, reversi, omok];
export const GAMES = Object.fromEntries(LIST.map(g => [g.id, g]));
export const CATEGORIES = [
  { title: '심리전·정체 숨기기', ids: ['avalon', 'coup', 'mine', 'liar'] },
  { title: '추리', ids: ['coda', 'clue'] },
  { title: '전략·수집', ids: ['gems', 'rummi', 'yacht'] },
  { title: '파티·그림', ids: ['dream', 'sketch'] },
  { title: '고전 2인 대결', ids: ['reversi', 'omok'] },
];
// 지금 누가 행동해야 하는지 (동시에 여러 명일 수 있음)
export const waitingOf = (G, s) => (!s || s.over ? [] : G.waiting ? G.waiting(s) : [s.turn]);
