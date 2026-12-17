import React, { useEffect, useState } from 'react';
import { X, ShieldCheck, Eye, EyeOff, Server, Lock, Loader2 } from 'lucide-react';
import { AccountRole, CockpitAccount } from '../../types/cockpit';
import { SUPPORTED_PLATFORMS } from '../../data/platforms';

interface AddAccountModalProps {
  role: AccountRole | null;
  masters: CockpitAccount[];
  authToken?: string | null;
  onClose: () => void;
  onAccountAdded: (account: CockpitAccount, note?: string) => void;
}

const BROKER_PRESETS: Record<string, string[]> = {
  'MetaTrader 4': ['OctaFX-Demo', 'OctaFX-Real', 'Exness-Trial', 'ICMarketsSC-Live05', 'Pepperstone-Live01', 'FTMO-Server2'],
  'MetaTrader 5': ['OctaFX-Demo', 'OctaFX-Real', 'Exness-MT5Trial', 'Exness-MT5Real', 'ICMarketsSC-MT5-2', 'FTMO-Demo', 'FTMO-Server3', 'XMGlobal-MT5', 'VantageInternational-Demo'],
  cTrader: ['ICMarkets-cTrader-Live', 'Pepperstone-cTrader', 'FTMO-cTrader-Cloud'],
  DXtrade: ['FTMO-DXtrade-Live', 'FundedNext-DXtrade', 'MyFundedFX-DXtrade'],
  Tradovate: ['Tradovate-Live-CME', 'Apex-Tradovate-Eval', 'Topstep-Tradovate'],
  NinjaTrader: ['NinjaTrader-Continuum', 'Rithmic-Paper-CME', 'NinjaTrader-Live'],
  TradingView: ['NexaCopier-Webhook-Bridge'],
  'LMAX Exchange': ['LMAX-LD4-Live', 'LMAX-NY4-FIX'],
  FXCM: ['FXCM-USDReal01', 'FXCM-EURReal02'],
  Fortex: ['Fortex-ECN-LD4', 'Fortex-FIX-NY4'],
};

