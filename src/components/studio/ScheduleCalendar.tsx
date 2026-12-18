import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Calendar, List, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Reel, ScheduleItem, SocialPlatform } from '../../lib/mock-data';
import { cn, formatDateShort } from '../../lib/utils';
import { MagneticButton } from '../MagneticButton';

interface ScheduleCalendarProps {
  items: ScheduleItem[];
  reels: Reel[];
  onSave: (item: ScheduleItem) => void;
  onDelete: (id: string) => void;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CALENDAR_DATES = Array.from({ length: 14 }, (_, i) => i + 14);

export function ScheduleCalendar({
  items,
  reels,
  onSave,
  onDelete,
}: ScheduleCalendarProps) {
  const [view, setView] = useState<'calendar' | 'list'>('calendar');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [reelId, setReelId] = useState(reels[0]?.id || 'reel_01');
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram Reels');
  const [dateStr, setDateStr] = useState('2026-12-20T17:00');
  const [caption, setCaption] = useState('');
  const [status, setStatus] = useState<'scheduled' | 'published' | 'draft'>('scheduled');

  const openCreate = (dayNum?: number) => {
    setEditingId(null);
    setReelId(reels[0]?.id || 'reel_01');
    setPlatform('Instagram Reels');
    setDateStr(dayNum ? `2026-12-${dayNum}T17:00` : '2026-12-20T17:00');
    setCaption('');
    setStatus('scheduled');
    setModalOpen(true);
  };

  const openEdit = (item: ScheduleItem) => {
    setEditingId(item.id);
    setReelId(item.reel_id);
    setPlatform(item.platform);
    setDateStr(item.scheduled_at.slice(0, 16));
    setCaption(item.caption);
    setStatus(item.status);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const matched = reels.find((r) => r.id === reelId);
    onSave({
      id: editingId || `sch_${Date.now()}`,
      reel_id: reelId,
      reel_title: matched?.title || 'Scheduled Reel',
      platform,
      scheduled_at: new Date(dateStr).toISOString(),
      status,
      caption: caption.trim() || 'Published via ReelForge Scheduler.',
      hashtags: ['#reelforge', '#60fps'],
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#101015] p-1">
          <button
            type="button"
            onClick={() => setView('calendar')}
            className={cn(
              'inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
              view === 'calendar'
                ? 'bg-[#6366F1] text-[#FAFAFA]'
                : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            )}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Calendar View</span>
          </button>
          <button
            type="button"
            onClick={() => setView('list')}
            className={cn(
              'inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
              view === 'list'
                ? 'bg-[#6366F1] text-[#FAFAFA]'
                : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            )}
          >
            <List className="h-3.5 w-3.5" />
            <span>List View</span>
          </button>
        </div>

        <MagneticButton onClick={() => openCreate()} className="px-4 py-2 text-xs">
          <Plus className="h-3.5 w-3.5" />
          <span>Schedule Post</span>
        </MagneticButton>
      </div>

      {view === 'calendar' ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#101015] overflow-hidden">
          <div className="border-b border-white/[0.08] bg-[#17171E] px-5 py-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#FAFAFA]">
              December 14 – 27, 2026
            </h2>
            <span className="font-mono text-xs text-[#A1A1AA]">Click any day to schedule</span>
          </div>
          <div className="grid grid-cols-7 border-b border-white/[0.08] text-center font-mono text-[11px] text-[#71717A]">
            {DAYS.map((d) => (
              <div key={d} className="py-2 border-r last:border-r-0 border-white/[0.06]">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-7">
            {CALENDAR_DATES.map((dayNum) => {
              const dayItems = items.filter((it) => new Date(it.scheduled_at).getUTCDate() === dayNum);
              return (
                <div
                  key={dayNum}
                  onClick={() => openCreate(dayNum)}
                  className="min-h-[120px] border-b border-r border-white/[0.06] p-2.5 space-y-2 hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <span className="font-mono text-xs tabular-nums text-[#A1A1AA]">Dec {dayNum}</span>
                  <div className="space-y-1.5">
                    {dayItems.map((it) => (
                      <div
                        key={it.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEdit(it);
                        }}
                        className="rounded-md border border-[#6366F1]/40 bg-[#17171E] px-2 py-1.5 text-[11px] space-y-0.5 hover:border-[#6366F1]"
                      >
                        <p className="font-semibold text-[#FAFAFA] truncate">{it.reel_title}</p>
                        <p className="text-[#A1A1AA] truncate">{it.platform}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-white/[0.08] bg-[#101015] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                  <span className="text-[#FAFAFA] font-semibold">{item.platform}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatDateShort(item.scheduled_at)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{item.status}</span>
                </div>
                <p className="font-display text-base font-bold text-[#FAFAFA] truncate">
                  {item.reel_title}
                </p>
                <p className="text-xs text-[#A1A1AA] truncate">{item.caption}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  aria-label="Edit schedule"
                  className="rounded-lg border border-white/[0.08] bg-[#17171E] p-2 text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  aria-label="Delete schedule"
                  className="rounded-lg border border-white/[0.08] bg-[#17171E] p-2 text-[#A1A1AA] hover:text-[#EF4444] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Radix Dialog */}
      <Dialog.Root open={modalOpen} onOpenChange={setModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/[0.12] bg-[#101015] p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <Dialog.Title className="font-display text-xl font-bold text-[#FAFAFA]">
                {editingId ? 'Edit Scheduled Post' : 'Schedule Reel'}
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close modal"
                className="rounded-md p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="sch-reel" className="text-xs font-medium text-[#A1A1AA]">
                  Reel
                </label>
                <select
                  id="sch-reel"
                  value={reelId}
                  onChange={(e) => setReelId(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA]"
                >
                  {reels.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="sch-plat" className="text-xs font-medium text-[#A1A1AA]">
                    Platform
                  </label>
                  <select
                    id="sch-plat"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
                    className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA]"
                  >
                    <option value="Instagram Reels">Instagram Reels</option>
                    <option value="TikTok">TikTok</option>
                    <option value="YouTube Shorts">YouTube Shorts</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sch-status" className="text-xs font-medium text-[#A1A1AA]">
                    Status
                  </label>
                  <select
                    id="sch-status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'scheduled' | 'published' | 'draft')
                    }
                    className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA]"
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="sch-date" className="text-xs font-medium text-[#A1A1AA]">
                  Publish date & time
                </label>
                <input
                  id="sch-date"
                  type="datetime-local"
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="sch-cap" className="text-xs font-medium text-[#A1A1AA]">
                  Caption
                </label>
                <textarea
                  id="sch-cap"
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write post caption..."
                  className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Dialog.Close className="rounded-lg border border-white/[0.11] bg-[#17171E] px-4 py-2 text-xs font-semibold text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer">
                  Cancel
                </Dialog.Close>
                <MagneticButton type="submit" className="px-5 py-2 text-xs">
                  Save Schedule
                </MagneticButton>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
