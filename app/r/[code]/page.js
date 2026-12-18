import RoomView from '@/components/RoomView';

export const metadata = { title: '게임 방', robots: { index: false } };

export default async function Room({ params }) {
  const { code } = await params;
  const c = decodeURIComponent(code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return <RoomView key={c} code={c} />;
}
