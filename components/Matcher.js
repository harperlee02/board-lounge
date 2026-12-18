'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useLobby, makeCode, markHost, markAutoJoin, getNick, setNick } from '@/lib/room';
import { supabase } from '@/lib/supabase';
import { GAMES } from '@/lib/games/index.js';

// 빈자리가 있는 공개방을 찾아 들어가고, 없으면 공개방을 새로 연다
export default function Matcher({ gameId }) {
  const G = GAMES[gameId];
  const router = useRouter();
  const { rooms, ready } = useLobby();
  const [name, setName] = useState('');
  const [go, setGo] = useState(false);
  const done = useRef(false);
  useEffect(() => { const n = getNick(); setName(n); if (n) setGo(true); }, []);

  useEffect(() => {
    if (!go || !ready || done.current || !G) return;
    done.current = true;
    const open = rooms.filter(r => r.game === gameId && !r.started && r.n < r.max).sort((a, b) => b.humans - a.humans);
    if (open.length) {
      markAutoJoin(open[0].code);
      router.replace(`/r/${open[0].code}`);
    } else {
      const code = makeCode();
      markHost(code, gameId, true);
      router.replace(`/r/${code}`);
    }
  }, [go, ready, rooms, gameId, G, router]);

  if (!G) return <div className="notice"><h1>없는 게임이에요</h1></div>;
  if (!supabase) return <div className="notice"><h1>온라인 대전이 아직 설정되지 않았어요</h1><p><Link className="btn ghost" href="/">처음으로</Link></p></div>;
  if (!go) return (
    <div className="lobby">
      <p className="eyebrow">{G.name} · 랜덤 매칭</p>
      <h1>닉네임을 정해주세요</h1>
      <form className="row left" onSubmit={e => { e.preventDefault(); if (name.trim()) { setNick(name.trim()); setGo(true); } }}>
        <input id="match-nick" value={name} maxLength={12} onChange={e => setName(e.target.value)} placeholder="닉네임" aria-label="닉네임" />
        <button className="btn" disabled={!name.trim()}>매칭 시작</button>
      </form>
    </div>
  );
  return (
    <div className="notice">
      <p className="eyebrow">{G.name} · 랜덤 매칭</p>
      <h1>빈자리 있는 방을 찾는 중…</h1>
      <div className="spinner" aria-hidden="true" />
      <p className="muted">열린 방이 없으면 새 공개방을 열고 다른 사람을 기다려요.</p>
    </div>
  );
}
