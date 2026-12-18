'use client';
import { SIZE } from '@/lib/games/omok.js';

const L = '#3b2a17';
function lines(r, c) {
  const h = c === 0 ? 'right center / 50% 1.5px' : c === SIZE - 1 ? 'left center / 50% 1.5px' : 'center / 100% 1.5px';
  const v = r === 0 ? 'center bottom / 1.5px 50%' : r === SIZE - 1 ? 'center top / 1.5px 50%' : 'center / 1.5px 100%';
  return `linear-gradient(${L},${L}) ${h} no-repeat, linear-gradient(${L},${L}) ${v} no-repeat`;
}
const STAR = new Set([3 * SIZE + 3, 3 * SIZE + 11, 7 * SIZE + 7, 11 * SIZE + 3, 11 * SIZE + 11]);

export default function Omok({ s, me, act }) {
  const mine = !s.over && s.turn === me;
  return (
    <div className="om-board" aria-label="오목판">
      {s.board.map((v, i) => {
        const r = Math.floor(i / SIZE), c = i % SIZE;
        return (
          <button key={i} className={`om-cell${mine && v === null ? ' can' : ''}`} style={{ background: lines(r, c) }}
            disabled={!mine || v !== null} onClick={() => act({ i })}
            aria-label={`${r + 1}행 ${c + 1}열${v === null ? '' : v ? ' 백' : ' 흑'}`}>
            {STAR.has(i) && v === null && <span className="star" />}
            {v !== null && <span className={`stone d${v}${s.last === i ? ' last' : ''}`} />}
          </button>
        );
      })}
    </div>
  );
}
