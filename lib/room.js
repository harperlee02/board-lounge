'use client';
// 방 하나를 관리하는 훅.
// 방장(호스트)의 브라우저가 게임 상태의 주인이다: 다른 사람의 수를 받아 규칙대로 적용하고,
// 바뀐 상태를 방 전체에 뿌린다. 봇도 방장 브라우저에서 둔다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import { GAMES } from './games/index.js';

export const BOT_NAMES = ['봇 루나', '봇 피오', '봇 미르'];
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function makeCode() {
  let c = '';
  for (let i = 0; i < 5; i++) c += ABC[Math.floor(Math.random() * ABC.length)];
  return c;
}

function store(k, v) {
  try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; }
}

export function getPid() {
  let p = store('pid');
  if (!p) { p = Math.random().toString(36).slice(2, 10); store('pid', p); }
  return p;
}
export const getNick = () => store('nick') || '';
export const setNick = n => store('nick', n);
export function markHost(code, game) { store('host:' + code, getPid()); store('hostgame:' + code, game); }

export function useRoom({ code, local = false, gameId, bots = 1 }) {
  const [room, setRoom] = useState(null);
  const [pid, setPid] = useState(null);
  const [isHost, setIsHost] = useState(false);
  const [status, setStatus] = useState('connecting');
  const [online, setOnline] = useState([]);
  const [error, setError] = useState('');
  const ref = useRef(null);
  const ch = useRef(null);
  const host = useRef(false);

  const commit = useCallback(r => {
    ref.current = r;
    setRoom(r);
    if (!local) {
      store('room:' + code, JSON.stringify(r));
      ch.current?.send({ type: 'broadcast', event: 'room', payload: r });
    }
  }, [code, local]);

  const apply = useCallback((seat, action) => {
    const r = ref.current;
    if (!r?.state || r.state.over) return false;
    try {
      commit({ ...r, state: GAMES[r.game].act(r.state, seat, action) });
      return true;
    } catch (e) {
      if (r.seats[seat]?.pid === getPid()) setError(e.message);
      return false;
    }
  }, [commit]);

  useEffect(() => {
    const me = getPid();
    setPid(me);
    if (local) {
      const G = GAMES[gameId];
      if (!G) { setStatus('nogame'); return; }
      const n = Math.max(G.players[0], Math.min(G.players[1], bots + 1));
      const seats = [{ pid: me, name: getNick() || '나' }];
      for (let k = 0; k < n - 1; k++) seats.push({ pid: 'bot' + k, name: BOT_NAMES[k], bot: true });
      host.current = true; setIsHost(true);
      commit({ game: gameId, seats, state: G.setup(seats.length) });
      setStatus('ok');
      return;
    }
    if (!supabase) { setStatus('nosb'); return; }

    const amHost = store('host:' + code) === me;
    host.current = amHost; setIsHost(amHost);
    if (amHost) {
      let saved = null;
      try { saved = JSON.parse(store('room:' + code)); } catch {}
      const g = store('hostgame:' + code);
      const r = saved || { game: g, seats: [{ pid: me, name: getNick() || '방장' }], state: null };
      ref.current = r; setRoom(r); setStatus('ok');
    }

    const c = supabase.channel('room:' + code, { config: { broadcast: { self: false }, presence: { key: me } } });
    ch.current = c;
    const sendRoom = () => c.send({ type: 'broadcast', event: 'room', payload: ref.current });

    c.on('broadcast', { event: 'room' }, ({ payload }) => {
      if (host.current || !payload) return;
      ref.current = payload; setRoom(payload); setStatus('ok');
    });
    c.on('broadcast', { event: 'hello' }, () => { if (host.current) sendRoom(); });
    c.on('broadcast', { event: 'join' }, ({ payload }) => {
      if (!host.current) return;
      const r = ref.current, G = GAMES[r.game];
      if (r.seats.some(s => s.pid === payload.pid) || r.state || r.seats.length >= G.players[1]) return sendRoom();
      commit({ ...r, seats: [...r.seats, { pid: payload.pid, name: String(payload.name || '손님').slice(0, 12) }] });
    });
    c.on('broadcast', { event: 'leave' }, ({ payload }) => {
      if (!host.current) return;
      const r = ref.current;
      if (r.state) return;
      commit({ ...r, seats: r.seats.filter(s => s.pid !== payload.pid) });
    });
    c.on('broadcast', { event: 'act' }, ({ payload }) => {
      if (!host.current) return;
      const seat = ref.current.seats.findIndex(s => s.pid === payload.pid && !s.bot);
      if (seat >= 0) apply(seat, payload.action);
    });
    c.on('presence', { event: 'sync' }, () => setOnline(Object.keys(c.presenceState())));
    c.subscribe(async st => {
      if (st !== 'SUBSCRIBED') return;
      await c.track({ pid: me });
      if (host.current) sendRoom();
      else c.send({ type: 'broadcast', event: 'hello', payload: {} });
    });

    const t = setTimeout(() => { if (!ref.current) setStatus('nohost'); }, 6000);
    return () => { clearTimeout(t); supabase.removeChannel(c); };
  }, [code, local, gameId, bots, commit, apply]);

  // 봇 차례면 방장 브라우저가 대신 둔다
  useEffect(() => {
    if (!host.current || !room?.state || room.state.over) return;
    const seat = room.state.turn;
    if (!room.seats[seat]?.bot) return;
    const t = setTimeout(() => {
      const r = ref.current;
      if (!r.state || r.state.over || r.state.turn !== seat) return;
      const G = GAMES[r.game];
      if (!apply(seat, G.bot(r.state, seat)) && r.game === 'rummi') apply(seat, { type: 'draw' });
    }, room.game === 'yacht' ? 650 : 850);
    return () => clearTimeout(t);
  }, [room, apply]);

  const mySeat = room ? room.seats.findIndex(s => s.pid === pid && !s.bot) : -1;

  const act = useCallback(action => {
    setError('');
    const r = ref.current;
    const seat = r?.seats.findIndex(s => s.pid === getPid() && !s.bot);
    if (seat < 0 || !r.state) return;
    // 보내기 전에 내 화면에서 먼저 규칙 검사
    try { GAMES[r.game].act(r.state, seat, action); } catch (e) { setError(e.message); return; }
    if (host.current) apply(seat, action);
    else ch.current?.send({ type: 'broadcast', event: 'act', payload: { pid: getPid(), action } });
  }, [apply]);

  const join = useCallback(name => {
    setNick(name);
    ch.current?.send({ type: 'broadcast', event: 'join', payload: { pid: getPid(), name } });
  }, []);

  const leave = useCallback(() => {
    ch.current?.send({ type: 'broadcast', event: 'leave', payload: { pid: getPid() } });
  }, []);

  const hostOps = {
    addBot() {
      const r = ref.current, G = GAMES[r.game];
      if (r.state || r.seats.length >= G.players[1]) return;
      const k = r.seats.filter(s => s.bot).length;
      commit({ ...r, seats: [...r.seats, { pid: 'bot' + Date.now(), name: BOT_NAMES[k % 3], bot: true }] });
    },
    kick(i) {
      const r = ref.current;
      if (r.state || r.seats[i]?.pid === getPid()) return;
      commit({ ...r, seats: r.seats.filter((_, k) => k !== i) });
    },
    start() {
      const r = ref.current, G = GAMES[r.game];
      if (r.seats.length < Math.max(2, G.players[0]) && !local) return;
      commit({ ...r, state: G.setup(r.seats.length) });
    },
    rematch() {
      const r = ref.current;
      // 다음 판은 자리를 한 칸씩 돌려서 선공을 바꾼다
      const seats = r.seats.length > 1 ? [...r.seats.slice(1), r.seats[0]] : r.seats;
      commit({ ...r, seats, state: GAMES[r.game].setup(seats.length) });
    },
    toLobby() { commit({ ...ref.current, state: null }); },
  };

  return { room, pid, mySeat, isHost, status, online, error, setError, act, join, leave, hostOps };
}
