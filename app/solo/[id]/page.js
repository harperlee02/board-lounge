import RoomView from '@/components/RoomView';

export const metadata = { title: '혼자하기', robots: { index: false } };

export default async function Solo({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const bots = Number.parseInt(sp?.bots ?? '1', 10);
  return <RoomView key={id + bots} local gameId={id} bots={Number.isFinite(bots) ? bots : 1} />;
}
