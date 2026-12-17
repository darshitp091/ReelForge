import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { ANALYTICS_SERIES } from '../../lib/mock-data';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

const BASE_GRID_COLOR = 'rgba(255, 255, 255, 0.06)';
const TICK_COLOR = '#A1A1AA';

export function ReelsChart({
  labels = ANALYTICS_SERIES.labels,
  values = ANALYTICS_SERIES.reelsCreated,
}: {
  labels?: string[];
  values?: number[];
}) {
  const data = {
    labels,
    datasets: [
      {
        label: 'Reels Rendered',
        data: values,
        backgroundColor: '#D4FF38',
        borderRadius: 6,
        barThickness: 22,
      },
    ],
  };

  const options: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: TICK_COLOR, font: { family: 'JetBrains Mono', size: 11 } },
      },
      y: {
        grid: { color: BASE_GRID_COLOR },
        ticks: { color: TICK_COLOR, font: { family: 'JetBrains Mono', size: 11 } },
      },
    },
  };

  return (
    <div className="rounded-xl border border-white/[0.09] bg-[#0B0B0D] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-bold text-[#FAFAFA]">Reels Over Time</h3>
        <span className="font-mono text-xs text-[#A1A1AA]">Weekly output</span>
      </div>
      <div className="h-56">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}

export function ContentTypesChart({
  labels = ANALYTICS_SERIES.contentSplit.labels,
  values = ANALYTICS_SERIES.contentSplit.values,
}: {
  labels?: string[];
  values?: number[];
}) {
  const data = {
    labels,
    datasets: [
      {
        data: values,
        backgroundColor: ['#D4FF38', '#FAFAFA', '#52525B'],
        borderColor: '#0B0B0D',
        borderWidth: 3,
      },
    ],
  };

  const options: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#A1A1AA',
          boxWidth: 10,
          padding: 16,
          font: { family: 'Plus Jakarta Sans', size: 12 },
        },
      },
    },
  };

  return (
    <div className="rounded-xl border border-white/[0.09] bg-[#0B0B0D] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-bold text-[#FAFAFA]">Input Mix</h3>
        <span className="font-mono text-xs text-[#A1A1AA]">% share</span>
      </div>
      <div className="h-56">
        <Doughnut data={data} options={options} />
      </div>
    </div>
  );
}

export function ViewsChart({
  labels = ANALYTICS_SERIES.labels,
  values = ANALYTICS_SERIES.viewsByDay,
}: {
  labels?: string[];
  values?: number[];
}) {
  const data = {
    labels,
    datasets: [
      {
        label: 'Cumulative Views',
        data: values,
        borderColor: '#D4FF38',
        backgroundColor: 'rgba(212, 255, 56, 0.12)',
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        pointBackgroundColor: '#FAFAFA',
      },
    ],
  };

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: TICK_COLOR, font: { family: 'JetBrains Mono', size: 11 } },
      },
      y: {
        grid: { color: BASE_GRID_COLOR },
        ticks: {
          color: TICK_COLOR,
          font: { family: 'JetBrains Mono', size: 11 },
          callback: (val) => `${Number(val) / 1000}K`,
        },
      },
    },
  };

  return (
    <div className="rounded-xl border border-white/[0.09] bg-[#0B0B0D] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-bold text-[#FAFAFA]">Reach & Views</h3>
        <span className="font-mono text-xs text-[#22C55E]">+33.4% vs prior period</span>
      </div>
      <div className="h-56">
        <Line data={data} options={options} />
      </div>
    </div>
  );
}
