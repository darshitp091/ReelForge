import { Link } from 'react-router-dom';
import { MagneticButton } from '../components/MagneticButton';

export function AboutPage() {
  return (
    <div className="bg-[#09090B] pb-24">
      <section className="border-b border-white/[0.08] py-20 lg:py-28">
        <div className="mx-auto max-w-[960px] px-5 sm:px-8 space-y-6">
          <p className="font-mono text-xs text-[#818CF8]">About ReelForge</p>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-6xl [text-wrap:balance]">
            Software-grade determinism for short-form video.
          </h1>
          <p className="text-lg leading-relaxed text-[#A1A1AA]">
            Most video AI tools treat video as a black-box pixel prediction problem. We treat it as
            a compiler problem.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[960px] px-5 sm:px-8 py-16 space-y-12">
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">
            01. Why JSON instead of generative pixel diffusion
          </h2>
          <p className="text-base leading-relaxed text-[#A1A1AA]">
            Diffusion models hallucinate brand marks, distort product silhouettes, and make it
            impossible to change a single caption without regenerating the entire clip. By compiling
            scripts, stills, and clips into a strict JSON movie definition first, every layer stays
            editable, diffable, and pixel-accurate.
          </p>
        </div>

        <div className="space-y-4 border-t border-white/[0.08] pt-10">
          <h2 className="font-display text-2xl font-bold text-[#FAFAFA]">
            02. Built for real creative & engineering teams
          </h2>
          <p className="text-base leading-relaxed text-[#A1A1AA]">
            Designers get exact typography and color control. Engineers get a clean schema they can
            audit, version, and trigger from CI or CMS webhooks. Marketers get fast turnaround
            without compromising visual craft.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-white/[0.08] pt-10">
          <MagneticButton to="/studio/create" className="px-6 py-3">
            Open Studio
          </MagneticButton>
          <Link
            to="/how-it-works"
            className="rounded-lg border border-white/[0.12] bg-[#101015] px-5 py-3 text-sm font-semibold text-[#FAFAFA] hover:bg-[#17171E] transition-colors"
          >
            Read the Architecture
          </Link>
        </div>
      </section>
    </div>
  );
}
