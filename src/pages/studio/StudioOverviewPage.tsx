import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import type { ActivityItem, CreditUsage, Reel } from '../../lib/mock-data';
import { getReels } from '../../lib/data/reels';
import { getActivityFeed } from '../../lib/data/studio';
import { formatNumber, formatRelativeTime } from '../../lib/utils';
import { QuickCreateBar } from '../../components/studio/QuickCreateBar';
import { StatCard } from '../../components/studio/StatCard';
import { ContentTypesChart, ReelsChart, ViewsChart } from '../../components/studio/StudioCharts';
import { ReelGrid } from '../../components/studio/ReelGrid';

export function StudioOverviewPage() {
  const { credits } = useOutletContext<{ credits: CreditUsage }>();
  const [reels, setReels] = useState<Reel[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);

  useEffect(() => {
    getReels().then(setReels);
    getActivityFeed().then(setActivity);
  }, []);

  const totalViews = reels.reduce((acc, r) => acc + r.views, 0);
  const readyCount = reels.filter(
    (r) => r.stage === 'ready' || r.stage === 'ready_to_publish'
  ).length;

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
          Studio Overview
        </h1>
        <p className="text-sm text-[#A1A1AA]">
          Monitor deterministic renders, inspect recent timelines, or start a new compilation.
        </p>
      </div>

      <QuickCreateBar />

      {/* 4 KPI StatCards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Completed Reels"
          value={String(readyCount)}
          delta={`${reels.length} total in workspace`}
          deltaTone="positive"
        />
        <StatCard
          label="Median Render Time"
          value="11.4s"
          delta="60 fps deterministic MP4"
          deltaTone="neutral"
        />
        <StatCard
          label="30-Day Views"
          value={formatNumber(totalViews)}
          delta="+33.4% vs prior 30d"
          deltaTone="positive"
        />
        <StatCard
          label="Render Credits Left"
          value={`${credits.credits_remaining} cr`}
          delta={`${credits.credits_spent} of ${credits.monthly_allowance} spent`}
          deltaTone={credits.credits_remaining < 40 ? 'warning' : 'neutral'}
        />
      </div>

      {/* 3 Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ReelsChart />
        </div>
        <div className="lg:col-span-3">
          <ContentTypesChart />
        </div>
        <div className="lg:col-span-4">
          <ViewsChart />
        </div>
      </div>

      {/* Recent Reels + Pipeline Activity */}
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12 items-start">
        <div className="xl:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#FAFAFA]">Recent Reels</h2>
            <Link
              to="/studio/reels"
              className="text-xs font-semibold text-[#818CF8] hover:underline"
            >
              View all ({reels.length}) →
            </Link>
          </div>
          <ReelGrid reels={reels.slice(0, 3)} />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#FAFAFA]">Pipeline Activity</h2>
          <div className="rounded-xl border border-white/[0.08] bg-[#101015] divide-y divide-white/[0.06]">
            {activity.map((item) => (
              <Link
                key={item.id}
                to={`/studio/reels/${item.reel_id}`}
                className="block p-4 space-y-1.5 hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#FAFAFA] truncate">{item.reel_title}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#71717A] shrink-0">
                    {formatRelativeTime(item.timestamp)}
                  </span>
                </div>
                <p className="text-xs text-[#A1A1AA] line-clamp-2">{item.message}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
