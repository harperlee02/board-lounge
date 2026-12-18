// 꿈의 그림 카드: 모티프 16종 × 분위기 6종을 코드로 그린 오리지널 그림
import { cardInfo } from '@/lib/games/dream.js';

const MOOD = [
  { bg: ['#ff9a6b', '#7a2d5c'], ink: '#2b0f2a', glow: '#ffd27a' },   // 노을
  { bg: ['#5fd0e0', '#123a6b'], ink: '#0a1d3a', glow: '#d6f6ff' },   // 바다
  { bg: ['#9ad48a', '#1f4a2c'], ink: '#0f2416', glow: '#f3ffd0' },   // 숲
  { bg: ['#c3a6ff', '#3a2470'], ink: '#1b0f3a', glow: '#fff1a8' },   // 꿈
  { bg: ['#ffcf4d', '#b3241e'], ink: '#3a0a06', glow: '#fff5c2' },   // 불꽃
  { bg: ['#e8f2ff', '#7d92b8'], ink: '#1d2740', glow: '#ffffff' },   // 겨울
];

function Deco({ mood, c }) {
  if (mood === 0) return <g opacity=".5"><circle cx="78" cy="112" r="30" fill={c.glow} /><path d="M0 118 Q30 104 60 116 T120 112 V140 H0Z" fill={c.ink} opacity=".5" /></g>;
  if (mood === 1) return <g opacity=".55" fill="none" stroke={c.glow} strokeWidth="2">{[100, 112, 124].map(y => <path key={y} d={`M-5 ${y} q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0`} />)}</g>;
  if (mood === 2) return <g opacity=".5" fill={c.ink}>{[8, 30, 84, 104].map((x, i) => <path key={i} d={`M${x} 140 l10 -${40 + i * 6} l10 ${40 + i * 6}Z`} />)}</g>;
  if (mood === 3) return <g fill={c.glow}>{[[14, 18], [86, 26], [20, 100], [92, 110], [60, 14], [40, 128]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.6 : 2.6} opacity=".8" />)}<circle cx="80" cy="40" r="18" fill="none" stroke={c.glow} strokeDasharray="3 5" opacity=".6" /></g>;
  if (mood === 4) return <g opacity=".55" fill={c.glow}>{[10, 40, 72, 100].map((x, i) => <path key={i} d={`M${x} 140 q8 -22 0 -40 q14 16 8 40Z`} />)}</g>;
  return <g fill={c.glow} opacity=".85">{[[12, 20], [40, 10], [70, 22], [96, 12], [24, 60], [90, 70], [16, 118], [104, 126]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" />)}<path d="M0 124 Q40 114 70 124 T120 122 V140 H0Z" fill="#fff" opacity=".7" /></g>;
}

function Motif({ m, c }) {
  const f = c.ink, g = c.glow;
  switch (m) {
    case 0: return <g><circle cx="60" cy="62" r="28" fill={g} /><circle cx="72" cy="54" r="24" fill={c.bg[1]} /></g>;
    case 1: return <g fill="none" stroke={f} strokeWidth="7" strokeLinecap="round"><circle cx="44" cy="52" r="14" /><path d="M56 62 L86 92 M74 80 l8 -8 M80 86 l6 -6" /></g>;
    case 2: return <g><rect x="38" y="30" width="44" height="72" rx="22" fill={f} /><rect x="44" y="38" width="32" height="64" rx="16" fill={g} opacity=".9" /><circle cx="70" cy="72" r="3" fill={f} /></g>;
    case 3: return <g fill={f}><path d="M26 66 Q56 36 86 66 Q56 96 26 66Z" /><path d="M86 66 l16 -14 v28z" /><circle cx="42" cy="62" r="3.5" fill={g} /></g>;
    case 4: return <g><rect x="55" y="66" width="10" height="38" fill={f} /><circle cx="60" cy="52" r="26" fill={f} /><circle cx="48" cy="44" r="6" fill={g} opacity=".6" /></g>;
    case 5: return <g><path d="M22 64 Q60 26 98 64 Q60 102 22 64Z" fill={g} /><circle cx="60" cy="64" r="16" fill={f} /><circle cx="54" cy="58" r="5" fill={g} /></g>;
    case 6: return <path d="M60 26 L69 52 L96 52 L74 68 L82 94 L60 78 L38 94 L46 68 L24 52 L51 52Z" fill={g} stroke={f} strokeWidth="2" />;
    case 7: return <g><path d="M30 64 L60 38 L90 64 V100 H30Z" fill={f} /><rect x="54" y="76" width="14" height="24" fill={g} /><rect x="38" y="70" width="10" height="10" fill={g} /></g>;
    case 8: return <g fill={f}><path d="M24 70 Q44 44 62 64 Q76 40 100 50 Q80 58 72 72 Q56 84 24 70Z" /><circle cx="90" cy="54" r="2" fill={g} /></g>;
    case 9: return <g><path d="M26 76 H96 L84 96 H38Z" fill={f} /><path d="M60 30 V74 M60 32 L88 70 H60" fill={g} stroke={f} strokeWidth="3" /></g>;
    case 10: return <g><path d="M14 104 L50 40 L70 72 L82 56 L108 104Z" fill={f} /><path d="M50 40 L58 54 L44 54Z" fill={g} /></g>;
    case 11: return <g><circle cx="60" cy="64" r="32" fill={g} stroke={f} strokeWidth="5" /><path d="M60 64 V42 M60 64 L76 72" stroke={f} strokeWidth="5" strokeLinecap="round" /></g>;
    case 12: return <path d="M24 104 V90 H40 V76 H56 V62 H72 V48 H88 V34 H100 V104Z" fill={f} />;
    case 13: return <g><path d="M24 64 Q60 18 96 64Z" fill={f} /><path d="M60 64 V96 q0 8 -8 8" fill="none" stroke={f} strokeWidth="5" strokeLinecap="round" /></g>;
    case 14: return <g><rect x="44" y="44" width="32" height="44" rx="6" fill={f} /><rect x="50" y="52" width="20" height="28" rx="4" fill={g} /><path d="M52 44 Q60 30 68 44" fill="none" stroke={f} strokeWidth="4" /></g>;
    default: return <g><ellipse cx="60" cy="54" rx="24" ry="28" fill={g} stroke={f} strokeWidth="3" /><path d="M60 82 Q54 96 62 108" fill="none" stroke={f} strokeWidth="2" /></g>;
  }
}

export default function DreamCard({ id, onClick, sel, dim, tag }) {
  const { motif, mood } = cardInfo(id);
  const c = MOOD[mood];
  const gid = `dg${id}`;
  return (
    <button className={`dcard${sel ? ' sel' : ''}${dim ? ' dim' : ''}`} onClick={onClick} disabled={!onClick} aria-label="그림 카드">
      <svg viewBox="0 0 120 140" aria-hidden="true">
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c.bg[0]} /><stop offset="1" stopColor={c.bg[1]} /></linearGradient></defs>
        <rect width="120" height="140" fill={`url(#${gid})`} />
        <Deco mood={mood} c={c} />
        <g transform="translate(0 4)"><Motif m={motif} c={c} /></g>
      </svg>
      {tag && <span className="dtag">{tag}</span>}
    </button>
  );
}
