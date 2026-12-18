import { notFound } from 'next/navigation';
import { GAMES, LIST } from '@/lib/games/index.js';
import Art from '@/components/Art';
import { StartPanel } from '@/components/Start';

export function generateStaticParams() { return LIST.map(g => ({ id: g.id })); }

export async function generateMetadata({ params }) {
  const { id } = await params;
  const g = GAMES[id];
  return g ? { title: g.name, description: g.tagline } : {};
}

export default async function GamePage({ params }) {
  const { id } = await params;
  const g = GAMES[id];
  if (!g) notFound();
  return (
    <div className="gpage">
      <section className={`ghead k-${g.id}`}>
        <div>
          <p className="eyebrow">{g.players[0] === g.players[1] ? `${g.players[0]}인` : `${g.players[0]}~${g.players[1]}인`}</p>
          <h1>{g.name}</h1>
          <p className="lead">{g.tagline}</p>
        </div>
        <div className="ghead-art"><Art id={g.id} /></div>
      </section>
      <StartPanel game={{ id: g.id, players: g.players, noBots: !!g.noBots }} />
      <section className="rules">
        <h2>규칙</h2>
        <ol>{g.rules.map((r, k) => <li key={k}>{r}</li>)}</ol>
      </section>
    </div>
  );
}
