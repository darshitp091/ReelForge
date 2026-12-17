import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../lib/hooks/useReducedMotion';
import { cn } from '../lib/utils';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    step: '01',
    title: 'Describe the brief or upload raw media',
    description:
      'Start with a plain-English script prompt, a set of product stills, or an existing B-roll clip. Choose duration and pacing.',
    previewTitle: 'Input Payload',
    previewBody: `{
  "input_type": "image",
  "assets": ["titanium_bezel_macro.jpg"],
  "duration_sec": 15,
  "tone": "Editorial Precision"
}`,
  },
  {
    step: '02',
    title: 'We compile an exact JSON movie definition',
    description:
      'Instead of guessing pixels with a diffusion model, ReelForge writes a strict scene graph specifying every font weight, hex code, keyframe, and cut.',
    previewTitle: 'Compiled Scene Graph',
    previewBody: `{
  "resolution": "1080x1920",
  "fps": 60,
  "scenes": [{
    "id": "scene_01_hook",
    "elements": [{ "type": "text", "text": "CALIBRE 09", "fontSize": 72 }]
  }]
}`,
  },
  {
    step: '03',
    title: 'Deterministic cloud renderer executes to spec',
    description:
      'Every frame renders identically to your JSON specification at 60 fps. Inspect the code, tweak a single value, and re-export without surprises.',
    previewTitle: 'Master Render Output',
    previewBody: `STATUS: READY (100%)
CODEC:  H.264 High · 1080×1920 @ 60fps
TIME:   11.4s total compile
DRIFT:  0.00px typographic deviation`,
  },
];

export function PinnedHowItWorks() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top+=72',
        end: '+=1600',
        pin: true,
        scrub: 0.4,
        onUpdate: (self) => {
          const p = self.progress;
          if (p < 0.34) setActiveStep(0);
          else if (p < 0.68) setActiveStep(1);
          else setActiveStep(2);
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="how-it-works-heading"
      className="relative border-b border-white/[0.09] bg-[#050505] py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-3">
            <h2
              id="how-it-works-heading"
              className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-5xl [text-wrap:balance]"
            >
              No pixel guessing. Structured code to frame-accurate video.
            </h2>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-[#A1A1AA]">
            <span>Step</span>
            <span className="text-[#D4FF38] font-semibold">0{activeStep + 1}</span>
            <span>/</span>
            <span>03</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12 items-start">
          {/* Step selectors */}
          <div className="lg:col-span-6 space-y-4">
            {STEPS.map((item, idx) => {
              const isActive = reducedMotion ? true : activeStep === idx;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={cn(
                    'w-full text-left rounded-xl border p-6 transition-all duration-200 cursor-pointer',
                    isActive
                      ? 'border-[#D4FF38]/60 bg-[#121216]'
                      : 'border-white/[0.09] bg-[#0B0B0D] opacity-65 hover:opacity-95'
                  )}
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#D4FF38]">
                      {item.step}.
                    </span>
                    <div className="space-y-2">
                      <h3 className="font-display text-xl font-bold text-[#FAFAFA]">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#A1A1AA]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Scrubbed Live Diagram */}
          <div className="lg:col-span-6">
            <div className="rounded-xl border border-white/[0.09] bg-[#0B0B0D] overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/[0.09] bg-[#121216] px-5 py-3">
                <span className="font-mono text-xs text-[#FAFAFA]">
                  {STEPS[activeStep].previewTitle}
                </span>
                <span className="font-mono text-xs tabular-nums text-[#A1A1AA]">
                  Stage {STEPS[activeStep].step} of 03
                </span>
              </div>

              <div className="p-6 space-y-6">
                {/* 3-node pipeline diagram */}
                <div className="grid grid-cols-3 gap-3">
                  {['01 Input', '02 JSON Graph', '03 MP4 Render'].map((label, idx) => (
                    <div
                      key={label}
                      className={cn(
                        'rounded-lg border px-3 py-2.5 text-center font-mono text-xs transition-colors',
                        idx === activeStep
                          ? 'border-[#D4FF38] bg-[#D4FF38]/12 text-[#FAFAFA]'
                          : idx < activeStep
                            ? 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]'
                            : 'border-white/[0.09] bg-[#050505] text-[#52525B]'
                      )}
                    >
                      {label}
                    </div>
                  ))}
                </div>

                <pre className="overflow-x-auto rounded-lg border border-white/[0.09] bg-[#050505] p-5 font-mono text-xs leading-relaxed text-[#FAFAFA]">
                  <code>{STEPS[activeStep].previewBody}</code>
                </pre>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full bg-[#D4FF38] transition-all duration-300"
                    style={{ width: `${((activeStep + 1) / 3) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
