'use client';
import { useEffect, useState } from 'react';
import { CATS, label } from '@/lib/games/clue.js';

const CAT_NAME = { s: '범인', w: '흉기', r: '장소' };

export default function Clue({ s, me, act, names, myTurn }) {
  const [pick, setPick] = useState({ s: '', w: '', r: '' });
  const [marks, setMarks] = useState({});
  const [accuse, setAccuse] = useState(false);
  useEffect(() => setAccuse(false), [s.turn, s.phase]);

  const mine = me >= 0 ? new Set(s.hands[me]) : new Set();
  const seenBy = {};
  s.shown.filter(x => x.to === me).forEach(x => (seenBy[x.card] = x.from));
  const P = s.pending;
  const full = pick.s && pick.w && pick.r;
  const gotShown = P && P.by === me && s.phase === 'after' ? s.shown.filter(x => x.to === me).slice(-1)[0] : null;
  const lastShowFresh = gotShown && P.shower === gotShown.from && [P.s, P.w, P.r].includes(gotShown.card);

  return (
    <div className="cl">
      <div className="cl-notes" aria-label="추리 노트">
        {['s', 'w', 'r'].map(c => (
          <div key={c} className="cl-col">
            <b>{CAT_NAME[c]}</b>
            {CATS[c].map(x => {
              const id = `${c}:${x}`;
              const st = mine.has(id) ? 'mine' : seenBy[id] != null ? 'seen' : marks[id] ? 'x' : '';
              return (
                <button key={id} className={`note ${st}${pick[c] === id ? ' sel' : ''}`}
                  onClick={() => (myTurn && (s.phase === 'suggest' || accuse) ? setPick(p => ({ ...p, [c]: id })) : setMarks(m => ({ ...m, [id]: !m[id] })))}>
                  <span>{x}</span>
                  <small>{st === 'mine' ? '내 카드' : st === 'seen' ? `${names[seenBy[id]]} 보여줌` : st === 'x' ? '메모 ✕' : ''}</small>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="muted small">{myTurn && (s.phase === 'suggest' || accuse) ? '각 줄에서 하나씩 눌러 고르세요.' : '항목을 누르면 내 메모(✕)를 표시할 수 있어요. 메모는 내 화면에만 저장돼요.'}</p>

      {myTurn && (s.phase === 'suggest' || accuse) && (
        <div className="row">
          <span className="cl-pick">{full ? `${label(pick.s)} · ${label(pick.w)} · ${label(pick.r)}` : '범인·흉기·장소를 고르세요'}</span>
          {s.phase === 'suggest' && !accuse && <button className="btn" disabled={!full} onClick={() => act({ type: 'suggest', ...pick })}>추측하기</button>}
          {!accuse && <button className="btn ghost" onClick={() => setAccuse(true)}>고발 준비</button>}
          {accuse && <button className="btn liar" disabled={!full} onClick={() => act({ type: 'accuse', ...pick })}>최종 고발 (틀리면 탈락)</button>}
          {accuse && <button className="btn ghost" onClick={() => setAccuse(false)}>취소</button>}
        </div>
      )}

      {s.phase === 'show' && P && (
        <div className="cl-box">
          <p>{names[P.by]}의 추측: <b>{label(P.s)} · {label(P.w)} · {label(P.r)}</b></p>
          {myTurn ? (
            <div className="row left">
              <span>보여줄 카드:</span>
              {[P.s, P.w, P.r].filter(c => mine.has(c)).map(c => <button key={c} className="btn ghost" onClick={() => act({ type: 'show', card: c })}>{label(c)}</button>)}
            </div>
          ) : <p className="muted">{names[P.shower]}이(가) 카드 1장을 몰래 보여주는 중…</p>}
        </div>
      )}

      {myTurn && s.phase === 'after' && !accuse && (
        <div className="cl-box">
          <p>{P?.shower == null ? '아무도 이 세 장을 갖고 있지 않았어. 내가 안 가진 카드라면 정답일 수 있어!' : lastShowFresh ? <>{names[gotShown.from]}이(가) 보여준 카드: <b>{label(gotShown.card)}</b></> : '카드를 확인했어.'}</p>
          <div className="row left">
            <button className="btn" onClick={() => act({ type: 'end' })}>차례 끝내기</button>
            <button className="btn ghost" onClick={() => setAccuse(true)}>고발 준비</button>
          </div>
        </div>
      )}

      <ol className="log">
        {[...s.log].reverse().slice(0, 12).map((e, i) => (
          <li key={i}>
            {names[e.by]} {e.accuse ? `고발: ${label(e.s)} · ${label(e.w)} · ${label(e.r)} → ${e.ok ? '정답!' : '틀림, 탈락'}` : `추측: ${label(e.s)} · ${label(e.w)} · ${label(e.r)} → ${e.shower == null ? '아무도 없음' : `${names[e.shower]}이(가) 보여줌`}`}
          </li>
        ))}
      </ol>
      {s.over && <p className="cl-box">진상: <b>{label(s.sol.s)} · {label(s.sol.w)} · {label(s.sol.r)}</b></p>}
    </div>
  );
}
