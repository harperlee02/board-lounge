'use client';
import { useEffect, useState } from 'react';

function Tile({ t, show, mine, drawn, onClick, picked, small }) {
  const face = t.open || show ? t.n : '?';
  return (
    <button className={`cd-tile c-${t.c}${t.open ? ' open' : ''}${drawn ? ' drawn' : ''}${picked ? ' picked' : ''}${small ? ' sm' : ''}`}
      onClick={onClick} disabled={!onClick}
      aria-label={`${t.c === 'b' ? '검정' : '하양'} ${t.open || show ? t.n : '숨김'}${t.open ? ', 공개됨' : ''}`}>
      <b>{face}</b>
      {mine && t.open && <em>공개</em>}
    </button>
  );
}

export default function Coda({ s, me, act, names }) {
  const mine = !s.over && s.turn === me;
  const [pick, setPick] = useState(null);
  useEffect(() => setPick(null), [s]);

  const order = me >= 0 ? [...Array(s.n).keys()].filter(p => p !== me) : [...Array(s.n).keys()];
  const last = s.last;
  let log = '';
  if (last && !last.stop) {
    const t = s.hands[last.target]?.[last.idx];
    log = `${names[last.by]} → ${names[last.target]}의 ${t?.c === 'w' ? '하양' : '검정'} 타일을 ${last.n}(으)로 추리: ${last.ok ? '정답!' : '틀림'}`;
    if (!last.ok && last.revealed) log += ` · ${names[last.by]}의 타일 하나가 공개됨`;
  } else if (last?.stop) log = `${names[last.by]}이(가) 추리를 멈췄어요`;

  const out = p => !s.hands[p].some(t => !t.open);

  return (
    <div className="cd">
      <div className="cd-opps">
        {order.map(p => (
          <div key={p} className={`cd-row${p === s.turn && !s.over ? ' cur' : ''}${out(p) ? ' out' : ''}`}>
            <span className="cd-name">{names[p]}{out(p) ? ' · 탈락' : ''}</span>
            <div className="cd-tiles">
              {s.hands[p].map((t, i) => (
                <Tile key={t.id} t={t} show={false} picked={pick?.target === p && pick?.idx === i}
                  onClick={mine && !t.open && !out(p) ? () => setPick({ target: p, idx: i }) : null} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="cd-mid">
        <span className="pool">더미 {s.pool.length}장</span>
        <p className="cd-log" aria-live="polite">{log || '상대 타일을 눌러 숫자를 추리하세요'}</p>
      </div>

      {pick && mine && (
        <div className="cd-pick">
          <p>{names[pick.target]}의 이 타일은 몇일까?</p>
          <div className="nums">
            {Array.from({ length: 12 }, (_, n) => (
              <button key={n} className={`num c-${s.hands[pick.target][pick.idx].c}`}
                onClick={() => act({ type: 'guess', target: pick.target, idx: pick.idx, n })}>{n}</button>
            ))}
          </div>
        </div>
      )}

      {me >= 0 && (
        <div className={`cd-row me${me === s.turn && !s.over ? ' cur' : ''}`}>
          <span className="cd-name">내 타일 {s.turn === me && s.drawn ? '· 빛나는 타일이 이번에 가져온 것' : ''}</span>
          <div className="cd-tiles">
            {s.hands[me].map(t => <Tile key={t.id} t={t} show mine drawn={s.turn === me && t.id === s.drawn} />)}
          </div>
        </div>
      )}

      {mine && (
        <div className="row">
          {s.phase === 'more'
            ? <><span className="muted">맞혔어요! 더 추리하거나 멈출 수 있어요</span><button className="btn ghost" onClick={() => act({ type: 'stop' })}>여기서 멈추기</button></>
            : <span className="muted">이번 턴엔 최소 한 번 추리해야 해요</span>}
        </div>
      )}
    </div>
  );
}
