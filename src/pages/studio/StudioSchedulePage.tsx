import { useEffect, useState } from 'react';
import type { Reel, ScheduleItem } from '../../lib/mock-data';
import { getReels } from '../../lib/data/reels';
import { deleteScheduleItem, getScheduleItems, upsertScheduleItem } from '../../lib/data/studio';
import { ScheduleCalendar } from '../../components/studio/ScheduleCalendar';

export function StudioSchedulePage() {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [reels, setReels] = useState<Reel[]>([]);

  useEffect(() => {
    getScheduleItems().then(setItems);
    getReels().then(setReels);
  }, []);

  const handleSave = async (item: ScheduleItem) => {
    const next = await upsertScheduleItem(item);
    setItems(next);
  };

  const handleDelete = async (id: string) => {
    const next = await deleteScheduleItem(id);
    setItems(next);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
          Publishing Schedule
        </h1>
        <p className="text-sm text-[#A1A1AA]">
          Queue compiled reels across Instagram Reels, TikTok, and YouTube Shorts.
        </p>
      </div>

      <ScheduleCalendar items={items} reels={reels} onSave={handleSave} onDelete={handleDelete} />
    </div>
  );
}
