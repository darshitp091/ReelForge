import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { CREDIT_USAGE_FIXTURE, type CreditUsage } from '../lib/mock-data';
import { getCreditUsage } from '../lib/data/studio';
import { Sidebar } from '../components/studio/Sidebar';
import { Topbar } from '../components/studio/Topbar';

export function StudioLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [credits, setCredits] = useState<CreditUsage>(CREDIT_USAGE_FIXTURE);
  const { pathname } = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    getCreditUsage().then(setCredits);
  }, [pathname]);

  const refreshCredits = () => {
    getCreditUsage().then(setCredits);
  };

  return (
    <div className="min-h-screen flex bg-[#09090B] text-[#FAFAFA]">
      <Sidebar
        creditsRemaining={credits.credits_remaining}
        monthlyAllowance={credits.monthly_allowance}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onOpenMobile={() => setMobileOpen(true)} />
        <main id="studio-main" className="flex-1 p-5 sm:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet context={{ credits, refreshCredits }} />
        </main>
      </div>
    </div>
  );
}
