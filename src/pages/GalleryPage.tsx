import { useEffect, useState } from 'react';
import type { GalleryItem } from '../lib/mock-data';
import { getGalleryItems } from '../lib/data/reels';
import { GalleryGrid } from '../components/GalleryGrid';

const CATEGORIES = [
  'All',
  'Product Launch',
  'Architecture',
  'Culinary',
  'Live Events',
  'Editorial',
  'Education',
];

export function GalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [category, setCategory] = useState('All');

  useEffect(() => {
    getGalleryItems(category).then(setItems);
  }, [category]);

  return (
    <div className="bg-[#050505] pb-24">
      <section className="border-b border-white/[0.08] py-16 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 space-y-4">
          <p className="font-mono text-xs text-[#D4FF38]">Public Gallery</p>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-6xl [text-wrap:balance]">
            Hover to preview. Open to inspect the JSON.
          </h1>
          <p className="max-w-2xl text-base text-[#A1A1AA]">
            Every reel below exposes its literal movie definition so you can study the timing or
            remix it straight into Studio.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 sm:px-8 pt-12">
        <GalleryGrid
          items={items}
          categories={CATEGORIES}
          activeCategory={category}
          onCategoryChange={setCategory}
        />
      </section>
    </div>
  );
}
