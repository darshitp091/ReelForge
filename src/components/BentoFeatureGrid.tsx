import { Link } from 'react-router-dom';
import { ArrowUpRight, Code2, Cpu, Layers, SlidersHorizontal, Timer } from 'lucide-react';
import { GENERATED_IMAGES } from '../lib/mock-data';

export function BentoFeatureGrid() {
  return (
    <section
      aria-labelledby="bento-features-heading"
      className="bg-[#0B0B0D] py-20 lg:py-28 border-b border-white/[0.09]"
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
          <div className="md:col-span-4 rounded-xl border border-white/[0.09] bg-[#121216] p-7 flex flex-col justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <Code2 className="h-5 w-5 text-[#D4FF38]" />
              <h3 className="font-display text-2xl font-bold text-[#FAFAFA]">
                Auditable JSON Movie Definitions
              </h3>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                Every reel compiles to a structured JSON scene graph before a single pixel renders.
                Edit copy, swap assets, or adjust easing curves directly in the Code tab—never
                re-roll a blind prompt.
              </p>
            </div>
            <pre className="overflow-x-auto rounded-lg border border-white/[0.09] bg-[#050505] p-4 font-mono text-xs text-[#A1A1AA]">
              <code>{`"elements": [{ "type": "text", "text": "CALIBRE 09", "fontSize": 72, "start": 0.3, "duration": 4.4 }]`}</code>
            </pre>
          </div>

          {/* Tile 2: Tall visual spotlight (2 cols) */}
          <div className="md:col-span-2 rounded-xl border border-white/[0.09] bg-[#121216] overflow-hidden flex flex-col justify-between">
            <div className="relative h-48 overflow-hidden bg-[#050505]">
              <img
                src={GENERATED_IMAGES.watches}
                alt="Macro chronograph vertical frame preview"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121216] via-transparent to-transparent" />
            </div>
            <div className="p-6 space-y-2">
              <Layers className="h-5 w-5 text-[#FAFAFA]" />
              <h3 className="font-display text-xl font-bold text-[#FAFAFA]">
                Text, Stills, or Video In
              </h3>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                Feed a 2-sentence brief, product photography, or raw clips into one unified 9:16
                pipeline.
              </p>
            </div>
          </div>

          {/* Tile 3: 2 cols */}
          <div className="md:col-span-2 rounded-xl border border-white/[0.09] bg-[#121216] p-7 space-y-3">
            <Timer className="h-5 w-5 text-[#22C55E]" />
            <h3 className="font-display text-xl font-bold text-[#FAFAFA]">
              11.4s Median Cloud Render
            </h3>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Preview your timeline live in the browser at zero credit cost, then dispatch 60 fps
              H.264 exports to edge workers.
            </p>
          </div>

          {/* Tile 4: 2 cols */}
          <div className="md:col-span-2 rounded-xl border border-white/[0.09] bg-[#121216] p-7 space-y-3">
            <SlidersHorizontal className="h-5 w-5 text-[#D4FF38]" />
            <h3 className="font-display text-xl font-bold text-[#FAFAFA]">
              Reusable Scene Presets
            </h3>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              Save winning duration, tone, and palette templates so teams ship consistent cuts
              across every campaign.
            </p>
          </div>

          {/* Tile 5: 2 cols */}
          <div className="md:col-span-2 rounded-xl border border-white/[0.09] bg-[#121216] p-7 space-y-3">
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
