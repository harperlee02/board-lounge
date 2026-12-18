'use client';
import { useEffect, useMemo, useState } from 'react';
import { CARDS, W, H, START, GOALS, TOOLS, rot, canPlace } from '@/lib/games/mine.js';

// 길 타일 그림: 열린 방향으로 통로를 그린다
export function Tile({ m, dead, small }) {
  const segs = [[1, 50, 0, 50, 50], [2, 100, 50, 50, 50], [4, 50, 100, 50, 50], [8, 0, 50, 50, 50]];
  return (
    <svg viewBox="0 0 100 100" className={`tile${small ? ' sm' : ''}`} aria-hidden="true">
      <rect width="100" height="100" rx="8" fill="#6b4a2b" />
      {segs.filter(([b]) => m & b).map(([b, x1, y1, x2, y2]) => {
        const dx = x2 - x1, dy = y2 - y1;
        const ex = dead ? x1 + dx * 0.55 : x2, ey = dead ? y1 + dy * 0.55 : y2;
        return <line key={b} x1={x1} y1={y1} x2={ex} y2={ey} stroke="#e9d3a6" strokeWidth="26" strokeLinecap={dead ? 'round' : 'butt'} />;
      })}
      {!dead && m ? <circle cx="50" cy="50" r="13" fill="#e9d3a6" /> : null}
      {dead && <circle cx="50" cy="50" r="10" fill="#2a1a0e" />}
    </svg>
  );
}

function CardFace({ id, rotated }) {
  const c = CARDS[id];
  if (c.kind === 'path') return <Tile m={rotated ? rot(c.m) : c.m} dead={c.dead} small />;
  const t = { break: `${TOOLS[c.tool]} 고장`, fix: `${(c.tools || []).map(x => TOOLS[x]).join('/')} 수리`, map: '지도', rock: '낙석' }[c.kind];
  return <span className={`mcard k-${c.kind}`}>{t}</span>;
}

export default function Mine({ s, me, act, names, myTurn }) {
  const [sel, setSel] = useState(null);
  const [rotd, setRotd] = useState(false);
  useEffect(() => { setSel(null); setRotd(false); }, [s.turn, s.hands]);
  const card = sel ? CARDS[sel] : null;
  const hand = me >= 0 ? s.hands[me] : [];
  const others = [...Array(s.n).keys()].filter(p => p !== me);
  const legal = useMemo(() => {
    const set = new Set();
    if (!card || card.kind !== 'path' || !myTurn || s.broken[me].length) return set;
    const m = rotd ? rot(card.m) : card.m;
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (canPlace(s.grid, x, y, m)) set.add(`${x},${y}`);
    return set;
  }, [card, rotd, s.grid, myTurn, me, s.broken]);

  const clickCell = (x, y) => {
    if (!myTurn || !card) return;
    const k = `${x},${y}`;
    if (card.kind === 'path' && legal.has(k)) act({ type: 'play', card: sel, x, y, rot: rotd });
    if (card.kind === 'rock' && s.grid[k] && !s.grid[k].start && !s.grid[k].goal) act({ type: 'play', card: sel, x, y });
  };

  return (
    <div className="mn">
      {me >= 0 && (
        <div className={`av-role ${s.roles[me] === 'sab' ? 'evil' : 'good'}`}>
          <small>내 역할 (나만 보여)</small>
          <b>{s.roles[me] === 'sab' ? '방해꾼' : '광부'}</b>
          <span>{s.roles[me] === 'sab' ? '금맥까지 길이 이어지지 않게 몰래 막아.' : '동료 광부와 함께 금맥까지 길을 이어.'}</span>
          {Object.keys(s.peeks[me]).length > 0 && <span className="av-know">지도로 본 것: {Object.entries(s.peeks[me]).map(([i, v]) => `${+i + 1}번 ${v === 'gold' ? '금!' : '돌'}`).join(', ')}</span>}
        </div>
      )}

      <div className="mn-board" style={{ gridTemplateColumns: `repeat(${W}, minmax(0, 1fr))` }}>
        {Array.from({ length: W * H }, (_, i) => {
          const x = i % W, y = Math.floor(i / W), k = `${x},${y}`;
          const t = s.grid[k];
          const gi = GOALS.findIndex(g => g.x === x && g.y === y);
          const rockable = card?.kind === 'rock' && t && !t.start && !t.goal;
          return (
            <button key={k} className={`cell${legal.has(k) ? ' legal' : ''}${rockable ? ' rock' : ''}`} onClick={() => clickCell(x, y)}
              disabled={!(legal.has(k) || rockable)} aria-label={`${x + 1}열 ${y + 1}행`}>
              {t?.start && <span className="mn-start">출발</span>}
              {gi >= 0 && (t.hidden ? <span className="mn-goal">{gi + 1}<small>?</small></span> : <span className={`mn-goal open${gi === s.gold ? ' gold' : ''}`}>{gi === s.gold ? '금' : '돌'}</span>)}
              {t && !t.start && !t.goal && <Tile m={t.m} dead={t.dead} />}
            </button>
          );
        })}
      </div>

      {s.last && <p className="muted center">{names[s.last.by]}: {s.last.text}{s.last.target != null ? names[s.last.target] : ''} · 더미 {s.deck.length}장</p>}

      {me >= 0 && (
        <div className="mn-hand">
          {hand.map(id => (
            <button key={id} className={`mn-card${sel === id ? ' sel' : ''}`} onClick={() => { setSel(sel === id ? null : id); setRotd(false); }} disabled={!myTurn}>
              <CardFace id={id} rotated={sel === id && rotd} />
            </button>
          ))}
        </div>
      )}

      {myTurn && card && (
        <div className="row">
          {card.kind === 'path' && <>
            <button className="btn ghost" onClick={() => setRotd(r => !r)}>180도 돌리기</button>
            <span className="muted">{s.broken[me].length ? '도구가 고장 나서 길을 놓을 수 없어' : legal.size ? '금색 칸에 놓을 수 있어' : '놓을 수 있는 칸이 없어'}</span>
          </>}
          {card.kind === 'break' && others.filter(p => !s.broken[p].includes(card.tool)).map(p => <button key={p} className="btn ghost" onClick={() => act({ type: 'play', card: sel, target: p })}>{names[p]}</button>)}
          {card.kind === 'fix' && [me, ...others].filter(p => card.tools.some(t => s.broken[p].includes(t))).map(p => <button key={p} className="btn ghost" onClick={() => act({ type: 'play', card: sel, target: p })}>{p === me ? '나' : names[p]} 고치기</button>)}
          {card.kind === 'map' && [0, 1, 2].filter(i => !s.revealed[i]).map(i => <button key={i} className="btn ghost" onClick={() => act({ type: 'play', card: sel, goal: i })}>{i + 1}번 확인</button>)}
          {card.kind === 'rock' && <span className="muted">없앨 길 카드를 판에서 눌러</span>}
          <button className="btn ghost" onClick={() => act({ type: 'discard', card: sel })}>이 카드 버리기</button>
        </div>
      )}
      {myTurn && !card && <p className="muted center">손에서 카드를 골라</p>}
    </div>
  );
}
