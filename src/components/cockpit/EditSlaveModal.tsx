import React, { useEffect, useState } from 'react';
import { X, Check, Pencil, Layers, Loader2 } from 'lucide-react';
import { CockpitAccount } from '../../types/cockpit';

interface EditSlaveModalProps {
  slave: CockpitAccount | null;
  masters: CockpitAccount[];
  authToken?: string | null;
  onClose: () => void;
  onSaved: (updated: CockpitAccount) => void;
}

function getInitialSelectedMasters(slave: CockpitAccount): {
  allMasters: boolean;
  selectedIds: string[];
} {
  if (slave.masterId === 'ALL') {
    return { allMasters: true, selectedIds: [] };
  }
  if (Array.isArray(slave.masterIds) && slave.masterIds.length > 0) {
    if (slave.masterIds.includes('ALL')) {
      return { allMasters: true, selectedIds: [] };
    }
    return { allMasters: false, selectedIds: slave.masterIds };
  }
  if (slave.masterId) {
    return { allMasters: false, selectedIds: [slave.masterId] };
  }
  return { allMasters: true, selectedIds: [] };
}

export const EditSlaveModal: React.FC<EditSlaveModalProps> = ({
  slave,
  masters,
  authToken,
  onClose,
  onSaved,
}) => {
  const [nickname, setNickname] = useState('');
  const [multiplier, setMultiplier] = useState('1.0');
  const [allMasters, setAllMasters] = useState(true);
  const [selectedMasterIds, setSelectedMasterIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!slave) return;
    setNickname(slave.nickname || '');
    setMultiplier(String(slave.multiplier ?? 1.0));
    const init = getInitialSelectedMasters(slave);
    setAllMasters(init.allMasters);
    setSelectedMasterIds(init.selectedIds);
    setErrorMsg(null);
  }, [slave]);

  if (!slave) return null;

  const toggleMasterSelection = (id: string) => {
    setAllMasters(false);
    setSelectedMasterIds((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nickname.trim() || slave.nickname;
    const parsedMult = Math.max(0.01, Math.min(50, parseFloat(multiplier) || 1.0));

    if (!allMasters && selectedMasterIds.length === 0 && masters.length > 0) {
      setErrorMsg('Select at least one Master account or choose "All Active Masters".');
      return;
    }

    const effectiveAll = allMasters || selectedMasterIds.length === 0;
    const payload = {
      nickname: cleanName,
      multiplier: parsedMult,
      template: `${parsedMult}x Lot Multiplier`,
      masterId: effectiveAll ? 'ALL' : selectedMasterIds[0],
      masterIds: effectiveAll ? [] : selectedMasterIds,
    };

    setSaving(true);
    setErrorMsg(null);

    if (authToken) {
      try {
        const res = await fetch(`/api/cockpit/accounts/${slave.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json?.ok) {
          setErrorMsg(json?.error || 'Could not save Slave settings.');
          setSaving(false);
          return;
        }
        setSaving(false);
        onSaved(json.account);
        onClose();
        return;
      } catch {
        setErrorMsg('Network error while saving Slave settings.');
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    onSaved({
      ...slave,
      ...payload,
    });
    onClose();
  };

  const quickMultipliers = ['0.25', '0.5', '1.0', '1.5', '2.0', '3.0'];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 p-5 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.55)] text-slate-900 dark:text-white">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="cursor-pointer absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3.5 mb-6 pr-8">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 bg-sky-500/15 border-sky-500/35 text-sky-600 dark:text-sky-400">
            <Pencil className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
              Edit Slave Account • {slave.platform}
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold tracking-tight truncate">
              {slave.nickname}
            </h3>
            <div className="text-xs font-mono text-slate-500 truncate">
              {slave.loginId} · {slave.brokerServer}
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          {errorMsg && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-4 py-3 text-xs sm:text-sm font-medium text-rose-600 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* 1. Nickname */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              1. Slave Nickname
            </label>
            <input
              type="text"
              required
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="e.g. FTMO 100K Funded Slave"
              className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white"
            />
          </div>

          {/* 2. Linked Master(s) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              2. Copy Trades From Master
            </label>

            <div className="space-y-2.5">
              {/* Option A: All Active Masters */}
              <button
                type="button"
                onClick={() => {
                  setAllMasters(true);
                  setSelectedMasterIds([]);
                }}
                className={`cursor-pointer w-full text-left p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 ${
                  allMasters
                    ? 'bg-emerald-500/12 border-emerald-500 text-slate-900 dark:text-white'
                    : 'bg-slate-50 dark:bg-[#070A0F] border-slate-200 dark:border-white/12 hover:border-emerald-500/40'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      allMasters
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-500'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold">All Active Masters ({masters.length})</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Automatically mirror trades from every active Master account
                    </div>
                  </div>
                </div>
                <span
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                    allMasters
                      ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                      : 'border-slate-300 dark:border-white/25'
                  }`}
                >
                  {allMasters && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>

              {/* Option B: Specific Master(s) */}
              {masters.length > 0 && (
                <div className="rounded-2xl bg-slate-50/80 dark:bg-[#070A0F] border border-slate-200 dark:border-white/12 p-3 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                    Or select specific Master(s) (1 or multiple):
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {masters.map((m) => {
                      const checked = !allMasters && selectedMasterIds.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleMasterSelection(m.id)}
                          className={`cursor-pointer w-full text-left px-3 py-2.5 rounded-xl border transition flex items-center justify-between gap-2.5 ${
                            checked
                              ? 'bg-emerald-500/12 border-emerald-500/70'
                              : 'bg-white dark:bg-[#0C1118] border-slate-200/80 dark:border-white/8 hover:border-emerald-500/40'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                {m.nickname}
                              </span>
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 shrink-0">
                                {m.platform}
                              </span>
                            </div>
                            <div className="text-xs font-mono text-slate-500 truncate mt-0.5">
                              {m.loginId} · {m.brokerServer}
                            </div>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                                : 'border-slate-300 dark:border-white/25'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 3. Lot Multiplier */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              3. Lot Multiplier
            </label>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {quickMultipliers.map((preset) => {
                const active = parseFloat(multiplier) === parseFloat(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMultiplier(preset)}
                    className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition ${
                      active
                        ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                        : 'bg-slate-50 dark:bg-[#070A0F] border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300 hover:border-emerald-500/40'
                    }`}
                  >
                    {preset}x
                  </button>
                );
              })}
            </div>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                min="0.01"
                max="50"
                required
                value={multiplier}
                onChange={(e) => setMultiplier(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-2.5 pr-24 text-sm font-mono font-bold text-slate-900 dark:text-white"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                × Master Lots
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
              Example: Master opens <strong>0.10 lots</strong> → this Slave opens{' '}
              <strong className="text-emerald-600 dark:text-emerald-400 font-mono">
                {Math.max(0.01, Number(((parseFloat(multiplier) || 1) * 0.1).toFixed(2))).toFixed(2)} lots
              </strong>
              .
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_0_24px_rgba(16,185,129,0.3)] hover:opacity-95 transition disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Save Slave Settings</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
