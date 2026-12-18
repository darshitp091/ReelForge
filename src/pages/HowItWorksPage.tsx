import * as Accordion from '@radix-ui/react-accordion';
import { ChevronDown } from 'lucide-react';
import { PinnedHowItWorks } from '../components/PinnedHowItWorks';
import { MagneticButton } from '../components/MagneticButton';

const FAQS = [
  {
    q: 'Why does ReelForge compile JSON instead of using a pixel-diffusion AI video model?',
    a: 'No AI video model guesses the frames — we write a precise JSON description of your video and a deterministic renderer executes it exactly. That means brand typography never warps, hex colors match your style guide down to the channel, and tweaking a single caption takes milliseconds without re-rolling the entire clip.',
  },
  {
    q: 'Can I edit the generated movie_definition JSON before rendering?',
    a: 'Yes. In Studio Create and on any saved Reel detail page, you can inspect and modify the live JSON schema directly in the Code pane and preview the deterministic frame changes immediately.',
  },
  {
    q: 'What inputs are supported?',
    a: 'You can generate from a plain text script prompt, a sequence of product photographs or design frames, or an uploaded video clip that needs captions, pacing cuts, and audio fades.',
  },
  {
    q: 'How are render credits counted?',
    a: 'Previewing your compiled JSON timeline in the browser is free and unlimited. Render credits are only deducted when you dispatch a cloud GPU master export (roughly 1 credit per exported second at 60 fps).',
  },
];

export function HowItWorksPage() {
  return (
    <div className="bg-[#09090B]">
      <section className="border-b border-white/[0.08] py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 space-y-6">
          <p className="font-mono text-xs text-[#818CF8]">Architecture</p>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-6xl max-w-4xl [text-wrap:balance]">
            Prompt-driven AI synthesis meets deterministic compositing.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#A1A1AA]">
            Generate real motion video via deAPI models at any aspect ratio, or edit the compiled
            JSON movie definition frame by frame.
          </p>
        </div>
      </section>

      <PinnedHowItWorks />

      {/* FAQ Accordion */}
      <section className="py-20 lg:py-28">
        <div className="mx-auto max-w-[860px] px-5 sm:px-8 space-y-10">
          <div className="space-y-2">
            <p className="font-mono text-xs text-[#818CF8]">Technical FAQ</p>
            <h2 className="font-display text-3xl font-bold text-[#FAFAFA]">
              How generation & compositing work
            </h2>
          </div>

          <Accordion.Root type="single" collapsible className="space-y-3">
            {FAQS.map((item, idx) => (
              <Accordion.Item
                key={item.q}
                value={`faq-${idx}`}
                className="rounded-xl border border-white/[0.08] bg-[#101015] overflow-hidden"
              >
                <Accordion.Header>
                  <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-display text-base sm:text-lg font-bold text-[#FAFAFA] hover:bg-[#17171E] transition-colors cursor-pointer">
                    <span>{item.q}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#A1A1AA] transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="px-6 pb-5 text-sm leading-relaxed text-[#A1A1AA]">
                  {item.a}
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>

          <div className="pt-6">
            <MagneticButton to="/studio/create" className="px-6 py-3">
              Try the Live Pipeline
            </MagneticButton>
          </div>
        </div>
      </section>
    </div>
  );
}