export const AddAccountModal: React.FC<AddAccountModalProps> = ({
  role,
  masters,
  authToken,
  onClose,
  onAccountAdded,
}) => {
  const [platform, setPlatform] = useState(SUPPORTED_PLATFORMS[1].name); // MT5 default
  const [connectionType, setConnectionType] = useState<'ea-bridge' | 'metaapi'>('ea-bridge');
  const [brokerServer, setBrokerServer] = useState('');
  const [serverSuggestions, setServerSuggestions] = useState<string[]>(
    BROKER_PRESETS['MetaTrader 5']
  );
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [nickname, setNickname] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP'>('USD');
  const [template, setTemplate] = useState('1.0x Lot Multiplier');
  const [multiplier, setMultiplier] = useState('1.0');
  const [linkedMasterId, setLinkedMasterId] = useState(masters[0]?.id || '');
  const [connecting, setConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Live MetaApi broker server search for MT4 / MT5
  useEffect(() => {
    const isMt =
      platform.toLowerCase().includes('metatrader') ||
      platform.toLowerCase().includes('mt4') ||
      platform.toLowerCase().includes('mt5');
    if (!isMt) {
      setServerSuggestions(BROKER_PRESETS[platform] || []);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const p = platform.toLowerCase().includes('4') ? 'mt4' : 'mt5';
        const res = await fetch(
          `/api/brokers/servers?platform=${p}&query=${encodeURIComponent(brokerServer.trim())}`
        );
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.servers) && json.servers.length > 0) {
            setServerSuggestions(json.servers);
            return;
          }
        }
      } catch {
        // Use local fallback list
      }
      const fallback = BROKER_PRESETS[platform] || [];
      setServerSuggestions(
        brokerServer.trim()
          ? fallback.filter((s) => s.toLowerCase().includes(brokerServer.trim().toLowerCase()))
          : fallback
      );
    }, 220);

    return () => clearTimeout(timer);
  }, [platform, brokerServer]);

  if (!role) return null;

  const isMaster = role === 'Master';

  const handlePlatformChange = (nextPlatform: string) => {
    setPlatform(nextPlatform);
    setBrokerServer('');
    setServerSuggestions(BROKER_PRESETS[nextPlatform] || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginId.trim()) return;
    setErrorMsg(null);
    setConnecting(true);

    // If user is authenticated, persist & connect via real NexaCopier Cloud Backend + MT5 Bridge
    if (authToken) {
      try {
        const res = await fetch('/api/cockpit/accounts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            role,
            platform,
            connectionType,
            brokerServer: brokerServer.trim(),
            loginId: loginId.trim(),
            password,
            nickname: nickname.trim(),
            currency,
            template: isMaster ? undefined : template,
            multiplier: isMaster ? undefined : parseFloat(multiplier) || 1.0,
            masterId: isMaster ? undefined : linkedMasterId || masters[0]?.id,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setErrorMsg(json.error || 'Failed to connect trading account.');
          setConnecting(false);
          return;
        }
        setConnecting(false);
        onAccountAdded(json.account, json.note);
        onClose();
        return;
      } catch {
        setErrorMsg('Unable to reach cloud connector server. Please try again.');
        setConnecting(false);
        return;
      }
    }

    // Guest sandbox fallback when not logged in
    setTimeout(() => {
      const startBalance = isMaster ? 100000 : 50000;
      const newAccount: CockpitAccount = {
        id: `${role.toLowerCase()}-${Date.now()}`,
        nickname: nickname.trim() || `${platform} ${role} #${loginId.slice(-4)}`,
        role,
        platform,
        brokerServer: brokerServer.trim() || 'Cloud-Server-01',
        loginId: loginId.trim(),
        currency,
        balance: startBalance,
        credit: 0,
        equity: startBalance,
        freeMargin: startBalance * 0.96,
        openTrades: 0,
        template: isMaster ? undefined : template,
        multiplier: isMaster ? undefined : parseFloat(multiplier) || 1.0,
        masterId: isMaster ? undefined : linkedMasterId || masters[0]?.id,
        plan: '7-Day Trial',
        enabled: true,
        status: 'Connected',
        latencyMs: 9 + Math.floor(Math.random() * 5),
      };
      setConnecting(false);
      onAccountAdded(newAccount, 'Added in local preview — sign in free for 7-day cloud persistence');
      onClose();
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.55)] text-slate-900 dark:text-white">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="cursor-pointer absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center border ${
              isMaster
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-500'
                : 'bg-sky-500/15 border-sky-500/35 text-sky-500'
            }`}
          >
            <Server className="w-5 h-5" />
          </div>
          <div>
            <span
              className={`text-[11px] font-bold uppercase tracking-wider ${
                isMaster ? 'text-emerald-600 dark:text-emerald-400' : 'text-sky-600 dark:text-sky-400'
              }`}
            >
              {isMaster ? 'Step 1 • Signal Source' : 'Step 2 • Receiver Account'}
            </span>
            <h3 className="text-xl font-extrabold tracking-tight">
              Login &amp; Connect {role} Account
            </h3>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* Connection Engine Mode Selector */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setConnectionType('ea-bridge')}
              className={`cursor-pointer rounded-xl p-3 text-left border transition ${
                connectionType === 'ea-bridge'
                  ? 'bg-emerald-500/12 border-emerald-500/60 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-[#070A0F] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="text-xs font-extrabold">⚡ Free EA Bridge ($0/mo)</div>
              <div className="text-[11px] opacity-80 mt-0.5">
                Instant MT4/MT5 live balance &amp; copy via NexaCopier EA
              </div>
            </button>
            <button
              type="button"
              onClick={() => setConnectionType('metaapi')}
              className={`cursor-pointer rounded-xl p-3 text-left border transition ${
                connectionType === 'metaapi'
                  ? 'bg-emerald-500/12 border-emerald-500/60 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-[#070A0F] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="text-xs font-extrabold">☁️ MetaApi Cloud</div>
              <div className="text-[11px] opacity-80 mt-0.5">
                Zero-EA cloud terminal (requires funded MetaApi)
              </div>
            </button>
          </div>
          {/* Row 1: Platform & Broker Server */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Trading Platform <span className="text-emerald-500">*</span>
              </label>
              <select
                value={platform}
                onChange={(e) => handlePlatformChange(e.target.value)}
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-3.5 py-2.5 text-sm font-medium"
              >
                {SUPPORTED_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Broker Server <span className="text-emerald-500">*</span>
              </label>
              <input
                type="text"
                required
                autoComplete="off"
                value={brokerServer}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                onChange={(e) => {
                  setBrokerServer(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Type broker server (e.g. OctaFX-Demo)"
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-3.5 py-2.5 text-sm font-mono"
              />
              {showSuggestions && serverSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-30 max-h-48 overflow-y-auto rounded-xl bg-white dark:bg-[#0D131F] border border-slate-200 dark:border-white/15 shadow-2xl py-1">
                  {serverSuggestions.map((srv) => (
                    <button
                      key={srv}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setBrokerServer(srv);
                        setShowSuggestions(false);
                      }}
                      className="cursor-pointer w-full text-left px-3.5 py-2 text-xs font-mono text-slate-800 dark:text-slate-200 hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                    >
                      {srv}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Account Login ID & Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Account Login / Number <span className="text-emerald-500">*</span>
              </label>
              <input
                type="text"
                required
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="e.g. 52094812"
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-3.5 py-2.5 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                {connectionType === 'ea-bridge'
                  ? 'Password (Optional for EA Bridge)'
                  : isMaster
                  ? 'Investor / Trader Password'
                  : 'Trader Password'}{' '}
                {connectionType === 'metaapi' && <span className="text-emerald-500">*</span>}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required={connectionType === 'metaapi'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    connectionType === 'ea-bridge'
                      ? 'Not required — EA runs in your MT5/MT4'
                      : '••••••••••••'
                  }
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none pl-3.5 pr-10 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Row 3: Account Nickname & Currency */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Account Nickname
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={isMaster ? 'e.g. Main Signal MT5' : 'e.g. FTMO 100K Funded'}
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as 'USD' | 'EUR' | 'GBP')}
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-3.5 py-2.5 text-sm font-semibold"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </div>

          {/* Slave-Only Copy Template & Linked Master */}
          {!isMaster && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Slave Replication Mapping
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Copy From Master
                  </label>
                  <select
                    value={linkedMasterId}
                    onChange={(e) => setLinkedMasterId(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3 py-2 text-xs font-medium"
                  >
                    {masters.length === 0 ? (
                      <option value="">Default Master Group</option>
                    ) : (
                      masters.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nickname} ({m.loginId})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Copy Template
                  </label>
                  <select
                    value={template}
                    onChange={(e) => setTemplate(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3 py-2 text-xs font-medium"
                  >
                    <option>1.0x Lot Multiplier</option>
                    <option>0.5x Prop Safe</option>
                    <option>2.0x Scale Mode</option>
                    <option>Equity Ratio Auto</option>
                    <option>Fixed 0.50 Lots</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Multiplier
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="20"
                    value={multiplier}
                    onChange={(e) => setMultiplier(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Security Trust Note */}
          <div className="flex items-start gap-2.5 rounded-xl bg-emerald-500/8 border border-emerald-500/20 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              Credentials are encrypted end-to-end with <strong>AES-256</strong> and routed directly
              through our Equinix LD4 cloud cluster. No VPS required.
            </span>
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
              disabled={connecting}
              className="cursor-pointer inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_0_24px_rgba(16,185,129,0.35)] transition disabled:opacity-70"
            >
              {connecting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authenticating Cloud Node...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Connect {role} Account</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
