'use client';
import { useEffect, useState } from 'react';
import { minBid } from '@/lib/games/liar.js';
import { Die } from './Yacht';

export default function Liar({ s, me, act, names, myTurn }) {
  const [f, setF] = useState(6);
  const [q, setQ] = useState(1);
  useEffect(() => { const ff = s.bid ? Math.max(2, s.bid.f) : 6; setF(ff); setQ(minBid(s, ff)); }, [s.bid, s.round]);
  const total = s.dice.reduce((a, d) => a + d.length, 0);
  const L = s.last;

  return (
    <div className="lr">
      <div className="lr-table">
        <div className="lr-bid">
          {s.bid ? <>
            <small>{names[s.bid.by]}의 선언</small>
            <b>{s.bid.q}개 이상</b>
            <Die v={s.bid.f} disabled />
          </> : <small>아직 선언이 없어 · 판 위 주사위 {total}개</small>}
        </div>
        <div className="lr-cups">
          {s.dice.map((d, p) => p !== me && (
            <div key={p} className={`cup${d.length ? '' : ' out'}`}>
              <span>{names[p]}</span>
              <div className="cup-body">{d.length ? Array.from({ length: d.length }, (_, i) => <i key={i} />) : '탈락'}</div>
            </div>
          ))}
        </div>
      </div>

      {L && (
        <div className="lr-last">
          <p><b>지난 판:</b> {names[L.caller]}이(가) {names[L.bid.by]}의 "{L.bid.f}이 {L.bid.q}개" 선언에 거짓말! → 실제 {L.count}개. <b>{names[L.loser]}</b> 주사위 1개 잃음</p>
          <div className="lr-reveal">
            {L.dice.map((d, p) => d.length > 0 && (
              <div key={p}><small>{names[p]}</small><div className="mini-dice">{d.map((v, i) => <Die key={i} v={v} held={v === L.bid.f || v === 1} disabled />)}</div></div>
            ))}
          </div>
        </div>
      )}

      {me >= 0 && s.dice[me].length > 0 && (
        <div className="lr-me">
          <span className="muted">내 주사위 (나만 보여, 1은 만능)</span>
          <div className="yt-dice">{s.dice[me].map((v, i) => <Die key={i + '-' + s.round} v={v} roll disabled />)}</div>
        </div>
      )}

      {myTurn && (
        <div className="lr-ctl">
          <div className="seg" role="group" aria-label="숫자">
            {[2, 3, 4, 5, 6].map(x => <button key={x} aria-pressed={f === x} onClick={() => { setF(x); setQ(v => Math.max(v, minBid(s, x))); }}>{x}</button>)}
          </div>
          <div className="stepper">
            <button className="btn ghost" onClick={() => setQ(v => Math.max(minBid(s, f), v - 1))} aria-label="개수 줄이기">−</button>
            <b>{q}개</b>
            <button className="btn ghost" onClick={() => setQ(v => Math.min(total, v + 1))} aria-label="개수 늘리기">+</button>
          </div>
          <button className="btn" disabled={q < minBid(s, f)} onClick={() => act({ type: 'bid', q, f })}>"{f}이 {q}개 이상" 선언</button>
          {s.bid && <button className="btn liar" onClick={() => act({ type: 'call' })}>거짓말!</button>}
        </div>
      )}
    </div>
  );
}
