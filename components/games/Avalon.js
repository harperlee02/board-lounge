'use client';
import { useEffect, useState } from 'react';
import { ROLE, SIZES, knownEvil, isEvil, failsNeeded } from '@/lib/games/avalon.js';

export default function Avalon({ s, me, act, names, myTurn }) {
  const [team, setTeam] = useState([]);
  useEffect(() => setTeam([]), [s.phase, s.quest, s.leader]);
  const size = SIZES[s.n][s.quest] ?? 0;
  const myRole = me >= 0 ? s.roles[me] : null;
  const known = me >= 0 ? knownEvil(s, me) : [];
  const lastVote = s.history[s.history.length - 1];
  const all = [...Array(s.n).keys()];

  return (
    <div className="av">
      {myRole && (
        <div className={`av-role ${ROLE[myRole].side}`}>
          <small>내 역할 (나만 보여)</small>
          <b>{ROLE[myRole].name}</b>
          <span>{ROLE[myRole].desc}</span>
          {known.length > 0 && <span className="av-know">{myRole === 'seer' ? '배신자' : '동료 배신자'}: {known.map(p => names[p]).join(', ')}</span>}
        </div>
      )}

      <div className="av-track">
        {SIZES[s.n].map((n, i) => {
          const r = s.results[i];
          return (
            <div key={i} className={`quest${r ? (r.ok ? ' ok' : ' fail') : ''}${i === s.quest && !s.over ? ' now' : ''}`}>
              <b>{n}</b><small>{r ? (r.ok ? '성공' : `실패 ${r.fails}`) : failsNeeded(s.n, i) > 1 ? '실패 2장' : `${i + 1}차`}</small>
            </div>
          );
        })}
        <div className="rejects">부결 {s.rejects}/5</div>
      </div>

      <p className="av-status">
        {s.phase === 'team' && `대장 ${names[s.leader]}이(가) 원정대 ${size}명을 고르는 중`}
        {s.phase === 'vote' && `원정대: ${s.team.map(p => names[p]).join(', ')} — 모두 찬반 투표 (${Object.keys(s.votes).length}/${s.n})`}
        {s.phase === 'quest' && `원정 진행 중: ${s.team.map(p => names[p]).join(', ')} (${Object.keys(s.cards).length}/${s.team.length})`}
        {s.phase === 'assassin' && '선한 편이 원정 3번 성공! 이제 추적자가 예언자를 지목한다'}
        {s.over && (s.winSide === 'good' ? '선한 편 승리' : '배신자 편 승리')}
      </p>

      {myTurn && s.phase === 'team' && (
        <div className="av-pick">
          {all.map(p => (
            <button key={p} className={`chip-btn${team.includes(p) ? ' on' : ''}`} onClick={() => setTeam(t => (t.includes(p) ? t.filter(x => x !== p) : t.length < size ? [...t, p] : t))}>{names[p]}</button>
          ))}
          <button className="btn" disabled={team.length !== size} onClick={() => act({ type: 'team', team })}>이 원정대로 제안 ({team.length}/{size})</button>
        </div>
      )}
      {myTurn && s.phase === 'vote' && (
        <div className="row">
          <button className="btn" onClick={() => act({ type: 'vote', yes: true })}>찬성</button>
          <button className="btn ghost" onClick={() => act({ type: 'vote', yes: false })}>반대</button>
        </div>
      )}
      {myTurn && s.phase === 'quest' && (
        <div className="row">
          <button className="btn" onClick={() => act({ type: 'quest', success: true })}>성공 카드 내기</button>
          {isEvil(myRole) && <button className="btn liar" onClick={() => act({ type: 'quest', success: false })}>실패 카드 내기</button>}
        </div>
      )}
      {myTurn && s.phase === 'assassin' && (
        <div className="av-pick">
          <span>예언자라고 생각하는 사람:</span>
          {all.filter(p => !isEvil(s.roles[p])).map(p => <button key={p} className="chip-btn" onClick={() => act({ type: 'accuse', target: p })}>{names[p]}</button>)}
        </div>
      )}

      {lastVote && (
        <div className="av-vote">
          <small>최근 투표 ({lastVote.ok ? '가결' : '부결'}) · 원정대 {lastVote.team.map(p => names[p]).join(', ')}</small>
          <div>{all.map(p => <span key={p} className={`vchip ${lastVote.votes[p] ? 'y' : 'n'}`}>{names[p]} {lastVote.votes[p] ? '찬성' : '반대'}</span>)}</div>
        </div>
      )}

      {s.over && (
        <div className="av-vote">
          <small>정체 공개</small>
          <div>{all.map(p => <span key={p} className={`vchip ${isEvil(s.roles[p]) ? 'n' : 'y'}`}>{names[p]} · {ROLE[s.roles[p]].name}</span>)}</div>
        </div>
      )}
    </div>
  );
}
