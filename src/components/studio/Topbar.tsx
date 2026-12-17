import { Link, useLocation } from 'react-router-dom';
import { Menu, Plus } from 'lucide-react';
import { MagneticButton } from '../MagneticButton';

const ROUTE_LABELS: Record<string, string> = {
  '/studio': 'Overview',
  '/studio/create': 'Create Reel',
  '/studio/reels': 'Reels Library',
  '/studio/schedule': 'Schedule',
  '/studio/templates': 'Templates',
  '/studio/analytics': 'Analytics',
  '/studio/billing': 'Billing & Credits',
  '/studio/settings': 'Settings',
};

export function Topbar({ onOpenMobile }: { onOpenMobile: () => void }) {
  const { pathname } = useLocation();

  const currentLabel = (() => {
    if (pathname.startsWith('/studio/reels/')) return 'Reel Inspector';
    return ROUTE_LABELS[pathname] || 'Studio';
  })();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#050505]/95 backdrop-blur-md px-5 sm:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open studio navigation"
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.09] bg-[#0B0B0D] text-[#FAFAFA] cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <Link to="/studio" className="text-[#A1A1AA] hover:text-[#FAFAFA] whitespace-nowrap">
            Studio
          </Link>
          <span aria-hidden="true" className="text-[#71717A]">
            /
          </span>
          <span className="font-semibold text-[#FAFAFA] truncate">{currentLabel}</span>
        </nav>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <MagneticButton to="/studio/create" className="px-4 py-2 text-xs">
          <Plus className="h-3.5 w-3.5" />
          <span>New Reel</span>
        </MagneticButton>
      </div>
    </header>
  );
}
