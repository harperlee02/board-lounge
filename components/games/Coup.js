'use client';
import { useEffect, useState } from 'react';
import { ROLES, ACTIONS, canBlock, alive } from '@/lib/games/coup.js';

function RoleCard({ r, open, hiddenFace, onClick, sel }) {
  if (hiddenFace) return <div className="cp-card back" aria-label="숨긴 카드"><span>?</span></div>;
  return (
    <button className={`cp-card r-${r}${open ? ' dead' : ''}${sel ? ' sel' : ''}`} onClick={onClick} disabled={!onClick} aria-label={`${ROLES[r].name}${open ? ' 공개됨' : ''}`}>
      <b>{ROLES[r].name}</b>
      <small>{ROLES[r].desc}</small>
      {open && <em>공개</em>}
    </button>
  );
}

export default function Coup({ s, me, act, names, myTurn }) {
  const [kind, setKind] = useState(null);
  const [keep, setKeep] = useState([]);
  useEffect(() => { setKind(null); setKeep([]); }, [s.phase, s.turn]);
  const P = s.pending;
  const others = [...Array(s.n).keys()].filter(p => p !== me);
  const mustCoup = me >= 0 && s.coins[me] >= 10;

  let prompt = '';
  if (P && s.phase === 'respond') {
    const A = ACTIONS[P.kind];
    prompt = P.block
      ? `${names[P.block.by]}이(가) ${ROLES[P.block.as].name}라며 ${names[P.actor]}의 ${A.label}을(를) 막으려 해`
      : `${names[P.actor]}: ${A.label}${P.target != null ? ` → ${names[P.target]}` : ''}${A.claim ? ` (${ROLES[A.claim].name}라고 주장)` : ''}`;
  }

  return (
    <div className="cp">
      <div className="cp-others">
        {others.map(p => (
          <div key={p} className={`cp-row${alive(s, p) ? '' : ' out'}`}>
            <span className="cp-name">{names[p]}</span>
            <span className="coin">{s.coins[p]}</span>
            <div className="cp-cards">
              {s.hands[p].map((c, i) => <RoleCard key={i} r={c.r} open={c.open} hiddenFace={!c.open && !s.over} />)}
            </div>
          </div>
        ))}
      </div>

      {prompt && <p className="cp-prompt">{prompt}</p>}

      {myTurn && s.phase === 'action' && (
        <div className="cp-actions">
          {Object.entries(ACTIONS).map(([k, A]) => (
            <button key={k} className={`act${kind === k ? ' on' : ''}${A.claim ? ' claim' : ''}`}
              disabled={(mustCoup && k !== 'coup') || (A.cost && s.coins[me] < A.cost)}
              onClick={() => (A.target ? setKind(k) : act({ type: 'act', kind: k }))}>
              <b>{A.label}</b><small>{A.note}</small>
            </button>
          ))}
          {kind && (
            <div className="cp-target">
              <span>{ACTIONS[kind].label} 대상:</span>
              {others.filter(p => alive(s, p)).map(p => <button key={p} className="btn ghost" onClick={() => act({ type: 'act', kind, target: p })}>{names[p]}</button>)}
            </div>
          )}
        </div>
      )}

      {myTurn && s.phase === 'respond' && (
        <div className="row">
          <button className="btn ghost" onClick={() => act({ type: 'pass' })}>그냥 둔다</button>
          {(P.block || (ACTIONS[P.kind].claim && !P.noChallenge)) && <button className="btn" onClick={() => act({ type: 'challenge' })}>의심한다!</button>}
          {canBlock(s, me).map(r => <button key={r} className="btn ghost" onClick={() => act({ type: 'block', as: r })}>{ROLES[r].name}로 막기</button>)}
        </div>
      )}

      {myTurn && s.phase === 'lose' && <p className="cp-prompt">잃을 카드를 골라 공개해</p>}
      {myTurn && s.phase === 'exchange' && (
        <div className="cp-ex">
          <p className="cp-prompt">가질 카드 {s.hands[me].filter(c => !c.open).length}장을 골라</p>
          <div className="cp-cards">
            {s.exch.map((r, i) => <RoleCard key={i} r={r} sel={keep.includes(i)} onClick={() => setKeep(k => (k.includes(i) ? k.filter(x => x !== i) : [...k, i]))} />)}
          </div>
          <button className="btn" disabled={keep.length !== s.hands[me].filter(c => !c.open).length} onClick={() => act({ type: 'keep', keep })}>이걸로 정하기</button>
        </div>
      )}

      {me >= 0 && (
        <div className="cp-me">
          <span className="cp-name">내 카드 <span className="coin">{s.coins[me]}</span></span>
          <div className="cp-cards">
            {s.hands[me].map((c, i) => (
              <RoleCard key={i} r={c.r} open={c.open} onClick={myTurn && s.phase === 'lose' && !c.open ? () => act({ type: 'lose', i }) : null} />
            ))}
          </div>
        </div>
      )}

      {s.log.length > 0 && <ol className="log">{[...s.log].reverse().map((t, i) => <li key={i}>{t}</li>)}</ol>}
    </div>
  );
}
