// 게임 카드용 그림 (SVG). 이미지 파일 없이 코드로 그린다.
export default function Art({ id }) {
  if (id === 'coup') return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      {[['#7b2be0', -12, 40], ['#d6334a', 0, 80], ['#2f6fe0', 12, 120]].map(([c, r, x], k) => (
        <g key={k} transform={`translate(${x} 62) rotate(${r})`}><rect x="-22" y="-40" width="44" height="72" rx="6" fill={c} /><path d="M-10 -18 l5 -10 l5 8 l5 -8 l5 10 v6 h-20z" fill="#f5efe2" /></g>
      ))}
      <circle cx="150" cy="96" r="12" fill="#e7b54c" /><circle cx="168" cy="88" r="12" fill="#e7b54c" opacity=".8" />
    </svg>
  );
  if (id === 'liar') return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      <path d="M50 96 L62 30 H118 L130 96Z" fill="#7a1626" /><rect x="44" y="92" width="92" height="10" rx="4" fill="#4a0d17" />
      {[[140, 84, 5], [162, 70, 1]].map(([x, y, v], k) => <g key={k} transform={`translate(${x} ${y}) rotate(${k ? 12 : -8})`}><rect width="28" height="28" rx="6" fill="#f5efe2" />{(v === 1 ? [[14, 14]] : [[7, 7], [21, 7], [14, 14], [7, 21], [21, 21]]).map(([a, b], j) => <circle key={j} cx={a} cy={b} r="2.6" fill={v === 1 ? '#d6334a' : '#1d1b24'} />)}</g>)}
    </svg>
  );
  if (id === 'gems') return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      {[['#f5efe2', 50, 70], ['#2f6fe0', 82, 50], ['#1f8a4c', 114, 74], ['#d6334a', 146, 52], ['#222', 98, 92]].map(([c, x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}><path d="M0 -18 L16 -6 L10 16 H-10 L-16 -6Z" fill={c} stroke="#e7b54c" strokeWidth="2" /><path d="M-16 -6 H16 M0 -18 L-6 -6 L0 16 L6 -6Z" fill="none" stroke="#ffffff55" /></g>
      ))}
    </svg>
  );
  if (id === 'avalon') return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      <circle cx="100" cy="62" r="40" fill="#5a3a22" stroke="#e7b54c" strokeWidth="3" />
      {Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * Math.PI * 2; return <circle key={k} cx={100 + Math.cos(a) * 52} cy={62 + Math.sin(a) * 44} r="9" fill={k === 2 ? '#d6334a' : '#f5efe2'} />; })}
      <path d="M80 72 L84 48 L94 60 L100 44 L106 60 L116 48 L120 72Z" fill="#e7b54c" /><rect x="80" y="72" width="40" height="7" rx="2" fill="#e7b54c" />
    </svg>
  );
  if (id === 'clue') return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      <rect x="40" y="20" width="120" height="84" rx="6" fill="#f5efe2" /><path d="M40 20 L100 64 L160 20" fill="none" stroke="#c9bb9c" strokeWidth="3" />
      <circle cx="132" cy="80" r="20" fill="none" stroke="#1d1b24" strokeWidth="6" /><path d="M146 94 L166 112" stroke="#1d1b24" strokeWidth="8" strokeLinecap="round" />
      <text x="74" y="92" fontSize="26" fontWeight="900" fill="#d6334a">?</text>
    </svg>
  );
  if (id === 'mine') return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      <rect x="20" y="20" width="160" height="80" rx="10" fill="#3a2414" />
      <path d="M30 60 H90 V40 H140 V60 H170" fill="none" stroke="#e9d3a6" strokeWidth="14" strokeLinejoin="round" />
      <path d="M160 46 l10 -8 l10 8 l-10 10z" fill="#e7b54c" /><path d="M54 84 l16 -16 M58 70 l10 4" stroke="#aaa" strokeWidth="4" />
    </svg>
  );
  if (id === 'dream') return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      {[['#ff9a6b', '#7a2d5c', -10, 60], ['#c3a6ff', '#3a2470', 0, 100], ['#5fd0e0', '#123a6b', 10, 140]].map(([a, b, r, x], k) => (
        <g key={k} transform={`translate(${x} 62) rotate(${r})`}><rect x="-26" y="-38" width="52" height="72" rx="6" fill={b} /><circle cx="0" cy="-6" r="14" fill={a} /></g>
      ))}
    </svg>
  );
  if (id === 'sketch') return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      <rect x="36" y="16" width="128" height="90" rx="8" fill="#fffdf6" />
      <path d="M60 80 q10 -40 30 -20 t30 0 q12 -10 20 10" fill="none" stroke="#d6334a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="80" cy="46" r="8" fill="none" stroke="#2f6fe0" strokeWidth="4" /><path d="M150 90 l20 -40" stroke="#1d1b24" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
  if (id === 'coda') return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      {[0, 1, 2, 3, 4].map(k => (
        <g key={k} transform={`translate(${22 + k * 32} ${30 + (k % 2) * 6}) rotate(${(k - 2) * 4})`}>
          <rect width="28" height="44" rx="5" fill={k % 2 ? '#f2ece0' : '#1d1b24'} stroke="#e7b54c" strokeWidth={k === 2 ? 2.5 : 0} />
          <text x="14" y="30" textAnchor="middle" fontSize="20" fontWeight="900" fill={k % 2 ? '#1d1b24' : '#f2ece0'}>{k === 2 ? 7 : '?'}</text>
        </g>
      ))}
    </svg>
  );
  if (id === 'rummi') return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      {[['#d6334a', 5], ['#d6334a', 6], ['#d6334a', 7], ['#2f6fe0', 9], ['#e48a1a', 9], ['#222', 9]].map(([c, n], k) => (
        <g key={k} transform={`translate(${14 + k * 30 + (k > 2 ? 8 : 0)} ${k > 2 ? 52 : 22})`}>
          <rect width="26" height="38" rx="5" fill="#f5efe2" />
          <text x="13" y="27" textAnchor="middle" fontSize="19" fontWeight="900" fill={c}>{n}</text>
        </g>
      ))}
    </svg>
  );
  if (id === 'yacht') {
    const P = { 1: [[1, 1]], 3: [[0, 0], [1, 1], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
    return (
      <svg viewBox="0 0 200 120" aria-hidden="true">
        {[[6, 30, 26, -8], [6, 88, 48, 6], [5, 138, 24, 14], [3, 60, 70, 18]].map(([v, x, y, r], k) => (
          <g key={k} transform={`translate(${x} ${y}) rotate(${r})`}>
            <rect width="40" height="40" rx="9" fill="#f5efe2" />
            {P[v].map(([a, b], j) => <circle key={j} cx={9 + a * 11} cy={9 + b * 11} r="3.6" fill={v === 6 && k === 1 ? '#d6334a' : '#1d1b24'} />)}
          </g>
        ))}
      </svg>
    );
  }
  if (id === 'reversi') return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      <rect x="40" y="6" width="120" height="108" rx="8" fill="#1f6b48" />
      {[1, 2, 3].map(k => <line key={'h' + k} x1="40" x2="160" y1={6 + k * 27} y2={6 + k * 27} stroke="#164f35" strokeWidth="2" />)}
      {[1, 2, 3].map(k => <line key={'v' + k} y1="6" y2="114" x1={40 + k * 30} x2={40 + k * 30} stroke="#164f35" strokeWidth="2" />)}
      {[[1, 1, 0], [2, 1, 1], [1, 2, 1], [2, 2, 0], [3, 2, 0], [2, 3, 1]].map(([c, r, w], k) => (
        <circle key={k} cx={40 + c * 30 + 15} cy={6 + r * 27 - 13.5 + 27} r="11" fill={w ? '#f5efe2' : '#111'} />
      ))}
    </svg>
  );
  return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      <rect x="36" y="4" width="128" height="112" rx="6" fill="#d9a85f" />
      {[0, 1, 2, 3, 4, 5].map(k => <line key={'h' + k} x1="46" x2="154" y1={14 + k * 18.4} y2={14 + k * 18.4} stroke="#6b4a22" strokeWidth="1.3" />)}
      {[0, 1, 2, 3, 4, 5, 6].map(k => <line key={'v' + k} y1="14" y2="106" x1={46 + k * 18} x2={46 + k * 18} stroke="#6b4a22" strokeWidth="1.3" />)}
      {[[1, 4, 0], [2, 3, 0], [3, 2, 0], [4, 1, 0], [2, 4, 1], [3, 3, 1], [4, 3, 1]].map(([c, r, w], k) => (
        <circle key={k} cx={46 + c * 18} cy={14 + r * 18.4} r="7.5" fill={w ? '#f5efe2' : '#151515'} />
      ))}
    </svg>
  );
}
