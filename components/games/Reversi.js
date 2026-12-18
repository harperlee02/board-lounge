'use client';
import { legal } from '@/lib/games/reversi.js';

export default function Reversi({ s, me, act }) {
  const mine = !s.over && s.turn === me;
  const moves = new Set(mine ? legal(s.board, me) : []);
  return (
    <div className="rv-board" aria-label="리버시 판">
      {s.board.map((v, i) => (
        <button key={i} className="rv-cell" disabled={!moves.has(i)} onClick={() => act({ i })}
          aria-label={`${Math.floor(i / 8) + 1}행 ${(i % 8) + 1}열${v === null ? '' : v ? ' 백' : ' 흑'}`}>
          {v !== null && <span className={`disc d${v}${s.flipped?.includes(i) ? ' flip' : ''}${s.last === i ? ' last' : ''}`} />}
          {moves.has(i) && <span className="hint-dot" />}
        </button>
      ))}
    </div>
  );
}
