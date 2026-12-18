const MARQUEE_ITEMS = [
  { name: 'Northlight Commerce', metric: '60 fps deterministic MP4' },
  { name: 'Atelier Nord', metric: '11.4s median compile' },
  { name: 'Kinetix Audio', metric: 'Adaptive W×H pixel lock' },
  { name: 'Mercer Editorial', metric: 'Zero hallucinated frames' },
  { name: 'Studio Solis', metric: 'Schema-validated timelines' },
  { name: 'Vance Horology', metric: '81% 3-sec hold rate' },
];

export function MarqueeStrip() {
  const repeated = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <section
      aria-label="Production partners and render metrics"
      className="marquee-container overflow-hidden border-y border-white/[0.08] bg-[#101015] py-5"
    >
      <div className="animate-marquee items-center gap-12">
        {repeated.map((item, idx) => (
          <div key={`${item.name}-${idx}`} className="flex items-center gap-6 shrink-0">
            <span className="font-display text-base font-bold tracking-tight text-[#FAFAFA]">
              {item.name}
            </span>
            <span aria-hidden="true" className="text-[#52525B]">
              ·
            </span>
            <span className="font-mono text-xs tabular-nums text-[#A1A1AA]">
              {item.metric}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
