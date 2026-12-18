import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Plus, X } from 'lucide-react';
import type { InputType, Template } from '../../lib/mock-data';
import { getTemplates, upsertTemplate } from '../../lib/data/studio';
import { TemplateCard } from '../../components/studio/TemplateCard';
import { MagneticButton } from '../../components/MagneticButton';

export function StudioTemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [inputType, setInputType] = useState<InputType>('text');
  const [durationSec, setDurationSec] = useState(15);
  const [tone, setTone] = useState('Editorial Precision');
  const [presetPrompt, setPresetPrompt] = useState('');

  useEffect(() => {
    getTemplates().then(setTemplates);
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setInputType('text');
    setDurationSec(15);
    setTone('Editorial Precision');
    setPresetPrompt('');
    setModalOpen(true);
  };

  const openEdit = (tpl: Template) => {
    setEditingId(tpl.id);
    setName(tpl.name);
    setDescription(tpl.description);
    setInputType(tpl.input_type);
    setDurationSec(tpl.duration_sec);
    setTone(tpl.tone);
    setPresetPrompt(tpl.preset_prompt);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await upsertTemplate({
      id: editingId || `tpl_${Date.now()}`,
      name: name.trim() || 'Untitled Preset',
      description: description.trim() || 'Saved scene preset.',
      input_type: inputType,
      duration_sec: durationSec,
      tone,
      preset_prompt: presetPrompt.trim() || description.trim(),
      scene_count: 3,
      default_palette: ['#09090B', '#6366F1', '#FAFAFA'],
      usage_count: 1,
    });
    setTemplates(updated);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
            Scene Templates
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Reusable prompt, duration, and tone presets for consistent campaigns.
          </p>
        </div>

        <MagneticButton onClick={openCreate} className="px-4 py-2 text-xs">
          <Plus className="h-3.5 w-3.5" />
          <span>New Template</span>
        </MagneticButton>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {templates.map((tpl) => (
          <TemplateCard key={tpl.id} template={tpl} onEdit={openEdit} />
        ))}
      </div>

      <Dialog.Root open={modalOpen} onOpenChange={setModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/[0.12] bg-[#101015] p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <Dialog.Title className="font-display text-xl font-bold text-[#FAFAFA]">
                {editingId ? 'Edit Template' : 'Create Template'}
              </Dialog.Title>
              <Dialog.Close className="rounded-md p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer">
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="tpl-name" className="text-xs font-medium text-[#A1A1AA]">
                  Template name
                </label>
                <input
                  id="tpl-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor="tpl-type" className="text-xs font-medium text-[#A1A1AA]">
                    Input type
                  </label>
                  <select
                    id="tpl-type"
                    value={inputType}
                    onChange={(e) => setInputType(e.target.value as InputType)}
                    className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
                  >
                    <option value="text">Text</option>
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="tpl-dur" className="text-xs font-medium text-[#A1A1AA]">
                    Duration (s)
                  </label>
                  <input
                    id="tpl-dur"
                    type="number"
                    min={6}
                    max={120}
                    value={durationSec}
                    onChange={(e) => setDurationSec(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3 py-2 font-mono text-xs text-[#FAFAFA]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="tpl-tone" className="text-xs font-medium text-[#A1A1AA]">
                    Tone
                  </label>
                  <input
                    id="tpl-tone"
                    type="text"
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="tpl-desc" className="text-xs font-medium text-[#A1A1AA]">
                  Description
                </label>
                <input
                  id="tpl-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="tpl-prompt" className="text-xs font-medium text-[#A1A1AA]">
                  Default prompt structure
                </label>
                <textarea
                  id="tpl-prompt"
                  rows={3}
                  value={presetPrompt}
                  onChange={(e) => setPresetPrompt(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Dialog.Close className="rounded-lg border border-white/[0.11] bg-[#17171E] px-4 py-2 text-xs font-semibold text-[#A1A1AA] cursor-pointer">
                  Cancel
                </Dialog.Close>
                <MagneticButton type="submit" className="px-5 py-2 text-xs">
                  Save Template
                </MagneticButton>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
