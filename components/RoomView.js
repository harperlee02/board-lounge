'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRoom, getNick } from '@/lib/room';
import { GAMES } from '@/lib/games/index.js';
import Coda from './games/Coda';
import Rummi from './games/Rummi';
import Yacht from './games/Yacht';
import Reversi from './games/Reversi';
import Omok from './games/Omok';

const UIS = { coda: Coda, rummi: Rummi, yacht: Yacht, reversi: Reversi, omok: Omok };

function Notice({ title, children }) {
  return (
    <div className="notice">
      <h1>{title}</h1>
      {children}
      <p><Link className="btn ghost" href="/">처음으로</Link></p>
    </div>
  );
}

function CopyLink() {
  const [done, setDone] = useState(false);
  return (
    <button className="btn ghost" onClick={async () => {
      try { await navigator.clipboard.writeText(location.href); setDone(true); setTimeout(() => setDone(false), 1800); } catch {}
    }}>{done ? '복사됐어요' : '초대 링크 복사'}</button>
  );
}

function Lobby({ R, code }) {
  const { room, isHost, mySeat, online, join, leave, hostOps } = R;
  const G = GAMES[room.game];
  const [name, setName] = useState(getNick());
  const full = room.seats.length >= G.players[1];
  const need = Math.max(2, G.players[0]);
  return (
    <div className="lobby">
      <p className="eyebrow">{G.name} · 대기실</p>
      <h1>방 코드 <span className="code">{code}</span></h1>
      <p className="muted">친구에게 링크를 보내거나 방 코드를 알려주세요. {G.players[0] === G.players[1] ? `${G.players[0]}명` : `${Math.max(2, G.players[0])}~${G.players[1]}명`}이 할 수 있어요.</p>
      <div className="row left"><CopyLink /></div>

      <ul className="seats">
        {Array.from({ length: G.players[1] }, (_, k) => {
          const s = room.seats[k];
          return (
            <li key={k} className={s ? '' : 'empty'}>
              <span className="seat-no">{k + 1}</span>
              {s ? <>
                <b>{s.name}</b>
                {s.bot && <em>봇</em>}
                {k === mySeat && <em className="me">나</em>}
                {!s.bot && !online.includes(s.pid) && <em className="off">연결 끊김</em>}
                {isHost && k !== mySeat && <button className="x" onClick={() => hostOps.kick(k)} aria-label={`${s.name} 내보내기`}>내보내기</button>}
              </> : <span className="muted">빈 자리</span>}
            </li>
          );
        })}
      </ul>

      {isHost ? (
        <div className="row left">
          <button className="btn ghost" disabled={full} onClick={hostOps.addBot}>봇 추가</button>
          <button className="btn" disabled={room.seats.length < need} onClick={hostOps.start}>
            {room.seats.length < need ? `${need}명부터 시작할 수 있어요` : '게임 시작'}
          </button>
        </div>
      ) : mySeat >= 0 ? (
        <div className="row left">
          <span className="muted">방장이 게임을 시작하길 기다리는 중…</span>
          <button className="btn ghost" onClick={leave}>자리에서 나가기</button>
        </div>
      ) : full ? (
        <p className="muted">자리가 꽉 찼어요. 게임이 시작되면 관전할 수 있어요.</p>
      ) : (
        <form className="row left" onSubmit={e => { e.preventDefault(); if (name.trim()) join(name.trim()); }}>
          <input id="nick" value={name} maxLength={12} onChange={e => setName(e.target.value)} placeholder="닉네임" aria-label="닉네임" />
          <button className="btn" disabled={!name.trim()}>참가하기</button>
        </form>
      )}
    </div>
  );
}

export default function RoomView({ code, local, gameId, bots }) {
  const R = useRoom({ code, local, gameId, bots });
  const { room, status, mySeat, isHost, act, error, hostOps } = R;

  if (status === 'nogame') return <Notice title="없는 게임이에요" />;
  if (status === 'nosb') return (
    <Notice title="온라인 대전이 아직 설정되지 않았어요">
      <p className="muted">사이트 운영자가 Supabase 연결값(환경변수)을 넣으면 방 만들기가 켜져요. 그동안은 혼자하기로 즐길 수 있어요.</p>
    </Notice>
  );
  if (!room) return (
    <Notice title={status === 'nohost' ? '방을 찾을 수 없어요' : '방에 들어가는 중…'}>
      {status === 'nohost' && <p className="muted">방 코드가 맞는지, 방장이 지금 페이지를 열어두고 있는지 확인해 주세요. 방은 방장 브라우저가 열려 있을 때만 유지돼요.</p>}
    </Notice>
  );

  const G = GAMES[room.game];
  if (!G) return <Notice title="없는 게임이에요" />;
  if (!room.state) return <Lobby R={R} code={code} />;

  const s = room.state, UI = UIS[room.game];
  const names = room.seats.map((x, k) => (k === mySeat && !local ? `${x.name} (나)` : x.name));
  const winners = (s.winners || []).map(w => room.seats[w]?.name);
  const iWon = s.winners?.includes(mySeat);

  return (
    <div className="play">
      <div className="play-head">
        <div>
          <p className="eyebrow">{local ? '혼자하기' : `방 ${code}`}</p>
          <h1>{G.name}</h1>
        </div>
        <div className="row">
          {!local && <CopyLink />}
          <Link className="btn ghost" href={`/g/${room.game}`}>규칙</Link>
        </div>
      </div>

      <div className="players">
        {room.seats.map((x, k) => (
          <div key={x.pid} className={`pl${k === s.turn && !s.over ? ' cur' : ''}${k === mySeat ? ' me' : ''}`}>
            <span className={`swatch s${k}`} />
            <b>{x.name}{x.bot ? ' · 봇' : ''}</b>
            <span className="pl-score">{G.score(s, k)}</span>
          </div>
        ))}
      </div>

      <p className="turn" aria-live="polite">
        {s.over ? '게임 종료' : s.turn === mySeat ? '내 차례예요' : `${room.seats[s.turn]?.name} 차례`}
        {s.msg ? ` · ${s.msg}` : ''}
        {mySeat < 0 && ' · 관전 중'}
      </p>
      {error && <p className="err" role="alert">{error}</p>}

      <div className="stage">
        <UI s={s} me={mySeat} act={act} names={names} />
        {s.over && (
          <div className="result">
            <div>
              <p className="eyebrow">{iWon ? '승리!' : '게임 종료'}</p>
              <h2>{winners.length > 1 ? `${winners.join(', ')} 공동 1위` : `${winners[0] ?? '?'} 승리`}</h2>
              <p className="muted">{G.summary(s)}</p>
              {isHost ? (
                <div className="row">
                  <button className="btn" onClick={hostOps.rematch}>한 판 더</button>
                  {!local && <button className="btn ghost" onClick={hostOps.toLobby}>대기실로</button>}
                  <Link className="btn ghost" href="/">다른 게임</Link>
                </div>
              ) : <p className="muted">방장이 다음 판을 준비하고 있어요</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
