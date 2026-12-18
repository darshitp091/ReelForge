import { Check } from 'lucide-react';
import type { PricingPlan } from '../lib/mock-data';
import { cn } from '../lib/utils';
import { MagneticButton } from './MagneticButton';
import { Link } from 'react-router-dom';

interface PricingCardProps {
  plan: PricingPlan;
  billingCycle: 'monthly' | 'annual';
  onSelect?: (plan: PricingPlan) => void;
}

export function PricingCard({ plan, billingCycle, onSelect }: PricingCardProps) {
  const price = billingCycle === 'annual' ? plan.annual_price : plan.monthly_price;

  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-xl border p-7 transition-colors',
        plan.highlighted
          ? 'border-[#6366F1]/70 bg-[#17171E]'
          : 'border-white/[0.08] bg-[#101015]'
      )}
    >
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-2xl font-bold text-[#FAFAFA]">{plan.name}</h3>
            {plan.highlighted && (
              <span className="font-mono text-xs text-[#818CF8]">Recommended</span>
            )}
          </div>
          <p className="text-xs text-[#A1A1AA]">{plan.target_audience}</p>
        </div>

        <div className="flex items-baseline gap-1.5 border-y border-white/[0.08] py-5">
          <span className="font-display text-4xl font-extrabold tabular-nums text-[#FAFAFA]">
            ${price}
          </span>
          <span className="text-xs text-[#A1A1AA]">
            / month {billingCycle === 'annual' && price > 0 ? '· billed annually' : ''}
          </span>
        </div>

        <div className="space-y-1.5 text-xs text-[#A1A1AA] font-mono tabular-nums">
          <p className="text-[#FAFAFA] font-medium">
            {plan.credits_per_month.toLocaleString()} credits / mo
          </p>
          <p>
            Max {plan.max_duration_sec}s · {plan.resolution}
          </p>
        </div>

        <ul className="space-y-3 text-sm text-[#A1A1AA]">
          {plan.features.map((feat) => (
            <li key={feat} className="flex items-start gap-2.5">
              <Check className="h-4 w-4 shrink-0 text-[#22C55E] mt-0.5" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="pt-8">
        {plan.highlighted ? (
          onSelect ? (
            <MagneticButton onClick={() => onSelect(plan)} className="w-full justify-center py-2.5">
              {plan.cta_label}
            </MagneticButton>
          ) : (
            <MagneticButton to="/signup" className="w-full justify-center py-2.5">
              {plan.cta_label}
            </MagneticButton>
          )
        ) : onSelect ? (
          <button
            type="button"
            onClick={() => onSelect(plan)}
            className="w-full rounded-lg border border-white/[0.12] bg-[#17171E] px-4 py-2.5 text-sm font-semibold text-[#FAFAFA] hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            {plan.cta_label}
          </button>
        ) : (
          <Link
            to="/signup"
            className="block w-full text-center rounded-lg border border-white/[0.12] bg-[#17171E] px-4 py-2.5 text-sm font-semibold text-[#FAFAFA] hover:bg-white/[0.08] transition-colors"
          >
            {plan.cta_label}
          </Link>
        )}
      </div>
    </div>
  );
}
