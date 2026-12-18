import Matcher from '@/components/Matcher';

export const metadata = { title: '랜덤 매칭', robots: { index: false } };

export default async function Match({ params }) {
  const { id } = await params;
  return <Matcher key={id} gameId={id} />;
}
