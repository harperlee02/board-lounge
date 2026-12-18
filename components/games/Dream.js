'use client';
import { useEffect, useState } from 'react';
import DreamCard from './DreamCard';

export default function Dream({ s, me, act, names, myTurn }) {
  const [card, setCard] = useState(null);
  const [clue, setClue] = useState('');
  useEffect(() => { setCard(null); }, [s.phase, s.teller]);
  const teller = s.teller;
  const hand = me >= 0 ? s.hands[me] : [];
  const L = s.last;

  return (
    <div className="dr">
      {!s.over && <div className="dr-head">
        {s.phase === 'tell' && <p>{myTurn ? '내가 이야기꾼! 카드 1장을 고르고 힌트를 적어줘' : `이야기꾼 ${names[teller]}이(가) 카드와 힌트를 고르는 중…`}</p>}
        {s.phase !== 'tell' && <p className="dr-clue"><small>{names[teller]}의 힌트</small><b>“{s.clue}”</b></p>}
        {s.phase === 'submit' && <p className="muted">{myTurn ? '힌트에 어울리는 내 카드 1장을 몰래 내' : `카드를 내는 중… (${Object.keys(s.subs).length}/${s.n - 1})`}</p>}
        {s.phase === 'vote' && <p className="muted">{myTurn ? '이야기꾼의 카드는 어느 것일까? (내 카드에는 투표 불가)' : `투표 중… (${Object.keys(s.votes).length}/${s.n - 1})`}</p>}
      </div>}

      {s.phase === 'vote' && !s.over && (
        <div className="dr-table">
          {s.table.map(c => (
            <DreamCard key={c} id={c} sel={card === c} dim={s.owners[c] === me}
              tag={s.owners[c] === me ? '내 카드' : null}
              onClick={myTurn && s.owners[c] !== me ? () => setCard(c) : null} />
          ))}
        </div>
      )}
      {myTurn && s.phase === 'vote' && <div className="row"><button className="btn" disabled={card == null} onClick={() => act({ type: 'vote', card })}>이 카드에 투표</button></div>}

      {me >= 0 && (
        <>
          <p className="muted small">내 손패</p>
          <div className="dr-hand">
            {hand.map(c => (
              <DreamCard key={c} id={c} sel={card === c && s.phase !== 'vote'}
                onClick={myTurn && (s.phase === 'tell' || s.phase === 'submit') ? () => setCard(c) : null} />
            ))}
          </div>
        </>
      )}

      {myTurn && s.phase === 'tell' && (
        <form className="row" onSubmit={e => { e.preventDefault(); if (card != null && clue.trim()) { act({ type: 'tell', card, clue }); setClue(''); } }}>
          <input id="dream-clue" value={clue} maxLength={40} onChange={e => setClue(e.target.value)} placeholder="힌트: 단어, 문장, 노래 제목, 감정 뭐든" aria-label="힌트" />
          <button className="btn" disabled={card == null || !clue.trim()}>이 카드로 이야기하기</button>
        </form>
      )}
      {myTurn && s.phase === 'submit' && <div className="row"><button className="btn" disabled={card == null} onClick={() => act({ type: 'submit', card })}>이 카드 내기</button></div>}

      {L && (
        <div className="dr-last">
          <p><b>지난 라운드</b> · {names[L.teller]}의 힌트 “{L.clue}”</p>
          <div className="dr-table small">
            {L.table.map(c => {
              const voters = Object.entries(L.votes).filter(([, v]) => v === c).map(([p]) => names[p]);
              return (
                <div key={c} className="dr-res">
                  <DreamCard id={c} sel={c === L.tellCard} />
                  <small>{c === L.tellCard ? '정답 · ' : ''}{names[L.owners[c]]}</small>
                  <small className="muted">{voters.length ? `투표: ${voters.join(', ')}` : '투표 없음'}</small>
                </div>
              );
            })}
          </div>
          <p className="muted small">획득: {L.gains.map((g, p) => `${names[p]} +${g}`).join(' · ')}</p>
        </div>
      )}
    </div>
  );
}
