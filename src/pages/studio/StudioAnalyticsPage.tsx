import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ANALYTICS_SERIES, REELS_FIXTURES } from '../../lib/mock-data';
import { getAnalyticsSeries } from '../../lib/data/studio';
import { formatNumber } from '../../lib/utils';
import { StatCard } from '../../components/studio/StatCard';
import { ContentTypesChart, ReelsChart, ViewsChart } from '../../components/studio/StudioCharts';

export function StudioAnalyticsPage() {
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [platform, setPlatform] = useState<string>('All');
  const [series, setSeries] = useState(ANALYTICS_SERIES);

  useEffect(() => {
    getAnalyticsSeries(range, platform).then(setSeries);
  }, [range, platform]);

  const totalViews = series.viewsByDay.reduce((a, b) => a + b, 0);
  const totalReels = series.reelsCreated.reduce((a, b) => a + b, 0);

  const handleExportCsv = () => {
    const header = 'Period,ReelsRendered,Views\n';
    const rows = series.labels
      .map((lbl, idx) => `${lbl},${series.reelsCreated[idx]},${series.viewsByDay[idx]}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reelforge-analytics-${range}-${platform.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
            Analytics
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Aggregated channel performance from /api/analytics/summary.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Date range"
            value={range}
            onChange={(e) => setRange(e.target.value as '7d' | '30d' | '90d')}
            className="rounded-lg border border-white/[0.08] bg-[#101015] px-3 py-2 text-xs text-[#FAFAFA]"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>

          <select
            aria-label="Platform filter"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="rounded-lg border border-white/[0.08] bg-[#101015] px-3 py-2 text-xs text-[#FAFAFA]"
          >
            <option value="All">All Platforms</option>
            <option value="Instagram Reels">Instagram Reels</option>
            <option value="TikTok">TikTok</option>
            <option value="YouTube Shorts">YouTube Shorts</option>
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-[#17171E] px-4 py-2 text-xs font-semibold text-[#FAFAFA] hover:border-[#6366F1]/50 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Filtered Views"
          value={formatNumber(totalViews)}
          delta={`${range} window · ${platform}`}
          deltaTone="positive"
        />
        <StatCard
          label="Average Completion Rate"
          value="78.9%"
          delta="+4.2% vs baseline"
          deltaTone="positive"
        />
        <StatCard
          label="3-Second Hold Rate"
          value="82.4%"
          delta="Top decile kinetic hooks"
          deltaTone="positive"
        />
        <StatCard
          label="Reels Shipped"
          value={String(totalReels)}
          delta="Zero failed brand QA"
          deltaTone="neutral"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ViewsChart labels={series.labels} values={series.viewsByDay} />
        </div>
        <div className="lg:col-span-5">
          <ReelsChart labels={series.labels} values={series.reelsCreated} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-4">
          <ContentTypesChart
            labels={series.contentSplit.labels}
            values={series.contentSplit.values}
          />
        </div>

        <div className="lg:col-span-8 rounded-xl border border-white/[0.08] bg-[#101015] overflow-hidden">
          <div className="border-b border-white/[0.08] bg-[#17171E] px-5 py-3.5">
            <h2 className="font-display text-base font-bold text-[#FAFAFA]">
              Top Performing Reels
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs text-[#A1A1AA]">
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Input</th>
                  <th className="px-5 py-3 text-right">Views</th>
                  <th className="px-5 py-3 text-right">Completion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {REELS_FIXTURES.filter((r) => r.views > 0).map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium text-[#FAFAFA]">{r.title}</td>
                    <td className="px-5 py-3.5 capitalize text-xs text-[#A1A1AA]">
                      {r.input_type}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#FAFAFA]">
                      {formatNumber(r.views)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#10B981]">
                      {r.completion_rate.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
