import { SettingsTabs } from '../../components/studio/SettingsTabs';

export function StudioSettingsPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
          Workspace Settings
        </h1>
        <p className="text-sm text-[#A1A1AA]">
          Manage your profile, notifications, programmatic API key, and workspace controls.
        </p>
      </div>

      <SettingsTabs />
    </div>
  );
}
