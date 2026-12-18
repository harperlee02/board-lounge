'use client';
import { useEffect, useRef, useState } from 'react';
import { bookFor, stepKind, SIZE, MAX_POINTS } from '@/lib/games/sketch.js';

const COLORS = ['#1d1b24', '#d6334a', '#2f6fe0', '#1f8a4c', '#e48a1a', '#ffffff'];

export function Drawing({ strokes }) {
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="sk-view" aria-label="그림">
      <rect width={SIZE} height={SIZE} fill="#fffdf6" />
      {strokes.map((st, i) => (
        <polyline key={i} points={st.p.length === 2 ? `${st.p[0]},${st.p[1]} ${st.p[0] + 0.1},${st.p[1]}` : st.p.join(' ')} fill="none" stroke={st.c} strokeWidth={st.w || 3} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

function Canvas({ onSubmit }) {
  const [strokes, setStrokes] = useState([]);
  const [color, setColor] = useState(COLORS[0]);
  const [width, setWidth] = useState(3);
  const cur = useRef(null);
  const svg = useRef(null);
  const used = strokes.reduce((a, x) => a + x.p.length / 2, 0);

  const pos = e => {
    const r = svg.current.getBoundingClientRect();
    return [Math.max(0, Math.min(SIZE, Math.round(((e.clientX - r.left) / r.width) * SIZE))), Math.max(0, Math.min(SIZE, Math.round(((e.clientY - r.top) / r.height) * SIZE)))];
  };
  const down = e => {
    if (used >= MAX_POINTS) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = pos(e);
    cur.current = { c: color, w: width, p: [x, y] };
    setStrokes(s => [...s, cur.current]);
  };
  const move = e => {
    if (!cur.current) return;
    const [x, y] = pos(e);
    const p = cur.current.p;
    const lx = p[p.length - 2], ly = p[p.length - 1];
    if (Math.abs(x - lx) + Math.abs(y - ly) < 3 || used >= MAX_POINTS) return;
    cur.current = { ...cur.current, p: [...p, x, y] };
    setStrokes(s => [...s.slice(0, -1), cur.current]);
  };
  const up = () => { cur.current = null; };

  return (
    <div className="sk-canvas">
      <svg ref={svg} viewBox={`0 0 ${SIZE} ${SIZE}`} className="sk-draw" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} aria-label="그림판">
        <rect width={SIZE} height={SIZE} fill="#fffdf6" />
        {strokes.map((st, i) => <polyline key={i} points={st.p.length === 2 ? `${st.p[0]},${st.p[1]} ${st.p[0] + 0.1},${st.p[1]}` : st.p.join(' ')} fill="none" stroke={st.c} strokeWidth={st.w} strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
      <div className="sk-tools">
        {COLORS.map(c => <button key={c} className={`swatch-btn${color === c ? ' on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={c === '#ffffff' ? '지우개(흰색)' : '색 선택'} />)}
        <button className={`btn ghost${width === 3 ? ' on' : ''}`} onClick={() => setWidth(w => (w === 3 ? 8 : 3))}>{width === 3 ? '가는 펜' : '굵은 펜'}</button>
        <button className="btn ghost" onClick={() => setStrokes(s => s.slice(0, -1))} disabled={!strokes.length}>되돌리기</button>
        <button className="btn ghost" onClick={() => setStrokes([])} disabled={!strokes.length}>전부 지우기</button>
      </div>
      <div className="sk-meter"><i style={{ width: `${Math.min(100, (used / MAX_POINTS) * 100)}%` }} /><small>잉크 {Math.round(Math.min(100, (used / MAX_POINTS) * 100))}%</small></div>
      <button className="btn" disabled={!strokes.length} onClick={() => onSubmit(strokes.map(x => ({ c: x.c, w: x.w, p: x.p })))}>그림 제출</button>
    </div>
  );
}

export default function Sketch({ s, me, act, names, myTurn }) {
  const [text, setText] = useState('');
  useEffect(() => setText(''), [s.step]);

  if (s.over) {
    return (
      <div className="sk-books">
        {s.books.map((b, i) => (
          <div key={i} className="sk-book">
            <p className="sk-title"><b>{names[i]}</b>의 그림책 · 시작 단어 “{b[0].text}”</p>
            <div className="sk-pages">
              {b.slice(1).map((pg, k) => (
                <div key={k} className="sk-page">
                  <small>{names[pg.by]}</small>
                  {pg.kind === 'draw' ? <Drawing strokes={pg.strokes} /> : <b className="sk-guess">“{pg.text}”</b>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const kind = stepKind(s.step);
  const book = me >= 0 ? s.books[bookFor(s, me, s.step)] : null;
  const prev = book ? book[s.step - 1] : null;

  return (
    <div className="sk">
      <p className="sk-step">{s.step}/{s.n} 단계 · {kind === 'draw' ? '그리기' : '추측하기'} · 제출 {s.subs.length}/{s.n}</p>
      {me < 0 && <p className="muted">관전 중이에요. 끝나면 모든 그림책이 공개돼요.</p>}
      {me >= 0 && !myTurn && <p className="cl-box">제출 완료! 다른 사람을 기다리는 중…</p>}
      {me >= 0 && myTurn && kind === 'draw' && (
        <>
          <p className="sk-prompt">그릴 것: <b>{prev?.text}</b> <small className="muted">(글자·숫자는 쓰지 말기)</small></p>
          <Canvas key={s.step} onSubmit={strokes => act({ type: 'draw', strokes })} />
        </>
      )}
      {me >= 0 && myTurn && kind === 'guess' && prev && (
        <>
          <p className="sk-prompt">이 그림은 무엇일까?</p>
          <Drawing strokes={prev.strokes} />
          <form className="row" onSubmit={e => { e.preventDefault(); if (text.trim()) act({ type: 'guess', text }); }}>
            <input id="sk-guess" value={text} maxLength={30} onChange={e => setText(e.target.value)} placeholder="정답이라고 생각하는 단어" aria-label="추측" />
            <button className="btn" disabled={!text.trim()}>추측 제출</button>
          </form>
        </>
      )}
    </div>
  );
}
