import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import type { GalleryItem } from '../lib/mock-data';
import { cn, formatDuration, formatNumber } from '../lib/utils';
import { ReelVideoCanvas } from './ReelVideoCanvas';

export function GalleryCard({ item }: { item: GalleryItem }) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      layoutId={`gallery-card-${item.id}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#101015] transition-colors hover:border-[#6366F1]/50"
    >
      <Link to={`/gallery/${item.id}`} className="block focus-visible:outline-none">
        <div className="relative aspect-[9/16] w-full overflow-hidden bg-[#09090B]">
          {hovered ? (
            <ReelVideoCanvas
              movie={item.movie_definition}
              fallbackImage={item.thumbnail_url}
              autoPlay
              showControls={false}
              className="h-full w-full"
            />
          ) : (
            <>
              <img
                src={item.thumbnail_url}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-black/25 to-transparent" />
              <div className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 border border-white/15 text-[#FAFAFA] opacity-85 group-hover:opacity-100 transition-opacity">
                <Play className="h-3.5 w-3.5 fill-current" />
              </div>
            </>
          )}

          {/* Bottom overlay copy */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 space-y-1.5">
            <h3 className="font-display text-lg font-bold leading-snug text-[#FAFAFA] line-clamp-2">
              {item.title}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#A1A1AA]">
              <span>{item.creator_handle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatDuration(item.duration_sec)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatNumber(item.views)} views</span>
            </div>
          </div>
        </div>
      </Link>

      <div className="flex items-center justify-between border-t border-white/[0.08] px-4 py-2.5 text-xs text-[#A1A1AA]">
        <span>{item.category}</span>
        <span className="font-mono tabular-nums text-[#71717A]">{item.remixes} remixes</span>
      </div>
    </motion.div>
  );
}

interface GalleryGridProps {
  items: GalleryItem[];
  categories: string[];
  activeCategory: string;
  onCategoryChange: (cat: string) => void;
}

export function GalleryGrid({
  items,
  categories,
  activeCategory,
  onCategoryChange,
}: GalleryGridProps) {
  return (
    <div className="space-y-8">
      <div
        role="tablist"
        aria-label="Gallery category filter"
        className="flex flex-wrap items-center gap-2"
      >
        {categories.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(cat)}
              className={cn(
                'rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                active
                  ? 'border-[#6366F1] bg-[#6366F1] text-[#FAFAFA]'
                  : 'border-white/[0.08] bg-[#101015] text-[#A1A1AA] hover:text-[#FAFAFA]'
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#101015] p-12 text-center space-y-2">
          <p className="font-display text-lg font-bold text-[#FAFAFA]">
            No reels match this category
          </p>
          <p className="text-sm text-[#A1A1AA]">
            Select another filter to browse deterministic reel templates.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <GalleryCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
