'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { makeCode, markHost, getNick, setNick } from '@/lib/room';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export function JoinBox() {
  const router = useRouter();
  const [code, setCode] = useState('');
  return (
    <form className="join" onSubmit={e => { e.preventDefault(); const c = code.trim().toUpperCase(); if (c) router.push(`/r/${c}`); }}>
      <label htmlFor="join-code">방 코드로 입장</label>
      <div className="row left">
        <input id="join-code" value={code} maxLength={6} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="예: K7PQ2" autoComplete="off" />
        <button className="btn" disabled={!code.trim()}>입장</button>
      </div>
    </form>
  );
}

export function StartPanel({ game }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [pub, setPub] = useState(false);
  const maxBots = game.players[1] - 1;
  const minBots = Math.max(0, game.players[0] - 1);
  const [bots, setBots] = useState(Math.max(1, minBots));
  useEffect(() => setName(getNick()), []);

  function create() {
    const n = name.trim() || '방장';
    setNick(n);
    const code = makeCode();
    markHost(code, game.id, pub);
    router.push(`/r/${code}`);
  }

  return (
    <div className="start">
      {!game.noBots && <div className="start-box">
        <h2>혼자하기</h2>
        <p className="muted">봇과 바로 한 판. 인터넷 연결만 있으면 돼요.</p>
        {maxBots > minBots && (
          <div className="seg" role="group" aria-label="봇 수">
            {Array.from({ length: maxBots - minBots + 1 }, (_, k) => k + minBots).map(n => (
              <button key={n} aria-pressed={bots === n} onClick={() => setBots(n)}>{n === 0 ? '혼자 점수 도전' : `봇 ${n}명`}</button>
            ))}
          </div>
        )}
        <button className="btn" onClick={() => { if (name.trim()) setNick(name.trim()); router.push(`/solo/${game.id}?bots=${Math.max(minBots, Math.min(bots, maxBots))}`); }}>혼자 시작</button>
      </div>}
      <div className="start-box">
        <h2>친구와 하기</h2>
        <p className="muted">방을 만들고 링크를 보내면 친구가 로그인 없이 들어와요.{game.noBots ? ` 사람 ${game.players[0]}명 이상이 필요해요.` : ' 빈자리는 봇으로 채울 수 있어요.'}</p>
        <input id="host-nick" value={name} maxLength={12} onChange={e => setName(e.target.value)} placeholder="내 닉네임" aria-label="내 닉네임" />
        <label className="check"><input type="checkbox" id="pub" checked={pub} onChange={e => setPub(e.target.checked)} /> 공개방으로 만들기 <small className="muted">(모르는 사람도 목록에서 보고 들어올 수 있어요)</small></label>
        <div className="row left">
          <button className="btn" disabled={!supabase} onClick={create}>방 만들기</button>
          <Link className={`btn ghost${supabase ? '' : ' off'}`} href={`/match/${game.id}`} onClick={() => name.trim() && setNick(name.trim())}>랜덤 매칭</Link>
        </div>
        {!supabase && <p className="muted small">온라인 대전 서버가 아직 연결되지 않았어요 (배포 가이드 2단계).</p>}
      </div>
    </div>
  );
}
