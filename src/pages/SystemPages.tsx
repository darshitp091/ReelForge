import { Link } from 'react-router-dom';
import { MagneticButton } from '../components/MagneticButton';

export function NotFoundPage() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center bg-[#09090B] px-6 py-24 text-center space-y-6">
      <p className="font-mono text-sm text-[#818CF8]">404 · Route Not Found</p>
      <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-6xl">
        Missing frame in the timeline.
      </h1>
      <p className="max-w-md text-sm text-[#A1A1AA]">
        The route you requested does not match any scene or page in ReelForge.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        <MagneticButton to="/">Return Home</MagneticButton>
        <Link
          to="/studio"
          className="rounded-lg border border-white/[0.12] bg-[#101015] px-5 py-2.5 text-sm font-semibold text-[#FAFAFA] hover:bg-[#17171E] transition-colors"
        >
          Open Studio
        </Link>
      </div>
    </div>
  );
}

export function ErrorFallbackPage({ onReset }: { onReset?: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#09090B] px-6 py-24 text-center space-y-6">
      <p className="font-mono text-sm text-[#EF4444]">Pipeline Runtime Exception</p>
      <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-5xl">
        Something interrupted this view.
      </h1>
      <p className="max-w-md text-sm text-[#A1A1AA]">
        No timeline data was lost. Reload this section or return to the Studio overview.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        {onReset && (
          <MagneticButton onClick={onReset}>Try Again</MagneticButton>
        )}
        <Link
          to="/"
          className="rounded-lg border border-white/[0.12] bg-[#101015] px-5 py-2.5 text-sm font-semibold text-[#FAFAFA] hover:bg-[#17171E] transition-colors"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
