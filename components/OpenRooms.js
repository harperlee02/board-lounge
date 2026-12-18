'use client';
import { useRouter } from 'next/navigation';
import { useLobby, markAutoJoin } from '@/lib/room';
import { supabase } from '@/lib/supabase';
import { GAMES } from '@/lib/games/index.js';

export default function OpenRooms() {
  const { rooms, ready } = useLobby();
  const router = useRouter();
  if (!supabase) return null;
  const open = rooms.filter(r => !r.started && r.n < r.max);
  const playing = rooms.filter(r => r.started).length;
  return (
    <section className="openrooms" aria-live="polite">
      <div className="or-head">
        <h2>지금 열린 방</h2>
        <span className="muted">{!ready ? '불러오는 중…' : `대기 중 ${open.length}개${playing ? ` · 게임 중 ${playing}개` : ''}`}</span>
      </div>
      {ready && !open.length && <p className="muted">지금은 열린 공개방이 없어요. 게임 페이지에서 랜덤 매칭을 누르면 새 방이 열려요.</p>}
      <div className="or-list">
        {open.map(r => (
          <button key={r.code} className="or-item" onClick={() => { markAutoJoin(r.code); router.push(`/r/${r.code}`); }}>
            <b>{GAMES[r.game].name}</b>
            <span>{r.host}의 방</span>
            <span className="or-seats">{r.n}/{r.max}명</span>
            <em>참가</em>
          </button>
        ))}
      </div>
    </section>
  );
}
