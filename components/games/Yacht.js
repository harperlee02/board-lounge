'use client';
import { Fragment, useEffect, useState } from 'react';
import { CATS, scoreFor, upper, total } from '@/lib/games/yacht.js';

const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

export function Die({ v, held, roll, onClick, disabled }) {
  return (
    <button className={`die${held ? ' held' : ''}${roll ? ' roll' : ''}`} onClick={onClick} disabled={disabled}
      aria-pressed={held} aria-label={`주사위 ${v}${held ? ', 고정됨' : ''}`}>
      {Array.from({ length: 9 }, (_, k) => <i key={k} className={PIPS[v].includes(k) ? 'on' : ''} />)}
    </button>
  );
}

export default function Yacht({ s, me, act, names }) {
  const mine = !s.over && s.turn === me;
  const [held, setHeld] = useState(s.held);
  useEffect(() => setHeld(s.held), [s.held, s.turn, s.rolls]);
  const canHold = mine && s.rolls > 0 && s.rolls < 3;
  const toggle = k => canHold && setHeld(h => h.map((x, j) => (j === k ? !x : x)));

  return (
    <div className="yt">
      <div className="yt-tray">
        <div className="yt-dice">
          {s.dice.map((v, k) => (
            <Die key={`${k}-${held[k] ? 'h' : s.rolls + '-' + s.turn}`} v={v} held={s.rolls > 0 && held[k]}
              roll={s.rolls > 0 && !held[k]} onClick={() => toggle(k)} disabled={!canHold} />
          ))}
        </div>
        <div className="yt-ctl">
          <button className="btn" disabled={!mine || s.rolls >= 3} onClick={() => act({ type: 'roll', held })}>
            {s.rolls === 0 ? '굴리기' : '다시 굴리기'} <small>{3 - s.rolls}회 남음</small>
          </button>
          <p className="muted">{mine ? (s.rolls ? '남길 주사위를 눌러 고정하고, 점수표에서 칸을 골라 적어요' : '주사위를 굴려요') : `${names[s.turn]} 차례`}</p>
        </div>
      </div>

      <div className="scroll">
        <table className="yt-sheet">
          <thead><tr><th>족보</th>{names.map((n, p) => <th key={p} className={p === s.turn && !s.over ? 'cur' : ''}>{n}</th>)}</tr></thead>
          <tbody>
            {CATS.map(([k, label], ri) => (
              <Fragment key={k}>
                <tr>
                  <td>{label}</td>
                  {s.sheets.map((sh, p) => {
                    const filled = sh[k] != null;
                    const can = mine && p === me && !filled && s.rolls > 0;
                    return (
                      <td key={p} className={filled ? 'done' : can ? 'pick' : ''}>
                        {filled ? sh[k] : can
                          ? <button onClick={() => act({ type: 'score', cat: k })} aria-label={`${label}에 ${scoreFor(k, s.dice)}점 적기`}>{scoreFor(k, s.dice)}</button>
                          : ''}
                      </td>
                    );
                  })}
                </tr>
                {ri === 5 && (
                  <tr key="bonus" className="sub"><td>보너스 <small>63↑ +35</small></td>{s.sheets.map((sh, p) => <td key={p}>{upper(sh)}/63{upper(sh) >= 63 ? ' ✓' : ''}</td>)}</tr>
                )}
              </Fragment>
            ))}
            <tr className="tot"><td>총점</td>{s.sheets.map((sh, p) => <td key={p}>{total(sh)}</td>)}</tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
