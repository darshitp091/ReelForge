import { useNavigate } from 'react-router-dom';
import { Pencil, Play } from 'lucide-react';
import type { Template } from '../../lib/mock-data';

interface TemplateCardProps {
  template: Template;
  onEdit: (tpl: Template) => void;
}

export function TemplateCard({ template, onEdit }: TemplateCardProps) {
  const navigate = useNavigate();

  return (
    <article className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#101015] p-6 space-y-5">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
            <span className="capitalize">{template.input_type}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{template.duration_sec}s</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{template.scene_count} scenes</span>
          </div>

          <div className="flex items-center gap-1" aria-label="Default palette">
            {template.default_palette.map((hex) => (
              <span
                key={hex}
                className="h-3.5 w-3.5 rounded-full border border-white/20"
                style={{ backgroundColor: hex }}
                title={hex}
              />
            ))}
          </div>
        </div>

        <h3 className="font-display text-xl font-bold text-[#FAFAFA]">{template.name}</h3>
        <p className="text-sm leading-relaxed text-[#A1A1AA]">{template.description}</p>
        <p className="font-mono text-xs text-[#71717A]">
          Tone: {template.tone} · {template.usage_count} renders
        </p>
      </div>

      <div className="flex items-center gap-2 border-t border-white/[0.08] pt-4">
        <button
          type="button"
          onClick={() =>
            navigate(
              `/studio/create?template=${template.id}&type=${template.input_type}&duration=${template.duration_sec}&tone=${encodeURIComponent(template.tone)}&prompt=${encodeURIComponent(template.preset_prompt)}`
            )
          }
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#17171E] border border-white/[0.12] px-3 py-2 text-xs font-semibold text-[#FAFAFA] hover:border-[#6366F1]/50 transition-colors cursor-pointer"
        >
          <Play className="h-3.5 w-3.5 text-[#818CF8]" />
          <span>Use Preset</span>
        </button>
        <button
          type="button"
          onClick={() => onEdit(template)}
          aria-label={`Edit ${template.name}`}
          className="inline-flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#09090B] p-2 text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
