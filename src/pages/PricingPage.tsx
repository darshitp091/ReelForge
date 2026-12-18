import { useEffect, useState } from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import { ChevronDown } from 'lucide-react';
import type { PricingPlan } from '../lib/mock-data';
import { getPricingPlans } from '../lib/data/studio';
import { PricingCard } from '../components/PricingCard';
import { cn } from '../lib/utils';

const COMPARISON_ROWS = [
  { metric: 'Monthly render credits', free: '30 credits', creator: '250 credits', pro: '1,200 credits' },
  { metric: 'Max export duration', free: '15 seconds', creator: '60 seconds', pro: '120 seconds' },
  { metric: 'Aspect ratios & output', free: '9:16, 16:9, 1:1 @ 30fps', creator: 'All ratios & custom @ 60fps', pro: '4K Adaptive @ 60fps' },
  { metric: 'Live JSON movie inspector', free: 'Included', creator: 'Included', pro: 'Included' },
  { metric: 'Saved templates & presets', free: 'Up to 3', creator: 'Unlimited', pro: 'Unlimited + Team' },
  { metric: 'Multi-platform scheduler', free: '—', creator: 'Instagram, TikTok, Shorts', pro: 'All + Webhook API' },
  { metric: 'Analytics CSV export', free: '—', creator: '30-day window', pro: '365-day window' },
];

const PRICING_FAQS = [
  {
    q: 'Do unused credits roll over?',
    a: 'Monthly allowance credits reset on your billing cycle date so compute capacity stays predictable. One-off top-up packs never expire.',
  },
  {
    q: 'Can I switch between Creator and Pro mid-month?',
    a: 'Yes. Upgrades apply immediately with prorated credit allocation.',
  },
  {
    q: 'Does browser previewing spend credits?',
    a: 'No. Inspecting your JSON movie definition and scrubbing the live canvas preview is completely free.',
  },
];

export function PricingPage() {
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');

  useEffect(() => {
    getPricingPlans().then(setPlans);
  }, []);

  return (
    <div className="bg-[#09090B] pb-24">
      <section className="border-b border-white/[0.08] py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="space-y-4 max-w-2xl">
            <p className="font-mono text-xs text-[#818CF8]">Plans & Render Credits</p>
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-6xl [text-wrap:balance]">
              Simple compute pricing.
            </h1>
            <p className="text-base text-[#A1A1AA]">
              Start free with 30 monthly render credits, then scale as your channel cadence grows.
            </p>
          </div>

          <div
            role="group"
            aria-label="Billing cycle"
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#101015] p-1 self-start"
          >
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={cn(
                'rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                billing === 'monthly'
                  ? 'bg-[#6366F1] text-[#FAFAFA]'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBilling('annual')}
              className={cn(
                'rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                billing === 'annual'
                  ? 'bg-[#6366F1] text-[#FAFAFA]'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              )}
            >
              Annual · Save 17%
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {plans.map((p) => (
            <PricingCard key={p.id} plan={p} billingCycle={billing} />
          ))}
        </div>
      </section>

      {/* Feature comparison table */}
      <section className="mx-auto max-w-[1280px] px-5 sm:px-8 py-12 space-y-6">
        <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">
          Plan limits comparison
        </h2>
        <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#101015]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#17171E] text-xs font-semibold text-[#FAFAFA]">
                <th className="px-6 py-4">Specification</th>
                <th className="px-6 py-4">Starter</th>
                <th className="px-6 py-4">Creator</th>
                <th className="px-6 py-4">Pro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.metric} className="hover:bg-white/[0.02]">
                  <td className="px-6 py-4 text-[#A1A1AA]">{row.metric}</td>
                  <td className="px-6 py-4 font-mono text-xs tabular-nums text-[#FAFAFA]">
                    {row.free}
                  </td>
                  <td className="px-6 py-4 font-mono text-xs tabular-nums text-[#FAFAFA]">
                    {row.creator}
                  </td>
                  <td className="px-6 py-4 font-mono text-xs tabular-nums text-[#FAFAFA]">
                    {row.pro}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-[860px] px-5 sm:px-8 pt-12 space-y-6">
        <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">Billing questions</h2>
        <Accordion.Root type="single" collapsible className="space-y-3">
          {PRICING_FAQS.map((item, idx) => (
            <Accordion.Item
              key={item.q}
              value={`pfaq-${idx}`}
              className="rounded-xl border border-white/[0.08] bg-[#101015] overflow-hidden"
            >
              <Accordion.Header>
                <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-display text-base font-bold text-[#FAFAFA] cursor-pointer">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#A1A1AA] transition-transform group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="px-6 pb-4 text-sm leading-relaxed text-[#A1A1AA]">
                {item.a}
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </section>
    </div>
  );
}
