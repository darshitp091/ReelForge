export function PrivacyPage() {
  return (
    <div className="bg-[#09090B] py-20">
      <div className="mx-auto max-w-[780px] px-5 sm:px-8 space-y-8">
        <div className="space-y-2 border-b border-white/[0.08] pb-6">
          <p className="font-mono text-xs text-[#818CF8]">Legal</p>
          <h1 className="font-display text-4xl font-extrabold text-[#FAFAFA]">Privacy Policy</h1>
          <p className="text-xs text-[#71717A]">Effective December 16, 2026</p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-[#A1A1AA]">
          <p>
            ReelForge processes media assets, narration scripts, and JSON movie definitions solely
            to compile and render your requested video exports. Private workspace reels remain
            inaccessible to other users unless explicitly toggled to Public Gallery visibility.
          </p>
          <p>
            You may export or permanently delete any reel, template, or account record directly from
            Studio Settings at any time.
          </p>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="bg-[#09090B] py-20">
      <div className="mx-auto max-w-[780px] px-5 sm:px-8 space-y-8">
        <div className="space-y-2 border-b border-white/[0.08] pb-6">
          <p className="font-mono text-xs text-[#818CF8]">Legal</p>
          <h1 className="font-display text-4xl font-extrabold text-[#FAFAFA]">Terms of Service</h1>
          <p className="text-xs text-[#71717A]">Effective December 16, 2026</p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-[#A1A1AA]">
          <p>
            You retain full ownership of all uploaded assets, compiled movie definitions, and
            rendered MP4 outputs generated within your ReelForge workspace.
          </p>
          <p>
            Render credits correspond to cloud compositing compute consumed on final video exports.
            Public gallery items marked for remixing allow other creators to fork the structural
            JSON scene graph while substituting their own licensed media.
          </p>
        </div>
      </div>
    </div>
  );
}
