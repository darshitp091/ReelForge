import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  CreditCard,
  Film,
  LayoutDashboard,
  Layers,
  PlusCircle,
  Settings,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';

const STUDIO_NAV = [
  { label: 'Overview', to: '/studio', icon: LayoutDashboard, exact: true },
  { label: 'Create Reel', to: '/studio/create', icon: PlusCircle },
  { label: 'Reels Library', to: '/studio/reels', icon: Film },
  { label: 'Schedule', to: '/studio/schedule', icon: CalendarDays },
  { label: 'Templates', to: '/studio/templates', icon: Layers },
  { label: 'Analytics', to: '/studio/analytics', icon: BarChart3 },
  { label: 'Billing & Credits', to: '/studio/billing', icon: CreditCard },
  { label: 'Settings', to: '/studio/settings', icon: Settings },
];

interface SidebarProps {
  creditsRemaining: number;
  monthlyAllowance: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  creditsRemaining,
  monthlyAllowance,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { pathname } = useLocation();
  const pct = Math.min(100, Math.round((creditsRemaining / Math.max(1, monthlyAllowance)) * 100));

  const content = (
    <div className="flex h-full flex-col justify-between bg-[#101015] border-r border-white/[0.08] p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pt-1">
          <Link
            to="/"
            className="font-display text-xl font-extrabold tracking-tight text-[#FAFAFA] flex items-center gap-2"
          >
            <span className="h-2 w-2 rounded-full bg-[#6366F1]" aria-hidden="true" />
            <span>ReelForge</span>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="lg:hidden rounded-md p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Studio navigation" className="space-y-1">
          {STUDIO_NAV.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.to
              : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap',
                  active
                    ? 'bg-[#17171E] text-[#FAFAFA] border border-[#6366F1]/40'
                    : 'text-[#A1A1AA] hover:bg-white/[0.04] hover:text-[#FAFAFA] border border-transparent'
                )}
              >
                <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-[#818CF8]' : 'text-[#71717A]')} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Credit usage summary */}
      <div className="space-y-3 border-t border-white/[0.08] pt-4 px-1">
        <Link
          to="/studio/billing"
          onClick={onCloseMobile}
          className="block rounded-lg border border-white/[0.09] bg-[#09090B] p-3.5 space-y-2 hover:border-[#6366F1]/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#A1A1AA]">Render credits</span>
            <span className="font-mono tabular-nums font-semibold text-[#FAFAFA]">
              {creditsRemaining} / {monthlyAllowance}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-[#6366F1] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </Link>

        <Link
          to="/gallery"
          className="block px-2 py-1 text-xs text-[#71717A] hover:text-[#FAFAFA] transition-colors"
        >
          View Public Gallery →
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/80"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full">{content}</aside>
        </div>
      )}
    </>
  );
}
