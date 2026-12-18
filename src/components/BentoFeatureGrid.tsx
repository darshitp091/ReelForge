import { Link } from 'react-router-dom';
import { ArrowUpRight, Code2, Cpu, Layers, SlidersHorizontal, Timer } from 'lucide-react';
import { GENERATED_IMAGES } from '../lib/mock-data';

export function BentoFeatureGrid() {
  return (
    <section
      aria-labelledby="bento-features-heading"
      className="bg-[#101015] py-20 lg:py-28 border-b border-white/[0.08]"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-3">
            <h2
              id="bento-features-heading"
              className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-5xl [text-wrap:balance]"
            >
              Every frame inspectable. Every asset on-brand.
            </h2>
          </div>
          <Link
            to="/features"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Explore all capabilities</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-6">
          {/* Tile 1: Wide feature card (4 cols) */}
          <div className="md:col-span-4 rounded-xl border border-white/[0.08] bg-[#17171E] p-7 flex flex-col justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <Code2 className="h-5 w-5 text-[#818CF8]" />
              <h3 className="font-display text-2xl font-bold text-[#FAFAFA]">
                Auditable JSON & deAPI Parameter Specs
              </h3>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                Every video compiles to a structured scene graph and exact deAPI inference dimensions
                before rendering. Edit copy, swap assets, or change aspect ratios directly in the
                playground.
              </p>
            </div>
            <pre className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[#09090B] p-4 font-mono text-xs text-[#A1A1AA]">
              <code>{`"aspect_ratio": "16:9", "width": 1920, "height": 1080, "model": "Ltx2_5_22B_Dist_INT8"`}</code>
            </pre>
          </div>

          {/* Tile 2: Tall visual spotlight (2 cols) */}
          <div className="md:col-span-2 rounded-xl border border-white/[0.08] bg-[#17171E] overflow-hidden flex flex-col justify-between">
            <div className="relative h-48 overflow-hidden bg-[#09090B]">
              <img
                src={GENERATED_IMAGES.watches}
                alt="Macro chronograph frame preview"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#17171E] via-transparent to-transparent" />
            </div>
            <div className="p-6 space-y-2">
              <Layers className="h-5 w-5 text-[#FAFAFA]" />
              <h3 className="font-display text-xl font-bold text-[#FAFAFA]">
                Any Ratio: 9:16, 16:9, or Custom
              </h3>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                Feed a prompt, product photography, or raw clips into an adaptive pipeline supporting vertical, widescreen, and square outputs.
              </p>
            </div>
          </div>

          {/* Tile 3: 2 cols */}
          <div className="md:col-span-2 rounded-xl border border-white/[0.08] bg-[#17171E] p-7 space-y-3">
            <Timer className="h-5 w-5 text-[#10B981]" />
            <h3 className="font-display text-xl font-bold text-[#FAFAFA]">
              Fast GPU Video Synthesis
            </h3>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Preview your timeline live in the browser at zero credit cost, then dispatch diffusion
              and compositor renders on demand.
            </p>
          </div>

          {/* Tile 4: 2 cols */}
          <div className="md:col-span-2 rounded-xl border border-white/[0.08] bg-[#17171E] p-7 space-y-3">
            <SlidersHorizontal className="h-5 w-5 text-[#818CF8]" />
            <h3 className="font-display text-xl font-bold text-[#FAFAFA]">
              Reusable Scene Presets
            </h3>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Save winning duration, tone, and palette templates so teams ship consistent cuts
              across every campaign.
            </p>
          </div>

          {/* Tile 5: 2 cols */}
          <div className="md:col-span-2 rounded-xl border border-white/[0.08] bg-[#17171E] p-7 space-y-3">
            <Cpu className="h-5 w-5 text-[#FAFAFA]" />
            <h3 className="font-display text-xl font-bold text-[#FAFAFA]">
              Public Remix & Attribution
            </h3>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Inspect any public reel’s movie definition in the gallery and fork its exact pacing
              with one click.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
