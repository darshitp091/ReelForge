import { Link } from 'react-router-dom';
import { REELS_FIXTURES } from '../lib/mock-data';
import { ReelVideoCanvas } from '../components/ReelVideoCanvas';
import { MagneticButton } from '../components/MagneticButton';

const FEATURE_SECTIONS = [
  {
    index: '01',
    title: 'Auditable JSON Movie Definitions',
    description:
      'Every video begins as a human-readable JSON scene graph. Exact coordinates, easing timings, font weights, and hex colors live in one versionable file—meaning zero typographic hallucination and zero pixel drift.',
    codeSnippet: `"scenes": [{\n  "id": "scene_01_hook",\n  "duration": 4.5,\n  "elements": [{ "type": "text", "text": "CALIBRE 09", "fontSize": 72 }]\n}]`,
    reel: REELS_FIXTURES[0],
  },
  {
    index: '02',
    title: 'Unified Text, Image & Video Ingestion',
    description:
      'Start from a plain-English brief, drop macro stills from a product shoot, or pass raw B-roll clips. The compiler aligns pacing, safe-zone captions, and background transitions across 9:16, 16:9, 1:1, and custom resolutions.',
    codeSnippet: `"input_type": "video",\n"aspect_ratio": "16:9",\n"width": 1920,\n"height": 1080,\n"fps": 60`,
    reel: REELS_FIXTURES[1],
  },
  {
    index: '03',
    title: 'Instant Browser Preview Before Cloud Render',
    description:
      'Preview your compiled JSON timeline directly in the browser before spending a single render credit. When the cut is locked, dispatch to edge render workers for a 60 fps H.264 master.',
    codeSnippet: `"quality": "high",\n"worker": "eu-west-2",\n"compile_ms": 11380,\n"credits_spent": 15`,
    reel: REELS_FIXTURES[2],
  },
];

export function FeaturesPage() {
  return (
    <div className="bg-[#09090B] pb-24">
      <section className="border-b border-white/[0.08] py-20 lg:py-28">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 space-y-6">
          <p className="font-mono text-xs text-[#818CF8]">Capabilities</p>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-6xl max-w-3xl [text-wrap:balance]">
            Engineered for teams who cannot afford random frames.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#A1A1AA]">
            Inspect how ReelForge pairs deAPI video synthesis with structured scene graphs and live preview compositing.
          </p>
        </div>
      </section>

      <div className="divide-y divide-white/[0.08]">
        {FEATURE_SECTIONS.map((sec, i) => (
          <section key={sec.index} className="py-20 lg:py-24">
            <div className="mx-auto max-w-[1280px] px-5 sm:px-8 grid grid-cols-1 gap-12 lg:grid-cols-12 items-center">
              <div className={`lg:col-span-7 space-y-6 ${i % 2 === 1 ? 'lg:order-2' : ''}`}>
                <span className="font-mono text-xs text-[#818CF8]">{sec.index}. Capability</span>
                <h2 className="font-display text-3xl font-bold text-[#FAFAFA] sm:text-4xl [text-wrap:balance]">
                  {sec.title}
                </h2>
                <p className="text-base leading-relaxed text-[#A1A1AA] max-w-xl">
                  {sec.description}
                </p>
                <pre className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#101015] p-5 font-mono text-xs leading-relaxed text-[#FAFAFA]">
                  <code>{sec.codeSnippet}</code>
                </pre>
                <div className="pt-2">
                  <Link
                    to="/studio/create"
                    className="text-sm font-semibold text-[#FAFAFA] hover:text-[#818CF8] transition-colors"
                  >
                    Try this workflow in Studio →
                  </Link>
                </div>
              </div>

              <div className={`lg:col-span-5 flex justify-center ${i % 2 === 1 ? 'lg:order-1' : ''}`}>
                <div className="w-[260px] sm:w-[290px] aspect-[9/16] rounded-[28px] border border-white/[0.12] bg-[#101015] p-2">
                  <ReelVideoCanvas
                    movie={sec.reel.movie_definition}
                    fallbackImage={sec.reel.thumbnail_url}
                    autoPlay
                    showControls
                    className="h-full w-full rounded-[22px]"
                  />
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>

      <section className="mx-auto max-w-[1280px] px-5 sm:px-8 pt-10 text-center">
        <MagneticButton to="/studio/create" className="px-7 py-3.5">
          Open ReelForge Studio
        </MagneticButton>
      </section>
    </div>
  );
}
