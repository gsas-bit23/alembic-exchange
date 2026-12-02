// Home: the vial shelf, element drawer and portfolio summary (Req 1.1, 5.3).
// Server component; interactivity lives in HomeClient.
import { HomeClient } from '@/components/HomeClient';

export default function Home() {
  return (
    <main className="flex flex-col gap-4 px-2 py-4">
      <h1 className="text-center font-display text-3xl font-bold tracking-wide text-candle">
        The Alembic Exchange
      </h1>
      <p className="mx-auto max-w-2xl text-center text-bone">
        Browse the shelf of elemental vials. Select a glowing vial to inspect its
        price and trade with your gold crowns.
      </p>
      <HomeClient />
    </main>
  );
}
