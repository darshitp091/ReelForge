import { useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import type { ActivityItem, Reel, ScheduleItem } from '../../lib/mock-data';
import { cn, formatDateShort, formatRelativeTime } from '../../lib/utils';
import { ReelVideoCanvas } from '../ReelVideoCanvas';
import { LiveCompositionPane } from '../LiveCompositionPane';
import { Link } from 'react-router-dom';

interface ReelTabsProps {
  reel: Reel;
  activities: ActivityItem[];
  schedules: ScheduleItem[];
  onMovieUpdate?: (jsonStr: string) => void;
}

export function ReelTabs({ reel, activities, schedules, onMovieUpdate }: ReelTabsProps) {
  const [viewMode, setViewMode] = useState<'mp4' | 'canvas'>('mp4');
  const hasExternalMp4 = Boolean(reel.render_url && /^https?:\/\//i.test(reel.render_url));
  const w = reel.movie_definition.width || 1080;
  const h = reel.movie_definition.height || 1920;
  const frameSizeClass =
    w > h
      ? 'w-full max-w-[440px]'
      : Math.abs(w - h) < 80
        ? 'w-full max-w-[350px]'
        : 'w-[280px] sm:w-[310px]';

  return (
    <Tabs.Root defaultValue="preview" className="space-y-6">
      <Tabs.List className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.08] bg-[#101015] p-1">
        {[
          { id: 'preview', label: 'Preview' },
          { id: 'code', label: 'Code (JSON)' },
          { id: 'activity', label: `Activity (${activities.length})` },
          { id: 'schedule', label: `Schedule (${schedules.length})` },
        ].map((tab) => (
          <Tabs.Trigger
            key={tab.id}
            value={tab.id}
            className="rounded-md px-4 py-2 text-xs font-semibold text-[#A1A1AA] transition-colors cursor-pointer data-[state=active]:bg-[#6366F1] data-[state=active]:text-white whitespace-nowrap"
          >
            {tab.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>

      <Tabs.Content value="preview" className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 flex flex-col items-center gap-3">
          <div
            style={{ aspectRatio: `${w} / ${h}` }}
            className={cn(
              frameSizeClass,
              'rounded-2xl border border-white/[0.12] bg-[#101015] p-2 overflow-hidden'
            )}
          >
            {hasExternalMp4 && viewMode === 'mp4' ? (
              <video
                key={reel.render_url}
                src={reel.render_url!}
                controls
                autoPlay
                loop
                playsInline
                className="h-full w-full rounded-xl object-cover bg-[#09090B]"
              />
            ) : (
              <ReelVideoCanvas
                movie={reel.movie_definition}
                fallbackImage={reel.thumbnail_url}
                autoPlay
                showControls
                className="h-full w-full rounded-xl"
              />
            )}
          </div>
          {hasExternalMp4 && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#101015] p-1 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('mp4')}
                className={cn(
                  'rounded-md px-2.5 py-1 font-medium cursor-pointer transition-colors',
                  viewMode === 'mp4'
                    ? 'bg-[#6366F1] text-white'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                )}
              >
                Rendered MP4
              </button>
              <button
                type="button"
                onClick={() => setViewMode('canvas')}
                className={cn(
                  'rounded-md px-2.5 py-1 font-medium cursor-pointer transition-colors',
                  viewMode === 'canvas'
                    ? 'bg-[#FAFAFA] text-[#09090B]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                )}
              >
                Storyboard Canvas
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-5 rounded-xl border border-white/[0.08] bg-[#101015] p-6">
          <h2 className="font-display text-lg font-bold text-[#FAFAFA]">Script & Metadata</h2>
          <p className="text-sm leading-relaxed text-[#A1A1AA]">{reel.script}</p>
          <dl className="grid grid-cols-2 gap-4 border-t border-white/[0.08] pt-5 text-xs">
            <div>
              <dt className="text-[#71717A]">Renderer Job ID</dt>
              <dd className="font-mono text-[#FAFAFA] mt-1">{reel.json2video_movie_id}</dd>
            </div>
            <div>
              <dt className="text-[#71717A]">Dimensions & FPS</dt>
              <dd className="font-mono text-[#FAFAFA] mt-1">
                {w}×{h} ({reel.aspect_ratio}) · {reel.movie_definition.fps} fps
              </dd>
            </div>
            <div>
              <dt className="text-[#71717A]">Tone Preset</dt>
              <dd className="text-[#FAFAFA] mt-1">{reel.tone}</dd>
            </div>
            <div>
              <dt className="text-[#71717A]">Created</dt>
              <dd className="font-mono text-[#FAFAFA] mt-1">{formatDateShort(reel.created_at)}</dd>
            </div>
          </dl>
        </div>
      </Tabs.Content>

      <Tabs.Content value="code">
        <LiveCompositionPane
          value={reel.movie_definition}
          readOnly={!onMovieUpdate}
          onChange={onMovieUpdate}
          title={`${reel.id}.movie_definition.json`}
          height="480px"
        />
      </Tabs.Content>

      <Tabs.Content value="activity" className="space-y-3">
        {activities.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#101015] p-8 text-center text-sm text-[#A1A1AA]">
            No pipeline events logged for this reel yet.
          </div>
        ) : (
          activities.map((act) => (
            <div
              key={act.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#101015] p-4"
            >
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#FAFAFA]">{act.message}</p>
                <p className="font-mono text-xs text-[#A1A1AA]">
                  Stage: {act.stage} · {act.duration_ms}ms
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#71717A]">
                {formatRelativeTime(act.timestamp)}
              </span>
            </div>
          ))
        )}
      </Tabs.Content>

      <Tabs.Content value="schedule" className="space-y-4">
        {schedules.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#101015] p-8 text-center space-y-3">
            <p className="text-sm text-[#A1A1AA]">This reel is not scheduled on any social channel.</p>
            <Link
              to="/studio/schedule"
              className="inline-block rounded-lg border border-white/[0.12] bg-[#17171E] px-4 py-2 text-xs font-semibold text-[#FAFAFA]"
            >
              Open Schedule Calendar
            </Link>
          </div>
        ) : (
          schedules.map((sch) => (
            <div
              key={sch.id}
              className="rounded-xl border border-white/[0.08] bg-[#101015] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="font-semibold text-sm text-[#FAFAFA]">
                  {sch.platform} · <span className="capitalize">{sch.status}</span>
                </p>
                <p className="text-xs text-[#A1A1AA]">{sch.caption}</p>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#818CF8]">
                {formatDateShort(sch.scheduled_at)}
              </span>
            </div>
          ))
        )}
      </Tabs.Content>
    </Tabs.Root>
  );
}
