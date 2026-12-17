import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { CreditUsage, InvoiceItem, PricingPlan } from '../../lib/mock-data';
import { getInvoices, getPricingPlans } from '../../lib/data/studio';
import { CreditUsageMeter } from '../../components/studio/CreditUsageMeter';
import { PricingCard } from '../../components/PricingCard';
import { MagneticButton } from '../../components/MagneticButton';

export function StudioBillingPage() {
  const { credits } = useOutletContext<{ credits: CreditUsage }>();
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [planNotice, setPlanNotice] = useState('');

  useEffect(() => {
    getInvoices().then(setInvoices);
    getPricingPlans().then(setPlans);
  }, []);

  const handleSelectPlan = (plan: PricingPlan) => {
    setUpgradeOpen(false);
    setPlanNotice(`Plan change previewed: ${plan.name} (${plan.credits_per_month} credits/mo).`);
    setTimeout(() => setPlanNotice(''), 3000);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
            Billing & Render Credits
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Manage your cloud render compute allowance, active plan, and monthly invoices.
          </p>
        </div>

        <MagneticButton onClick={() => setUpgradeOpen(true)} className="px-5 py-2.5 text-xs">
          Upgrade Plan
        </MagneticButton>
      </div>

      {planNotice && (
        <div className="rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 px-4 py-2.5 text-xs text-[#22C55E]">
          {planNotice}
        </div>
      )}

      {/* Prominent render-credit meter */}
      <CreditUsageMeter usage={credits} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Plan Card */}
        <div className="lg:col-span-5 rounded-xl border border-white/[0.09] bg-[#0B0B0D] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#FAFAFA]">
              {credits.plan_name} Plan
            </h2>
            <span className="font-mono text-xs text-[#22C55E]">Active</span>
          </div>
          <p className="text-sm text-[#A1A1AA]">
            $29 / month · {credits.monthly_allowance}-credit JSON2Video pool · 60 fps 1080×1920
            exports up to 60 seconds.
          </p>
          <button
            type="button"
            onClick={() => setUpgradeOpen(true)}
            className="rounded-lg border border-white/[0.12] bg-[#121216] px-4 py-2 text-xs font-semibold text-[#FAFAFA] hover:border-white/25 transition-colors cursor-pointer"
          >
            Compare Upgrade Tiers
          </button>
        </div>

        {/* Invoice List */}
        <div className="lg:col-span-7 rounded-xl border border-white/[0.09] bg-[#0B0B0D] overflow-hidden">
          <div className="border-b border-white/[0.08] bg-[#121216] px-5 py-3.5">
            <h2 className="font-display text-base font-bold text-[#FAFAFA]">Invoices</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs text-[#A1A1AA]">
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-mono text-xs text-[#FAFAFA]">{inv.id}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#A1A1AA]">{inv.date}</td>
                    <td className="px-5 py-3.5 text-[#A1A1AA]">{inv.description}</td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#FAFAFA]">
                      ${inv.amount_usd}.00
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs capitalize text-[#22C55E]">
                      {inv.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Upgrade Modal */}
      <Dialog.Root open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[94vw] max-w-4xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-white/[0.12] bg-[#050505] p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between">
              <Dialog.Title className="font-display text-2xl font-bold text-[#FAFAFA]">
                Choose a Plan
              </Dialog.Title>
              <Dialog.Close className="rounded-md p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer">
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {plans.map((p) => (
                <PricingCard
                  key={p.id}
                  plan={p}
                  billingCycle="monthly"
                  onSelect={handleSelectPlan}
                />
              ))}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
