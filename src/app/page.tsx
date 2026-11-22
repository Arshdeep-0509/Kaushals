import { getHomeContent } from '@/lib/data';

export default async function HomePage() {
  const home = await getHomeContent();

  return (
    <main className="container-site section-y">
      <h1 className="text-h1">Home</h1>
      <p className="mt-4 text-body text-brown-soft">
        {home.hero.length} hero slides · {home.categories.length} categories ·{' '}
        {home.newArrivals.length} new arrivals · {home.bestsellers.length} bestsellers ·{' '}
        {home.instagram.length} Instagram posts
      </p>
    </main>
  );
}
