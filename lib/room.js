'use client';
// 방 하나를 관리하는 훅.
// 방장(호스트)의 브라우저가 게임 상태의 주인이다: 다른 사람의 수를 받아 규칙대로 적용하고,
// 바뀐 상태를 방 전체에 뿌린다. 봇도 방장 브라우저에서 둔다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import { GAMES, waitingOf } from './games/index.js';

export const BOT_NAMES = ['봇 루나', '봇 피오', '봇 미르', '봇 하루', '봇 소라', '봇 리오', '봇 다온', '봇 새봄', '봇 이안'];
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
export function markHost(code, game, pub = false) { store('host:' + code, getPid()); store('hostgame:' + code, game); store('hostpublic:' + code, pub ? '1' : '0'); }
export const markAutoJoin = code => store('autojoin:' + code, '1');
export function takeAutoJoin(code) { const v = store('autojoin:' + code) === '1'; if (v) { try { localStorage.removeItem('autojoin:' + code); } catch {} } return v; }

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
      if (G.noBots) { setStatus('nobots'); return; }
      const n = Math.max(G.players[0], Math.min(G.players[1], bots + 1));
      const seats = [{ pid: me, name: getNick() || '나' }];
      for (let k = 0; k < n - 1; k++) seats.push({ pid: 'bot' + k, name: BOT_NAMES[k], bot: true });
      host.current = true; setIsHost(true);
      commit({ game: gameId, seats, state: G.setup(seats.length, seats.map(x => x.name)) });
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
      const r = saved || { game: g, seats: [{ pid: me, name: getNick() || '방장' }], state: null, public: store('hostpublic:' + code) === '1' };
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

  // 공개방이면 전체 로비 채널에 방 정보를 알린다 (방장 탭이 열려 있는 동안만)
  const lobby = useRef(null);
  useEffect(() => {
    if (local || !supabase || !isHost || !room?.public) return;
    const c = supabase.channel('lobby', { config: { presence: { key: getPid() + ':' + code } } });
    lobby.current = c;
    c.subscribe(st => { if (st === 'SUBSCRIBED') c.track(roomMeta(ref.current, code)); });
    return () => { lobby.current = null; supabase.removeChannel(c); };
  }, [local, isHost, room?.public, code]);
  useEffect(() => {
    if (lobby.current && room?.public) lobby.current.track(roomMeta(room, code));
  }, [room, code]);

  // 봇 차례면 방장 브라우저가 대신 둔다 (동시에 여러 봇이 고르는 단계도 있음)
  useEffect(() => {
    if (!host.current || !room?.state || room.state.over) return;
    const G = GAMES[room.game];
    const w = waitingOf(G, room.state);
    const seat = w.find(p => room.seats[p]?.bot);
    if (seat == null) return;
    const delay = w.length > 1 ? 350 : room.game === 'yacht' ? 650 : 850;
    const t = setTimeout(() => {
      const r = ref.current;
      if (!r.state || r.state.over || !waitingOf(G, r.state).includes(seat)) return;
      let a = null;
      try { a = G.bot(r.state, seat); } catch (e) { console.warn(e); }
      if (!a || !apply(seat, a)) {
        if (r.game === 'rummi') apply(seat, { type: 'draw' });
        else if (r.game === 'gems') apply(seat, { type: 'pass' });
      }
    }, delay);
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
      if (r.state || r.seats.length >= G.players[1] || G.noBots) return;
      const used = new Set(r.seats.map(x => x.name));
      const name = BOT_NAMES.find(x => !used.has(x)) || '봇';
      commit({ ...r, seats: [...r.seats, { pid: 'bot' + Date.now(), name, bot: true }] });
    },
    kick(i) {
      const r = ref.current;
      if (r.state || r.seats[i]?.pid === getPid()) return;
      commit({ ...r, seats: r.seats.filter((_, k) => k !== i) });
    },
    start() {
      const r = ref.current, G = GAMES[r.game];
      if (r.seats.length < Math.max(2, G.players[0]) && !local) return;
      commit({ ...r, state: G.setup(r.seats.length, r.seats.map(x => x.name)) });
    },
    rematch() {
      const r = ref.current;
      // 다음 판은 자리를 한 칸씩 돌려서 선공을 바꾼다
      const seats = r.seats.length > 1 ? [...r.seats.slice(1), r.seats[0]] : r.seats;
      commit({ ...r, seats, state: GAMES[r.game].setup(seats.length, seats.map(x => x.name)) });
    },
    toLobby() { commit({ ...ref.current, state: null }); },
    setPublic(v) { store('hostpublic:' + code, v ? '1' : '0'); commit({ ...ref.current, public: !!v }); },
  };

  return { room, pid, mySeat, isHost, status, online, error, setError, act, join, leave, hostOps };
}

export function roomMeta(r, code) {
  const G = GAMES[r.game];
  return { code, game: r.game, host: r.seats[0]?.name || '방장', n: r.seats.length, humans: r.seats.filter(x => !x.bot).length, max: G?.players[1] || 0, started: !!r.state, ts: Date.now() };
}

// 로비 채널을 구독해서 지금 열린 공개방 목록을 받는다
export function useLobby() {
  const [rooms, setRooms] = useState([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!supabase) { setReady(true); return; }
    const c = supabase.channel('lobby', { config: { presence: { key: 'watch:' + getPid() + ':' + Math.random().toString(36).slice(2, 6) } } });
    const sync = () => {
      const st = c.presenceState();
      const list = Object.values(st).flat().filter(m => m && m.code && GAMES[m.game]);
      const byCode = {};
      list.forEach(m => { if (!byCode[m.code] || byCode[m.code].ts < m.ts) byCode[m.code] = m; });
      setRooms(Object.values(byCode).sort((a, b) => b.ts - a.ts));
      setReady(true);
    };
    c.on('presence', { event: 'sync' }, sync);
    c.subscribe(st => { if (st === 'SUBSCRIBED') setTimeout(() => setReady(true), 1500); });
    return () => { supabase.removeChannel(c); };
  }, []);
  return { rooms, ready };
}
