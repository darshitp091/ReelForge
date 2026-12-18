import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Play } from 'lucide-react';
import type { GalleryItem } from '../lib/mock-data';
import { getGalleryItems } from '../lib/data/reels';
import { Loader } from '../components/Loader';
import { MagneticButton } from '../components/MagneticButton';
import { TryItBar } from '../components/TryItBar';
import { MarqueeStrip } from '../components/MarqueeStrip';
import { PinnedHowItWorks } from '../components/PinnedHowItWorks';
import { BentoFeatureGrid } from '../components/BentoFeatureGrid';
import { GalleryCard } from '../components/GalleryGrid';

export function HomePage() {
  const [gallery, setGallery] = useState<GalleryItem[]>([]);

  useEffect(() => {
    getGalleryItems().then((items) => setGallery(items.slice(0, 6)));
  }, []);

  return (
    <>
      <Loader />

      {/* Above-the-Fold AI Video Playground Workbench */}
      <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#09090B] pt-8 pb-16 lg:pt-12 lg:pb-24">
        <div className="mx-auto max-w-[1360px] px-5 sm:px-8 space-y-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-end">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-[#A1A1AA]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#6366F1]" aria-hidden="true" />
                <span>DEAPI AI ENGINE · ADAPTIVE RATIOS · 60 FPS</span>
              </div>
              <h1 className="font-display text-[clamp(2.4rem,5.2vw,4.5rem)] font-extrabold leading-[0.96] tracking-tight text-[#FAFAFA] [text-wrap:balance]">
                Write the prompt. Render{' '}
                <span className="text-[#818CF8]">any frame</span> to spec.
              </h1>
              <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[#A1A1AA]">
                Direct from text, stills, or video into crisp 9:16, 16:9, 1:1, or custom dimensions
                backed by deAPI diffusion synthesis and auditable JSON timelines.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap items-center gap-3 lg:justify-end">
              <MagneticButton to="/studio/create" className="px-6 py-3">
                <span>Open Playground</span>
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
              <Link
                to="/gallery"
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-[#101015] px-5 py-3 text-sm font-semibold text-[#FAFAFA] hover:border-[#6366F1]/50 hover:bg-[#17171E] transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Watch Reels</span>
              </Link>
            </div>
          </div>

          <TryItBar embedded />
        </div>
      </section>

      <MarqueeStrip />

      {/* Public Gallery Showcase */}
      <section
        aria-labelledby="gallery-preview-heading"
        className="border-b border-white/[0.08] bg-[#09090B] py-20 lg:py-24"
      >
        <div className="mx-auto max-w-[1360px] px-5 sm:px-8 space-y-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2 max-w-2xl">
              <p className="font-mono text-xs text-[#818CF8]">Director Showcase</p>
              <h2
                id="gallery-preview-heading"
                className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-5xl [text-wrap:balance]"
              >
                Hover to play. Fork the exact JSON.
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FAFAFA] hover:text-[#818CF8] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Browse all public cuts</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((item) => (
              <GalleryCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      <PinnedHowItWorks />

      <BentoFeatureGrid />

      {/* Closing Band */}
      <section className="bg-[#101015] py-20 lg:py-24 border-t border-white/[0.08]">
        <div className="mx-auto max-w-[920px] px-5 text-center space-y-6">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-5xl [text-wrap:balance]">
            Ready to generate your next video?
          </h2>
          <p className="mx-auto max-w-lg text-sm sm:text-base text-[#A1A1AA]">
            Open the Studio playground, pick any aspect ratio or resolution, and render crisp MP4
            masters in seconds.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
            <MagneticButton to="/studio/create" className="px-7 py-3.5">
              <span>Launch Studio</span>
              <ArrowRight className="h-4 w-4" />
            </MagneticButton>
            <Link
              to="/pricing"
              className="rounded-lg border border-white/[0.12] bg-[#17171E] px-6 py-3.5 text-sm font-semibold text-[#FAFAFA] hover:border-[#6366F1]/50 transition-colors"
            >
              View Plans
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
