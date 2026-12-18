import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Switch from '@radix-ui/react-switch';
import { ArrowLeft, Download, GitFork, Trash2 } from 'lucide-react';
import type { ActivityItem, MovieDefinition, Reel, ScheduleItem } from '../../lib/mock-data';
import {
  deleteReelById,
  getReelById,
  subscribeToReelPipeline,
  toggleReelPublic,
} from '../../lib/data/reels';
import { getActivityFeed, getScheduleItems } from '../../lib/data/studio';
import { ReelTabs } from '../../components/studio/ReelTabs';
import { PipelineProgressRail } from '../../components/studio/PipelineProgressRail';

export function StudioReelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [reel, setReel] = useState<Reel | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [downloadNote, setDownloadNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pipelineError, setPipelineError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getReelById(id).then((found) => setReel(found ?? null));
    getActivityFeed().then((all) => setActivities(all.filter((a) => a.reel_id === id)));
    getScheduleItems().then((all) => setSchedules(all.filter((s) => s.reel_id === id)));
  }, [id]);

  useEffect(() => {
    if (!reel || reel.stage === 'ready_to_publish' || reel.stage === 'failed') return;
    return subscribeToReelPipeline(reel.id, null, (evt) => {
      setReel((prev) =>
        prev
          ? {
              ...prev,
              stage: evt.stage,
              pct: evt.pct,
              render_url: evt.render_url ?? prev.render_url,
              movie_definition: evt.movie_definition ?? prev.movie_definition,
            }
          : prev
      );
      if (evt.error) setPipelineError(evt.error);
      if (evt.stage === 'ready_to_publish' || evt.stage === 'failed') {
        getActivityFeed().then((all) => setActivities(all.filter((a) => a.reel_id === reel.id)));
      }
    });
  }, [reel?.id, reel?.stage]);

  const handleTogglePublic = async () => {
    if (!reel) return;
    const updated = await toggleReelPublic(reel.id);
    if (updated) setReel(updated);
  };

  const handleDelete = async () => {
    if (!reel) return;
    setDeleting(true);
    try {
      await deleteReelById(reel.id);
      navigate('/studio/reels');
    } catch {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleDownloadSpec = () => {
    if (!reel) return;
    const blob = new Blob([JSON.stringify(reel.movie_definition, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reel.id}.movie_definition.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDownloadNote('Exported movie_definition.json');
    setTimeout(() => setDownloadNote(''), 2200);
  };

  const handleMovieUpdate = (raw: string) => {
    if (!reel) return;
    try {
      const parsed = JSON.parse(raw) as MovieDefinition;
      if (parsed && Array.isArray(parsed.scenes)) {
        setReel({ ...reel, movie_definition: parsed });
      }
    } catch {
      // ignore invalid intermediate JSON
    }
  };

  if (!reel) {
    return (
      <div className="space-y-4 py-12 text-center">
        <h1 className="font-display text-2xl font-bold text-[#FAFAFA]">Reel not found</h1>
        <Link to="/studio/reels" className="text-sm text-[#818CF8] hover:underline">
          ← Back to Reels Library
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <Link
            to="/studio/reels"
            className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Library</span>
          </Link>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
            {reel.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2.5 rounded-lg border border-white/[0.08] bg-[#101015] px-3.5 py-2 text-xs text-[#FAFAFA] cursor-pointer">
            <span>Public gallery</span>
            <Switch.Root
              checked={reel.is_public}
              onCheckedChange={handleTogglePublic}
              aria-label="Toggle public gallery visibility"
              className="relative h-5 w-9 rounded-full bg-white/10 transition-colors data-[state=checked]:bg-[#10B981]"
            >
              <Switch.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-[18px]" />
            </Switch.Root>
          </label>

          <button
            type="button"
            onClick={handleDownloadSpec}
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-[#101015] px-4 py-2 text-xs font-semibold text-[#FAFAFA] hover:bg-[#17171E] transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download JSON</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(`/studio/create?remix=${reel.id}`)}
            className="aurora-btn inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <GitFork className="h-3.5 w-3.5" />
            <span>Remix</span>
          </button>

          {confirmDelete ? (
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-1.5 text-xs">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="font-semibold text-[#EF4444] hover:underline cursor-pointer"
              >
                {deleting ? 'Deleting…' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete reel"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#101015] px-3 py-2 text-xs text-[#A1A1AA] hover:border-[#EF4444]/40 hover:text-[#EF4444] transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {downloadNote && (
        <div className="rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-2 text-xs text-[#10B981]">
          {downloadNote}
        </div>
      )}

      {(reel.stage === 'failed' || pipelineError) && (
        <div
          role="alert"
          className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#EF4444]"
        >
          {pipelineError || 'Render job failed after 3 attempts. Inspect Activity tab for diagnostics.'}
        </div>
      )}

      {reel.render_url && reel.stage === 'ready_to_publish' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-2.5 text-xs">
          <span className="text-[#10B981] font-medium">
            MP4 render master ready ({reel.duration_sec}s · {reel.movie_definition.width || 1080}×
            {reel.movie_definition.height || 1920} · {reel.aspect_ratio || '9:16'})
          </span>
          <span className="font-mono text-[#A1A1AA] truncate max-w-md">{reel.render_url}</span>
        </div>
      )}

      <PipelineProgressRail stage={reel.stage} pct={reel.pct} />

      <ReelTabs
        reel={reel}
        activities={activities}
        schedules={schedules}
        onMovieUpdate={handleMovieUpdate}
      />
    </div>
  );
}
