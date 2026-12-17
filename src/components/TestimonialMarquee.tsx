import type { Testimonial } from '../lib/mock-data';

export function TestimonialMarquee({ testimonials }: { testimonials: Testimonial[] }) {
  const doubled = [...testimonials, ...testimonials];

  return (
    <section
      aria-labelledby="testimonials-heading"
      className="marquee-container overflow-hidden border-b border-white/[0.08] bg-[#050505] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 mb-10">
        <p className="font-mono text-xs text-[#D4FF38] mb-2">Production Teams</p>
        <h2
          id="testimonials-heading"
          className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA] sm:text-4xl [text-wrap:balance]"
        >
          Teams shipping frame-accurate reels.
        </h2>
      </div>

      <div className="animate-marquee-reverse gap-6 px-4">
        {doubled.map((item, idx) => (
          <article
            key={`${item.id}-${idx}`}
            className="w-[340px] sm:w-[400px] shrink-0 rounded-xl border border-white/[0.09] bg-[#0B0B0D] p-6 flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <p className="font-mono text-xs text-[#22C55E] tabular-nums">{item.metric_label}</p>
              <blockquote className="text-sm leading-relaxed text-[#FAFAFA]">
                “{item.quote}”
              </blockquote>
            </div>

            <div className="flex items-center gap-3 border-t border-white/[0.08] pt-4">
              {item.avatar_url ? (
                <img
                  src={item.avatar_url}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#121216] font-display text-xs font-bold text-[#FAFAFA]">
                  {item.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#FAFAFA] truncate">{item.name}</p>
                <p className="text-xs text-[#A1A1AA] truncate">
                  {item.role} · {item.organization}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
