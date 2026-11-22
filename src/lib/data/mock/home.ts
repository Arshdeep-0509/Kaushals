import { INSTAGRAM_URL, ROUTES } from '@/lib/constants';
import type { HeroSlide, HomeContent, Image, InstagramPost } from '@/lib/types';

import { toCardData } from '../mappers';
import { mockCollections, publicCollection } from './collections';
import { mockProducts } from './products';

function placeholder(label: string, width: number, height: number, alt = label): Image {
  return { url: null, alt, width, height, label };
}

function productsByHandle(handles: string[]) {
  return handles.map((handle) => {
    const product = mockProducts.find((p) => p.handle === handle);
    if (!product) throw new Error(`Mock home references unknown product "${handle}"`);
    return toCardData(product);
  });
}

function collection(handle: string) {
  const found = mockCollections.find((c) => c.handle === handle);
  if (!found) throw new Error(`Mock home references unknown collection "${handle}"`);
  return publicCollection(found);
}

/* Crop sizes come from the blueprints (desktop/Main, tablet/THome, mobile/MHome). */
const hero: HeroSlide[] = [1, 2, 3].map((n) => ({
  id: `hero-${n}`,
  eyebrow: 'New collection · [Season]',
  title: 'Grace, woven in gold',
  subtitle: '[One line introducing the collection — fabric, mood, occasion.]',
  ctaLabel: 'Shop the collection',
  ctaHref: ROUTES.collection('new-arrivals'),
  secondaryLabel: 'View lookbook',
  secondaryHref: ROUTES.collection('festive'),
  media: {
    type: 'image',
    desktop: placeholder(`Hero slide ${n} · image or video · 1920×1080`, 1920, 1080),
    tablet: placeholder(`Hero slide ${n} · image or video · 1668×2085 (4:5)`, 1668, 2085),
    mobile: placeholder(`Hero slide ${n} · image or video · 1080×1350 (4:5)`, 1080, 1350),
  },
}));

const instagram: InstagramPost[] = Array.from({ length: 6 }, (_, i) => {
  const kind = i < 4 ? 'reel' : 'post';
  const width = 1080;
  const height = kind === 'reel' ? 1920 : 1350;
  return {
    id: `ig-${i + 1}`,
    kind,
    image: placeholder(
      `Instagram ${kind} ${i + 1} · ${kind === 'reel' ? '9:16' : '4:5'}`,
      width,
      height,
    ),
    href: INSTAGRAM_URL,
  };
});

export const mockHome: HomeContent = {
  sectionCopy: {
    categories: { eyebrow: 'The collections', title: 'Shop by Category' },
    newArrivals: {
      eyebrow: 'Just in',
      title: 'New Arrivals',
      action: { label: 'View all', href: ROUTES.collection('new-arrivals') },
    },
  },
  hero,
  categories: ['kurti', 'lehenga', 'saree'].map(collection),
  newArrivals: productsByHandle([
    'kurti-blush-cotton-03',
    'lehenga-ivory-raw-silk-01',
    'kurti-ivory-chanderi-01',
    'saree-ivory-banarasi-01',
  ]),
  editorial: {
    eyebrow: 'The craft',
    title: 'Made by hand, worn with heart',
    body: '[Editorial paragraph — two or three sentences about the artisans, the techniques and the time each piece takes.]',
    ctaLabel: 'Our story',
    ctaHref: ROUTES.page('about'),
    image: placeholder('Editorial · craft · 4:5', 1200, 1500),
  },
  occasions: (['everyday', 'festive', 'wedding', 'work'] as const).map((handle) => {
    const c = collection(handle);
    return { label: c.title, href: ROUTES.collection(handle), image: c.image };
  }),
  bestsellers: productsByHandle([
    'kurti-gold-tissue-05',
    'saree-maroon-georgette-05', // Sale
    'lehenga-maroon-velvet-02',
    'kurti-brown-handloom-06', // Sold out
  ]),
  promises: [
    { icon: 'HandHeart', title: 'Handcrafted', text: '[Short line about handwork.]' },
    {
      icon: 'Truck',
      title: 'Free shipping above ₹[AMOUNT]',
      text: '[Short line about delivery times across India.]',
    },
    {
      icon: 'RotateCcw',
      title: 'Easy returns within [X] days',
      text: '[Short line about the returns process.]',
    },
    { icon: 'ShieldCheck', title: 'Secure payment', text: 'UPI, cards, COD' },
  ],
  instagram,
};
