import React, { useState } from 'react';
import { X, Sliders, Copy, Check, Shield } from 'lucide-react';
import { CopySettingsConfig } from '../../types/cockpit';

interface CopySettingsModalProps {
  open: boolean;
  settings: CopySettingsConfig;
  onClose: () => void;
  onSave: (next: CopySettingsConfig) => void;
}

export const CopySettingsModal: React.FC<CopySettingsModalProps> = ({
  open,
  settings,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<CopySettingsConfig>(settings);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  if (!open) return null;

  const copyWebhook = () => {
    navigator.clipboard?.writeText('https://hooks.nexacopier.com/v1/tv/nx_live_98f2a7c4');
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 1800);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 p-6 sm:p-7 shadow-2xl text-slate-900 dark:text-white">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="cursor-pointer absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 flex items-center justify-center">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Step 3 • Risk &amp; Execution Rules
            </span>
            <h3 className="text-xl font-extrabold tracking-tight">Define Copy Settings</h3>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Position Sizing Mode
              </label>
              <select
                value={draft.riskMode}
                onChange={(e) =>
                  setDraft({ ...draft, riskMode: e.target.value as CopySettingsConfig['riskMode'] })
                }
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3.5 py-2.5 text-sm font-medium"
              >
                <option>Lot Multiplier</option>
                <option>Equity Ratio</option>
                <option>Risk % per Trade</option>
                <option>Fixed Lot</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Default Lot Multiplier
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="20"
                value={draft.defaultMultiplier}
                onChange={(e) =>
                  setDraft({ ...draft, defaultMultiplier: parseFloat(e.target.value) || 1 })
                }
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3.5 py-2.5 text-sm font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Equity Protector Max Daily DD (%)
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="20"
                value={draft.maxDailyDrawdownPct}
                onChange={(e) =>
                  setDraft({ ...draft, maxDailyDrawdownPct: parseFloat(e.target.value) || 4 })
                }
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3.5 py-2.5 text-sm font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Broker Symbol Suffix (Optional)
              </label>
              <input
                type="text"
                value={draft.symbolSuffix}
                onChange={(e) => setDraft({ ...draft, symbolSuffix: e.target.value })}
                placeholder="e.g. .pro or .m"
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3.5 py-2.5 text-sm font-mono"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {[
              { key: 'copySlTp' as const, label: 'Copy Stop Loss & Take Profit' },
              { key: 'copyPendingOrders' as const, label: 'Copy Limit & Stop Orders' },
              { key: 'propFirmRandomDelay' as const, label: 'Prop-Firm Micro-Delay (15–80ms)' },
              { key: 'reverseCopy' as const, label: 'Reverse Copy Mode (Invert Side)' },
            ].map((item) => (
              <label
                key={item.key}
                className="cursor-pointer flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/10 px-3.5 py-2.5"
              >
                <span className="text-xs font-semibold">{item.label}</span>
                <input
                  type="checkbox"
                  checked={draft[item.key]}
                  onChange={(e) => setDraft({ ...draft, [item.key]: e.target.checked })}
                  className="accent-emerald-500 w-4 h-4 cursor-pointer"
                />
              </label>
            ))}
          </div>

          {/* TradingView Webhook Endpoint */}
          <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 mb-1.5">
              <Shield className="w-3.5 h-3.5" />
              TradingView Alert Webhook URL
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-[#070A0F] border border-slate-200 dark:border-white/10 px-3 py-2">
              <code className="text-xs font-mono text-slate-700 dark:text-emerald-300 truncate flex-1">
                https://hooks.nexacopier.com/v1/tv/nx_live_98f2a7c4
              </code>
              <button
                type="button"
                onClick={copyWebhook}
                className="cursor-pointer p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
                title="Copy webhook URL"
              >
                {copiedWebhook ? (
                  <Check className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_0_24px_rgba(16,185,129,0.35)]"
            >
              Save Copy Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
