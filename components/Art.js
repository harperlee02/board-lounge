// 게임 카드용 그림 (SVG). 이미지 파일 없이 코드로 그린다.
export default function Art({ id }) {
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
