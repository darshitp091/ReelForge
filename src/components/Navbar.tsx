import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { MagneticButton } from './MagneticButton';

const NAV_LINKS = [
  { label: 'Features', to: '/features' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Studio', to: '/studio' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 transition-colors duration-200',
        scrolled || mobileOpen
          ? 'border-b border-white/[0.09] bg-[#050505]/92 backdrop-blur-md'
          : 'border-b border-white/[0.05] bg-[#050505]/70 backdrop-blur-sm'
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single clean wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-extrabold tracking-tight text-[#FAFAFA] whitespace-nowrap shrink-0"
        >
          ReelForge
        </Link>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => {
            const active = pathname === link.to || (link.to !== '/' && pathname.startsWith(link.to));
            return (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  'relative py-1 whitespace-nowrap shrink-0 transition-colors',
                  active ? 'text-[#FAFAFA]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                )}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] bg-[#D4FF38]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="hidden md:flex items-center shrink-0">
          <MagneticButton to="/studio/create" className="px-4 py-2 text-xs">
            Open Studio
          </MagneticButton>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-white/[0.09] bg-[#0B0B0D] text-[#FAFAFA] cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile nav drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-white/[0.09] bg-[#050505] px-5 py-5 space-y-2"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={cn(
                'block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                pathname === link.to
                  ? 'bg-[#121216] text-[#FAFAFA]'
                  : 'text-[#A1A1AA] hover:bg-[#0B0B0D] hover:text-[#FAFAFA]'
              )}
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-white/[0.09]">
            <Link
              to="/studio/create"
              className="aurora-btn flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold"
            >
              Open Studio
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
