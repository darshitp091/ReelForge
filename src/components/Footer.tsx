import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#09090B] py-16">
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <Link
              to="/"
              className="font-display text-xl font-extrabold tracking-tight text-[#FAFAFA] inline-block"
            >
              ReelForge
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#A1A1AA]">
              Deterministic short-form video infrastructure. Compile briefs, stills, and clips into
              auditable JSON movie definitions and render every frame to spec.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#FAFAFA]">Product</p>
              <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
                <li>
                  <Link to="/features" className="hover:text-[#FAFAFA] transition-colors">
                    Features
                  </Link>
                </li>
                <li>
                  <Link to="/how-it-works" className="hover:text-[#FAFAFA] transition-colors">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link to="/gallery" className="hover:text-[#FAFAFA] transition-colors">
                    Public Gallery
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-[#FAFAFA] transition-colors">
                    Pricing
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#FAFAFA]">Studio</p>
              <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
                <li>
                  <Link to="/studio" className="hover:text-[#FAFAFA] transition-colors">
                    Overview
                  </Link>
                </li>
                <li>
                  <Link to="/studio/create" className="hover:text-[#FAFAFA] transition-colors">
                    Generator
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#FAFAFA] transition-colors">
                    About
                  </Link>
                </li>
                <li>
                  <Link to="/blog" className="hover:text-[#FAFAFA] transition-colors">
                    Journal
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#FAFAFA]">Legal</p>
              <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
                <li>
                  <Link to="/legal/privacy" className="hover:text-[#FAFAFA] transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/legal/terms" className="hover:text-[#FAFAFA] transition-colors">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-[#FAFAFA] transition-colors">
                    Sign In
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/[0.09] pt-8 text-xs text-[#52525B] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} ReelForge Inc. All rights reserved.</p>
          <p className="font-mono tabular-nums">9:16 · 16:9 · 1:1 · Custom W×H · 60 fps</p>
        </div>
      </div>
    </footer>
  );
}
