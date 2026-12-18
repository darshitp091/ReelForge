import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import * as Tabs from '@radix-ui/react-tabs';
import { ArrowLeft, Check, Copy, GitFork } from 'lucide-react';
import type { GalleryItem } from '../lib/mock-data';
import { getGalleryItemById } from '../lib/data/reels';
import { formatDateShort, formatDuration, formatNumber, cn } from '../lib/utils';
import { ReelVideoCanvas } from '../components/ReelVideoCanvas';
import { LiveCompositionPane } from '../components/LiveCompositionPane';
import { MagneticButton } from '../components/MagneticButton';

export function GalleryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<GalleryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getGalleryItemById(id).then((found) => {
      setItem(found ?? null);
      setLoading(false);
    });
  }, [id]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShared(true);
      setTimeout(() => setShared(false), 1800);
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-20">
        <div className="h-[420px] rounded-xl border border-white/[0.08] bg-[#101015] animate-pulse" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-[720px] px-5 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#FAFAFA]">Reel not found</h1>
        <p className="text-sm text-[#A1A1AA]">
          This public gallery item may have been removed or made private.
        </p>
        <Link
          to="/gallery"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#818CF8]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Gallery</span>
        </Link>
      </div>
    );
  }

  const canvasW = item.movie_definition.width || 1080;
  const canvasH = item.movie_definition.height || 1920;
  const isLandscape = canvasW > canvasH;

  return (
    <div className="bg-[#09090B] py-12 lg:py-20">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 space-y-10">
        <Link
          to="/gallery"
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Public Gallery</span>
        </Link>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
          {/* Player column with shared layoutId */}
          <div className="lg:col-span-5 flex justify-center">
            <motion.div
              layoutId={`gallery-card-${item.id}`}
              style={{ aspectRatio: `${canvasW} / ${canvasH}` }}
              className={cn(
                'rounded-[28px] border border-white/[0.12] bg-[#101015] p-2 shadow-2xl',
                isLandscape ? 'w-full max-w-[460px]' : 'w-[290px] sm:w-[320px]'
              )}
            >
              <ReelVideoCanvas
                movie={item.movie_definition}
                fallbackImage={item.thumbnail_url}
                autoPlay
                showControls
                className="h-full w-full rounded-[22px]"
              />
            </motion.div>
          </div>

          {/* Metadata + Visible Code Tab */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                <span>{item.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatDuration(item.duration_sec)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatNumber(item.views)} views</span>
                <span aria-hidden="true">·</span>
                <span>{formatDateShort(item.created_at)}</span>
              </div>

              <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-4xl">
                {item.title}
              </h1>

              <p className="text-sm text-[#A1A1AA]">
                Created by <span className="text-[#FAFAFA] font-medium">{item.creator_name}</span>{' '}
                ({item.creator_handle}) · {item.remixes} remixes
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <MagneticButton
                  onClick={() => navigate(`/studio/create?remix=${item.id}`)}
                  className="px-5 py-2.5"
                >
                  <GitFork className="h-4 w-4" />
                  <span>Remix in Studio</span>
                </MagneticButton>

                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-[#101015] px-4 py-2.5 text-sm font-medium text-[#FAFAFA] hover:bg-[#17171E] transition-colors cursor-pointer"
                >
                  {shared ? (
                    <>
                      <Check className="h-4 w-4 text-[#10B981]" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Share Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <Tabs.Root defaultValue="code" className="space-y-4">
              <Tabs.List className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#101015] p-1">
                <Tabs.Trigger
                  value="code"
                  className={cn(
                    'rounded-md px-4 py-2 text-xs font-semibold transition-colors cursor-pointer',
                    'text-[#A1A1AA] data-[state=active]:bg-[#6366F1] data-[state=active]:text-[#FAFAFA]'
                  )}
                >
                  Code (movie_definition)
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="script"
                  className={cn(
                    'rounded-md px-4 py-2 text-xs font-semibold transition-colors cursor-pointer',
                    'text-[#A1A1AA] data-[state=active]:bg-[#6366F1] data-[state=active]:text-[#FAFAFA]'
                  )}
                >
                  Source Script
                </Tabs.Trigger>
              </Tabs.List>

              <Tabs.Content value="code">
                <LiveCompositionPane
                  value={item.movie_definition}
                  readOnly
                  title={`${item.id}.movie_definition.json`}
                  height="420px"
                />
              </Tabs.Content>

              <Tabs.Content value="script">
                <div className="rounded-xl border border-white/[0.08] bg-[#101015] p-6 space-y-3">
                  <p className="font-mono text-xs text-[#818CF8]">Narration & Prompt Input</p>
                  <p className="text-base leading-relaxed text-[#FAFAFA]">{item.script}</p>
                </div>
              </Tabs.Content>
            </Tabs.Root>
          </div>
        </div>
      </div>
    </div>
  );
}
