import Link from 'next/link';
import './globals.css';
import { SITE } from '@/lib/site';

export const metadata = {
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  description: `${SITE.tagline}. 원탁의 배신자, 궁정의 거짓말, 넘버 코드, 저택의 비밀 등 13가지 보드게임을 봇이나 친구와 웹에서 바로.`,
  openGraph: { title: SITE.name, description: SITE.tagline, locale: 'ko_KR', type: 'website' },
};

export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, themeColor: '#0d0c12' };

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Noto+Sans+KR:wght@400;500;700;900&display=swap" rel="stylesheet" />
      </head>
      <body>
        <header className="top">
          <Link href="/" className="logo">{SITE.name}</Link>
          <nav><Link href="/#games">게임</Link><Link href="/#join">방 입장</Link></nav>
        </header>
        <main>{children}</main>
        <footer className="foot">
          <p>{SITE.name} · 비영리 개인 프로젝트</p>
          <p>각 게임은 널리 알려진 놀이 방식을 바탕으로 새로 만들었으며, 특정 상품과 관계가 없습니다.</p>
        </footer>
      </body>
    </html>
  );
}
