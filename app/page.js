import Link from 'next/link';
import { LIST, GAMES, CATEGORIES } from '@/lib/games/index.js';
import { SITE } from '@/lib/site';
import Art from '@/components/Art';
import { JoinBox } from '@/components/Start';
import OpenRooms from '@/components/OpenRooms';

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>{SITE.name}</h1>
          <p className="lead">{SITE.tagline}. 심리전, 추리, 전략, 그림 게임까지 {LIST.length}가지 보드게임을 봇이나 친구와 바로 즐겨요.</p>
          <div className="row left">
            <Link className="btn" href="/g/avalon">원탁의 배신자 해보기</Link>
            <a className="btn ghost" href="#join">코드로 입장</a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="felt"><Art id="coda" /><Art id="yacht" /></div>
        </div>
      </section>

      <OpenRooms />

      <section id="games" className="games">
        <h2>게임 고르기</h2>
        {CATEGORIES.map(cat => (
          <div key={cat.title} className="cat">
            <h3>{cat.title}</h3>
            <div className="cards">
              {cat.ids.map(id => GAMES[id]).map(g => (
                <Link key={g.id} href={`/g/${g.id}`} className={`card k-${g.id}`}>
                  <div className="card-art"><Art id={g.id} /></div>
                  <div className="card-body">
                    <b>{g.name}</b>
                    <span>{g.tagline}</span>
                    <small>{g.players[0] === g.players[1] ? `${g.players[0]}인` : `${g.players[0]}~${g.players[1]}인`}{g.noBots ? ' · 친구끼리' : ''}</small>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section id="join" className="joinwrap">
        <div>
          <h2>친구가 만든 방에 들어가기</h2>
          <p className="muted">받은 링크를 누르거나 방 코드 다섯 글자를 입력하세요. 로그인은 필요 없어요.</p>
        </div>
        <JoinBox />
      </section>
    </>
  );
}
