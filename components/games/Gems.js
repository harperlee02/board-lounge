'use client';
import { useEffect, useState } from 'react';
import { CARDS, NOBLES, COLORS, CNAME, payFor } from '@/lib/games/gems.js';

const Gem = ({ c, n, onClick, sel, dim }) => (
  <button className={`gem g-${c}${sel ? ' sel' : ''}${dim ? ' dim' : ''}`} onClick={onClick} disabled={!onClick} aria-label={`${CNAME[c]} ${n ?? ''}`}>
    <i />{n != null && <b>{n}</b>}
  </button>
);

export function GemCard({ id, onClick, sel, can }) {
  const c = CARDS[id];
  return (
    <button className={`gcard t${c.tier} b-${c.bonus}${sel ? ' sel' : ''}${can ? ' can' : ''}`} onClick={onClick} disabled={!onClick} aria-label={`${CNAME[c.bonus]} 카드 ${c.pts}점`}>
      <div className="gc-top"><b>{c.pts || ''}</b><i className={`gm g-${c.bonus}`} /></div>
      <div className="gc-cost">{COLORS.filter(x => c.cost[x]).map(x => <span key={x} className={`cost g-${x}`}>{c.cost[x]}</span>)}</div>
    </button>
  );
}

export default function Gems({ s, me, act, names, myTurn }) {
  const [pick, setPick] = useState([]);
  const [card, setCard] = useState(null);
  useEffect(() => { setPick([]); setCard(null); }, [s.turn, s.over]);
  const pl = me >= 0 ? s.players[me] : null;
  const held = pl ? Object.values(pl.gems).reduce((a, b) => a + b, 0) : 0;
  const togg = c => setPick(p => (p.includes(c) ? p.filter(x => x !== c) : p.length < 3 ? [...p, c] : p));
  const canBuy = id => pl && payFor(pl, CARDS[id]);

  return (
    <div className="gm-wrap">
      <div className="gm-nobles">
        {s.nobles.map(id => { const n = NOBLES.find(x => x.id === id); return (
          <div key={id} className="noble"><b>3</b><div>{COLORS.filter(c => n.req[c]).map(c => <span key={c} className={`cost g-${c}`}>{n.req[c]}</span>)}</div></div>
        ); })}
      </div>

      <div className="gm-market">
        {[2, 1, 0].map(t => (
          <div key={t} className="gm-row">
            <button className={`deck t${t + 1}`} disabled={!myTurn || !s.decks[t].length || pl.reserved.length >= 3} onClick={() => act({ type: 'reserve', tier: t + 1 })} aria-label={`${t + 1}단계 더미 예약`}>
              <b>{['Ⅰ', 'Ⅱ', 'Ⅲ'][t]}</b><small>{s.decks[t].length}장</small>
            </button>
            {s.market[t].map((id, i) => (id ? <GemCard key={id} id={id} sel={card === id} can={myTurn && canBuy(id)} onClick={myTurn ? () => setCard(card === id ? null : id) : null} /> : <div key={i} className="gcard empty" />))}
          </div>
        ))}
      </div>

      <div className="gm-bank">
        {[...COLORS, 'o'].map(c => (
          <Gem key={c} c={c} n={s.bank[c]} sel={pick.includes(c)} dim={!s.bank[c]}
            onClick={myTurn && c !== 'o' && s.bank[c] > 0 ? () => togg(c) : null} />
        ))}
      </div>

      {myTurn && (
        <div className="row">
          {card && <>
            <button className="btn" disabled={!canBuy(card)} onClick={() => act({ type: 'buy', id: card })}>이 카드 사기</button>
            {!pl.reserved.includes(card) && <button className="btn ghost" disabled={pl.reserved.length >= 3} onClick={() => act({ type: 'reserve', id: card })}>예약 (+황금)</button>}
          </>}
          {!card && <>
            <button className="btn" disabled={pick.length !== Math.min(3, COLORS.filter(c => s.bank[c] > 0).length) || held + pick.length > 10}
              onClick={() => act({ type: 'take', colors: pick })}>보석 {pick.length}개 가져오기</button>
            <button className="btn ghost" disabled={pick.length !== 1 || s.bank[pick[0]] < 4 || held + 2 > 10} onClick={() => act({ type: 'take2', color: pick[0] })}>같은 색 2개</button>
            <button className="btn ghost" onClick={() => act({ type: 'pass' })}>넘기기</button>
          </>}
        </div>
      )}
      {myTurn && <p className="muted center">보석은 서로 다른 색 3개를 고르거나, 4개 이상 남은 색 하나를 골라 2개. 카드를 누르면 사기·예약.</p>}

      {pl && (
        <div className="gm-me">
          <div className="gm-mine">
            {[...COLORS, 'o'].map(c => (
              <div key={c} className="mine-col">
                <Gem c={c} n={pl.gems[c]} />
                {c !== 'o' && <span className={`bonus g-${c}`}>+{pl.bonus[c]}</span>}
              </div>
            ))}
            <span className="muted">보석 {held}/10 · {pl.points}점</span>
          </div>
          {pl.reserved.length > 0 && (
            <div className="gm-res">
              <span className="muted">예약한 카드</span>
              {pl.reserved.map(id => <GemCard key={id} id={id} sel={card === id} can={myTurn && canBuy(id)} onClick={myTurn ? () => setCard(card === id ? null : id) : null} />)}
            </div>
          )}
        </div>
      )}

      <div className="gm-others">
        {s.players.map((p, i) => i !== me && (
          <div key={i} className="chip">
            {names[i]} · {p.points}점 · 할인 {COLORS.map(c => p.bonus[c]).join('/')} · 보석 {Object.values(p.gems).reduce((a, b) => a + b, 0)} · 예약 {p.reserved.length}
          </div>
        ))}
        {s.last && <div className="chip">{names[s.last.by]}: {s.last.text}</div>}
        {s.final && !s.over && <div className="chip cur">15점 돌파! 이번 바퀴가 마지막</div>}
      </div>
    </div>
  );
}
