import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { InputType } from '../../lib/mock-data';
import { MagneticButton } from '../MagneticButton';
import { cn } from '../../lib/utils';

export function QuickCreateBar() {
  const navigate = useNavigate();
  const [inputType, setInputType] = useState<InputType>('text');
  const [prompt, setPrompt] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set('type', inputType);
    if (prompt.trim()) params.set('prompt', prompt.trim());
    navigate(`/studio/create?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-white/[0.09] bg-[#0B0B0D] p-4 sm:p-5 flex flex-col gap-3 lg:flex-row lg:items-center"
    >
      <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#050505] p-1 shrink-0">
        {(['text', 'image', 'video'] as InputType[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setInputType(t)}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer',
              inputType === t
                ? 'bg-[#FAFAFA] text-[#050505]'
                : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <input
        type="text"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Quick-start a deterministic reel: describe hook, pacing, or visual brief..."
        aria-label="Quick create prompt"
        className="flex-1 rounded-lg border border-white/[0.09] bg-[#050505] px-4 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:border-[#D4FF38]/60 focus:outline-none"
      />

      <MagneticButton type="submit" className="px-5 py-2.5">
        <span>Compile</span>
        <ArrowRight className="h-4 w-4" />
      </MagneticButton>
    </form>
  );
}
