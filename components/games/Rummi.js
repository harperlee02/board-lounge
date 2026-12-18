'use client';
import { useEffect, useMemo, useState } from 'react';
import { TILES, COLORS, kind, arrange, setValue, tileOrder } from '@/lib/games/rummi.js';

export function RTile({ id, onClick, sel, fresh }) {
  const t = TILES[id];
  return (
    <button className={`rt ${t.j ? 'joker' : 'c-' + t.c}${sel ? ' sel' : ''}${fresh ? ' fresh' : ''}`} onClick={onClick} disabled={!onClick}
      aria-label={t.j ? '조커' : `${{ r: '빨강', b: '파랑', y: '주황', k: '검정' }[t.c]} ${t.n}`}>
      {t.j ? '★' : t.n}
    </button>
  );
}

const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));

export default function Rummi({ s, me, act, names }) {
  const mine = !s.over && s.turn === me;
  const [work, setWork] = useState(null);
  const [sel, setSel] = useState(null);
  const [sortBy, setSortBy] = useState('color');
  const [warn, setWarn] = useState('');

  useEffect(() => {
    setWork(me >= 0 ? { table: s.table.map(x => [...x]), rack: [...s.racks[me]] } : null);
    setSel(null); setWarn('');
  }, [s, me]);

  const original = useMemo(() => new Set(s.table.flat()), [s.table]);
  const myRack = me >= 0 ? s.racks[me] : [];
  const melded = me >= 0 && s.melded[me];

  function move(id, dest) {
    setWork(w => {
      let table = w.table.map(x => x.filter(y => y !== id));
      let rack = w.rack.filter(y => y !== id);
      if (dest === 'rack') rack = [...rack, id];
      else if (dest === 'new') table = [...table, [id]];
      else table[dest] = [...table[dest], id];
      return { table: table.filter(x => x.length), rack };
    });
    setSel(null); setWarn('');
  }

  function pickTable(id) {
    if (!mine) return;
    if (original.has(id) && !melded) return setWarn('첫 등록 전에는 테이블에 있던 타일을 옮길 수 없어요');
    setSel(sel === id ? null : id);
  }

  function dropRack() {
    if (!sel || work.rack.includes(sel)) return setSel(null);
    if (!myRack.includes(sel)) return setWarn('테이블에 있던 타일은 내 손으로 가져올 수 없어요');
    move(sel, 'rack');
  }

  if (!work && me >= 0) return null;
  const table = work ? work.table : s.table;
  const rack = work ? [...work.rack].sort((a, b) => {
    if (sortBy === 'num') { const A = TILES[a], B = TILES[b]; return (A.j ? 99 : A.n) - (B.j ? 99 : B.n) || tileOrder(a) - tileOrder(b); }
    return tileOrder(a) - tileOrder(b);
  }) : [];

  const placed = work ? myRack.filter(id => !work.rack.includes(id)) : [];
  const allValid = table.every(x => kind(x));
  const newSets = table.filter(x => !s.table.some(o => sameSet(o, x)));
  const meldValue = newSets.reduce((a, x) => a + setValue(x), 0);

  return (
    <div className="rm">
      <div className="rm-opps">
        {names.map((n, p) => p !== me && (
          <span key={p} className={`chip${p === s.turn && !s.over ? ' cur' : ''}`}>{n} · {s.racks[p].length}장{s.melded[p] ? '' : ' · 등록 전'}</span>
        ))}
        <span className="chip pool">더미 {s.pool.length}장</span>
      </div>

      <div className="rm-table" aria-label="테이블">
        {table.map((set, k) => {
          const ok = kind(set);
          const shown = ok ? arrange(set) : set;
          return (
            <div key={k} className={`rm-set${ok ? '' : ' bad'}${sel && mine ? ' drop' : ''}`}
              onClick={() => mine && sel && !set.includes(sel) && move(sel, k)}>
              {shown.map(id => (
                <RTile key={id} id={id} sel={sel === id} fresh={!original.has(id)}
                  onClick={mine ? e => { e.stopPropagation(); if (sel && sel !== id && !set.includes(sel)) move(sel, k); else pickTable(id); } : null} />
              ))}
            </div>
          );
        })}
        {mine && (
          <button className={`rm-set new${sel ? ' drop' : ''}`} disabled={!sel} onClick={() => move(sel, 'new')}>
            {sel ? '여기에 새 줄 만들기' : '타일을 고른 뒤 세트나 여기를 눌러요'}
          </button>
        )}
        {!table.length && !mine && <p className="muted">아직 테이블에 놓인 타일이 없어요</p>}
      </div>

      {me >= 0 && (
        <>
          <div className="rm-info">
            {mine ? (
              <>
                <span>{placed.length ? `${placed.length}장 내려놓는 중` : '내 차례'}</span>
                {!melded && <span className={meldValue >= 30 ? 'good' : ''}>첫 등록 합계 {meldValue}/30</span>}
                {!allValid && <span className="bad">빨간 테두리 세트가 아직 올바르지 않아요</span>}
              </>
            ) : <span>{names[s.turn]} 차례</span>}
            {warn && <span className="bad">{warn}</span>}
          </div>
          <div className={`rm-rack${sel && !work.rack.includes(sel) ? ' drop' : ''}`} onClick={dropRack} aria-label="내 타일">
            {rack.map(id => (
              <RTile key={id} id={id} sel={sel === id}
                onClick={mine ? e => { e.stopPropagation(); setSel(sel === id ? null : id); } : null} />
            ))}
          </div>
          <div className="row">
            <button className="btn ghost" onClick={() => setSortBy(sortBy === 'color' ? 'num' : 'color')}>{sortBy === 'color' ? '숫자순 정렬' : '색깔순 정렬'}</button>
            {mine && <>
              <button className="btn ghost" disabled={!placed.length && table.length === s.table.length} onClick={() => { setWork({ table: s.table.map(x => [...x]), rack: [...myRack] }); setSel(null); }}>되돌리기</button>
              <button className="btn ghost" onClick={() => act({ type: 'draw' })}>{s.pool.length ? '1장 뽑고 넘기기' : '넘기기'}</button>
              <button className="btn" disabled={!placed.length || !allValid} onClick={() => act({ type: 'commit', table: work.table })}>내려놓기 확정</button>
            </>}
          </div>
        </>
      )}
    </div>
  );
}

export { COLORS };
