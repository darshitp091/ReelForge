import { useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import * as Switch from '@radix-ui/react-switch';
import { Check, Copy } from 'lucide-react';
import { cn } from '../../lib/utils';
import { MagneticButton } from '../MagneticButton';

export function SettingsTabs() {
  const [fullName, setFullName] = useState('Maya Chen');
  const [org, setOrg] = useState('Northlight Commerce');
  const [email, setEmail] = useState('maya@northlight.studio');
  const [savedNotice, setSavedNotice] = useState('');

  const [notifyRender, setNotifyRender] = useState(true);
  const [notifyDigest, setNotifyDigest] = useState(true);
  const [notifyFailures, setNotifyFailures] = useState(true);
  const [copiedKey, setCopiedKey] = useState(false);

  const apiKey = 'rf_live_98a4f21c8e1204f9a77b3e11';

  const triggerSave = (section: string) => {
    setSavedNotice(`${section} preferences saved.`);
    setTimeout(() => setSavedNotice(''), 2400);
  };

  return (
    <Tabs.Root defaultValue="profile" className="space-y-6">
      <Tabs.List className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.08] bg-[#101015] p-1">
        {[
          { id: 'profile', label: 'Profile' },
          { id: 'account', label: 'Account' },
          { id: 'notifications', label: 'Notifications' },
          { id: 'api', label: 'API & Integrations' },
          { id: 'danger', label: 'Danger Zone' },
        ].map((tab) => (
          <Tabs.Trigger
            key={tab.id}
            value={tab.id}
            className={cn(
              'rounded-md px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
              'text-[#A1A1AA] data-[state=active]:bg-[#6366F1] data-[state=active]:text-[#FAFAFA]'
            )}
          >
            {tab.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>

      {savedNotice && (
        <div
          role="status"
          className="rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-2.5 text-xs text-[#10B981]"
        >
          {savedNotice}
        </div>
      )}

      <Tabs.Content value="profile" className="rounded-xl border border-white/[0.08] bg-[#101015] p-6 max-w-2xl space-y-5">
        <h2 className="font-display text-lg font-bold text-[#FAFAFA]">Creator Profile</h2>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="set-name" className="text-xs font-medium text-[#A1A1AA]">
              Display name
            </label>
            <input
              id="set-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3.5 py-2 text-sm text-[#FAFAFA]"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="set-org" className="text-xs font-medium text-[#A1A1AA]">
              Studio / Organization
            </label>
            <input
              id="set-org"
              type="text"
              value={org}
              onChange={(e) => setOrg(e.target.value)}
              className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3.5 py-2 text-sm text-[#FAFAFA]"
            />
          </div>
        </div>
        <MagneticButton onClick={() => triggerSave('Profile')} className="px-5 py-2 text-xs">
          Save Profile
        </MagneticButton>
      </Tabs.Content>

      <Tabs.Content value="account" className="rounded-xl border border-white/[0.08] bg-[#101015] p-6 max-w-2xl space-y-5">
        <h2 className="font-display text-lg font-bold text-[#FAFAFA]">Account & Security</h2>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="set-email" className="text-xs font-medium text-[#A1A1AA]">
              Primary email
            </label>
            <input
              id="set-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-white/[0.11] bg-[#09090B] px-3.5 py-2 text-sm text-[#FAFAFA]"
            />
          </div>
        </div>
        <MagneticButton onClick={() => triggerSave('Account')} className="px-5 py-2 text-xs">
          Update Account
        </MagneticButton>
      </Tabs.Content>

      <Tabs.Content value="notifications" className="rounded-xl border border-white/[0.08] bg-[#101015] p-6 max-w-2xl space-y-6">
        <h2 className="font-display text-lg font-bold text-[#FAFAFA]">Pipeline Notifications</h2>
        <div className="space-y-4 divide-y divide-white/[0.06]">
          {[
            {
              id: 'n-render',
              label: 'Render master ready',
              desc: 'Notify when 60 fps cloud exports finish.',
              checked: notifyRender,
              set: setNotifyRender,
            },
            {
              id: 'n-fail',
              label: 'Pipeline errors & schema warnings',
              desc: 'Immediate alert if an asset codec mismatches.',
              checked: notifyFailures,
              set: setNotifyFailures,
            },
            {
              id: 'n-digest',
              label: 'Weekly view & hold-rate digest',
              desc: 'Monday summary of top-performing reels.',
              checked: notifyDigest,
              set: setNotifyDigest,
            },
          ].map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 pt-4 first:pt-0">
              <div>
                <p className="text-sm font-medium text-[#FAFAFA]">{item.label}</p>
                <p className="text-xs text-[#A1A1AA]">{item.desc}</p>
              </div>
              <Switch.Root
                checked={item.checked}
                onCheckedChange={item.set}
                aria-label={item.label}
                className="relative h-6 w-11 shrink-0 rounded-full bg-white/10 transition-colors data-[state=checked]:bg-[#6366F1] cursor-pointer"
              >
                <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-[#FAFAFA] transition-transform data-[state=checked]:translate-x-[22px]" />
              </Switch.Root>
            </div>
          ))}
        </div>
        <MagneticButton onClick={() => triggerSave('Notification')} className="px-5 py-2 text-xs">
          Save Preferences
        </MagneticButton>
      </Tabs.Content>

      <Tabs.Content value="api" className="rounded-xl border border-white/[0.08] bg-[#101015] p-6 max-w-2xl space-y-5">
        <h2 className="font-display text-lg font-bold text-[#FAFAFA]">Programmatic Render API</h2>
        <p className="text-xs leading-relaxed text-[#A1A1AA]">
          Dispatch JSON movie definitions directly from your CMS or CI pipeline. Keep this key
          private on your server.
        </p>
        <div className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.11] bg-[#09090B] px-4 py-2.5">
          <code className="font-mono text-xs text-[#FAFAFA] truncate">{apiKey}</code>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(apiKey).catch(() => {});
              setCopiedKey(true);
              setTimeout(() => setCopiedKey(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA] shrink-0 cursor-pointer"
          >
            {copiedKey ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedKey ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </Tabs.Content>

      <Tabs.Content value="danger" className="rounded-xl border border-[#EF4444]/30 bg-[#101015] p-6 max-w-2xl space-y-4">
        <h2 className="font-display text-lg font-bold text-[#EF4444]">Danger Zone</h2>
        <p className="text-sm text-[#A1A1AA]">
          Deleting this workspace permanently removes all private reels, templates, and scheduled
          jobs. This action cannot be undone.
        </p>
        <button
          type="button"
          onClick={() => triggerSave('Workspace deletion confirmation dialog')}
          className="rounded-lg border border-[#EF4444]/50 bg-[#EF4444]/10 px-4 py-2 text-xs font-semibold text-[#EF4444] hover:bg-[#EF4444]/20 transition-colors cursor-pointer"
        >
          Request Workspace Deletion
        </button>
      </Tabs.Content>
    </Tabs.Root>
  );
}
