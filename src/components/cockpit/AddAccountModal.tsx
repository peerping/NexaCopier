import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  ShieldCheck,
  Eye,
  EyeOff,
  Server,
  Lock,
  Loader2,
  Search,
  ChevronDown,
  Check,
  Plus,
} from 'lucide-react';
import { AccountRole, CockpitAccount } from '../../types/cockpit';
import { SUPPORTED_PLATFORMS } from '../../data/platforms';

interface AddAccountModalProps {
  role: AccountRole | null;
  masters: CockpitAccount[];
  authToken?: string | null;
  onClose: () => void;
  onAccountAdded: (account: CockpitAccount, note?: string) => void;
  onUpgradePlan?: () => void;
}

interface BrokerServerItem {
  server: string;
  broker: string;
}

const EXTRA_PLATFORMS = [
  ...SUPPORTED_PLATFORMS.filter(
    (p) => p.name !== 'MetaTrader 5' && p.name !== 'MetaTrader 4'
  ),
  {
    id: 'tradelocker',
    name: 'TradeLocker',
    copierTitle: 'TradeLocker Trade Copier',
    logoUrl: '/logos/dxtrade.webp',
  },
];

const LOCAL_POPULAR_SERVERS: Record<string, BrokerServerItem[]> = {
  'MetaTrader 5': [
    { broker: 'Vantage Markets', server: 'VantageMarkets-Demo' },
    { broker: 'Vantage Markets', server: 'VantageMarkets-Live' },
    { broker: 'Vantage Markets', server: 'VantageMarkets-Live 2' },
    { broker: 'Vantage Markets', server: 'VantageInternational-Demo' },
    { broker: 'Vantage Markets', server: 'VantageInternational-Live' },
    { broker: 'OctaFX', server: 'OctaFX-Demo' },
    { broker: 'OctaFX', server: 'OctaFX-Real' },
    { broker: 'Exness', server: 'Exness-MT5Trial' },
    { broker: 'Exness', server: 'Exness-MT5Real' },
    { broker: 'XM', server: 'XMGlobal-MT5' },
    { broker: 'XM', server: 'XMGlobal-MT5 2' },
    { broker: 'IC Markets', server: 'ICMarketsSC-Demo' },
    { broker: 'IC Markets', server: 'ICMarketsSC-MT5-2' },
    { broker: 'Pepperstone', server: 'Pepperstone-Demo' },
    { broker: 'Pepperstone', server: 'Pepperstone-MT5-Live01' },
    { broker: 'FTMO', server: 'FTMO-Demo' },
    { broker: 'FTMO', server: 'FTMO-Server3' },
    { broker: 'FundedNext', server: 'FundedNext-Server' },
    { broker: 'Funding Pips', server: 'FundingPips-Live' },
    { broker: 'JustMarkets', server: 'JustMarkets-Demo' },
    { broker: 'JustMarkets', server: 'JustMarkets-Live' },
    { broker: 'RoboForex', server: 'RoboForex-ECN' },
    { broker: 'HFM (HotForex)', server: 'HFMarketsSV-Demo' },
    { broker: 'FBS', server: 'FBS-Real' },
    { broker: 'Deriv', server: 'Deriv-Demo' },
    { broker: 'Tickmill', server: 'Tickmill-Live' },
    { broker: 'FP Markets', server: 'FPMarketsLLC-Live' },
    { broker: 'Eightcap', server: 'Eightcap-Live' },
    { broker: 'Valetax Global', server: 'ValetaxGlobal-Live3' },
    { broker: 'Valetax International', server: 'ValetaxIntl-Live2' },
    { broker: 'Valetax International', server: 'ValetaxIntl_Live-2' },
    { broker: 'Valetax', server: 'Valetax-Demo' },
    { broker: 'Valetax', server: 'Valetax-Live' },
    { broker: 'PU Prime', server: 'PUPrime-Live' },
    { broker: 'VT Markets', server: 'VTMarkets-Live' },
  ],
  'MetaTrader 4': [
    { broker: 'Vantage Markets', server: 'VantageMarkets-Demo' },
    { broker: 'Vantage Markets', server: 'VantageMarkets-Live' },
    { broker: 'Vantage Markets', server: 'VantageInternational-Demo' },
    { broker: 'Vantage Markets', server: 'VantageInternational-Live' },
    { broker: 'OctaFX', server: 'OctaFX-Demo' },
    { broker: 'OctaFX', server: 'OctaFX-Real' },
    { broker: 'Exness', server: 'Exness-Trial' },
    { broker: 'Exness', server: 'Exness-Real' },
    { broker: 'XM', server: 'XMGlobal-Demo' },
    { broker: 'XM', server: 'XMGlobal-Real 1' },
    { broker: 'IC Markets', server: 'ICMarketsSC-Demo01' },
    { broker: 'IC Markets', server: 'ICMarketsSC-Live05' },
    { broker: 'Pepperstone', server: 'Pepperstone-Demo01' },
    { broker: 'Pepperstone', server: 'Pepperstone-Live01' },
    { broker: 'FTMO', server: 'FTMO-Demo' },
    { broker: 'FTMO', server: 'FTMO-Server2' },
    { broker: 'JustMarkets', server: 'JustMarkets-Demo' },
    { broker: 'JustMarkets', server: 'JustMarkets-Live' },
    { broker: 'RoboForex', server: 'RoboForex-ECN' },
    { broker: 'HFM (HotForex)', server: 'HFMarketsSV-Live2' },
    { broker: 'FBS', server: 'FBS-Real' },
    { broker: 'Tickmill', server: 'Tickmill-Live' },
    { broker: 'FP Markets', server: 'FPMarketsLLC-Live' },
    { broker: 'Eightcap', server: 'Eightcap-Live' },
    { broker: 'Valetax Global', server: 'ValetaxGlobal-Live3' },
    { broker: 'Valetax International', server: 'ValetaxIntl-Live2' },
    { broker: 'Valetax International', server: 'ValetaxIntl_Live-2' },
    { broker: 'Valetax', server: 'Valetax-Demo' },
    { broker: 'Valetax', server: 'Valetax-Live' },
    { broker: 'PU Prime', server: 'PUPrime-Live' },
    { broker: 'VT Markets', server: 'VTMarkets-Live' },
  ],
  cTrader: [
    { broker: 'FTMO', server: 'FTMO-cTrader' },
    { broker: 'IC Markets', server: 'ICMarkets-cTrader-Live' },
    { broker: 'IC Markets', server: 'ICMarkets-cTrader-Demo' },
    { broker: 'Pepperstone', server: 'Pepperstone-cTrader-Live' },
    { broker: 'Pepperstone', server: 'Pepperstone-cTrader-Demo' },
    { broker: 'FundedNext', server: 'FundedNext-cTrader' },
    { broker: 'FxPro', server: 'FxPro-cTrader' },
    { broker: 'Fusion Markets', server: 'FusionMarkets-cTrader' },
    { broker: 'Purple Trading', server: 'PurpleTrading-cTrader' },
  ],
  DXtrade: [
    { broker: 'FTMO', server: 'FTMO-DXtrade' },
    { broker: 'FundedNext', server: 'FundedNext-DXtrade' },
    { broker: 'The5ers', server: 'The5ers-DXtrade' },
    { broker: 'Goat Funded Trader', server: 'GoatFunded-DXtrade' },
    { broker: 'AquaFunded', server: 'AquaFunded-DXtrade' },
    { broker: 'MyFundedFX / Seacrest', server: 'MyFundedFX-DXtrade' },
    { broker: 'Blue Guardian', server: 'BlueGuardian-DXtrade' },
    { broker: 'E8 Markets', server: 'E8-DXtrade' },
    { broker: 'FXIFY', server: 'FXIFY-DXtrade' },
    { broker: 'Lark Funding', server: 'LarkFunding-DXtrade' },
    { broker: 'Maven Trading', server: 'Maven-DXtrade' },
  ],
  TradeLocker: [
    { broker: 'TradeLocker Live', server: 'TRADELOCKER-LIVE' },
    { broker: 'TradeLocker Demo', server: 'TRADELOCKER-DEMO' },
    { broker: 'FundedNext', server: 'FUNDEDNEXT' },
    { broker: 'Goat Funded Trader', server: 'GOATFUNDED' },
    { broker: 'AquaFunded', server: 'AQUAFUNDED' },
    { broker: 'FunderPro', server: 'FUNDERPRO' },
    { broker: 'HeroFX', server: 'HEROFX' },
    { broker: 'GatesFX', server: 'GATESFX' },
  ],
  Tradovate: [
    { broker: 'Tradovate Live', server: 'Tradovate-Live-CME' },
    { broker: 'Tradovate Demo', server: 'Tradovate-Demo' },
    { broker: 'Apex Trader Funding', server: 'Apex-Tradovate-Eval' },
    { broker: 'Topstep', server: 'Topstep-Tradovate' },
    { broker: 'Take Profit Trader', server: 'TakeProfit-Tradovate-Sim' },
    { broker: 'MyFundedFutures', server: 'MyFundedFutures-Demo' },
    { broker: 'Bulenox', server: 'Bulenox-Tradovate-Demo' },
  ],
  NinjaTrader: [
    { broker: 'NinjaTrader Brokerage', server: 'NinjaTrader-Continuum' },
    { broker: 'Apex / Rithmic', server: 'Rithmic-Apex-CME' },
    { broker: 'Topstep / Rithmic', server: 'Rithmic-Paper-CME' },
    { broker: 'NinjaTrader Live', server: 'NinjaTrader-Live' },
  ],
  TradingView: [{ broker: 'NexaCopier Cloud', server: 'NexaCopier-Webhook-Bridge' }],
  'LMAX Exchange': [
    { broker: 'LMAX Global LD4', server: 'LMAX-LD4-Live' },
    { broker: 'LMAX Global NY4', server: 'LMAX-NY4-FIX' },
    { broker: 'LMAX Global TY3', server: 'LMAX-TY3-Live' },
  ],
  FXCM: [
    { broker: 'FXCM Live', server: 'FXCM-USDReal01' },
    { broker: 'FXCM Demo', server: 'FXCM-USDDemo01' },
  ],
  Fortex: [
    { broker: 'Fortex XForce LD4', server: 'Fortex-ECN-LD4' },
    { broker: 'Fortex XForce NY4', server: 'Fortex-FIX-NY4' },
    { broker: 'Fortex Demo', server: 'Fortex-Demo' },
  ],
};

function getServerEnvBadge(serverName: string): 'Demo' | 'Live' | null {
  const lower = serverName.toLowerCase();
  if (lower.includes('demo') || lower.includes('trial') || lower.includes('paper') || lower.includes('sim')) {
    return 'Demo';
  }
  if (lower.includes('live') || lower.includes('real') || lower.includes('ecn') || lower.includes('pro') || lower.includes('server')) {
    return 'Live';
  }
  return null;
}

export const AddAccountModal: React.FC<AddAccountModalProps> = ({
  role,
  masters,
  authToken,
  onClose,
  onAccountAdded,
  onUpgradePlan,
}) => {
  const [platform, setPlatform] = useState('MetaTrader 5');
  const [brokerServer, setBrokerServer] = useState('');
  const [selectedBrokerName, setSelectedBrokerName] = useState('');
  const [serverDropdownOpen, setServerDropdownOpen] = useState(false);
  const [serverQuery, setServerQuery] = useState('');
  const [serverItems, setServerItems] = useState<BrokerServerItem[]>(
    LOCAL_POPULAR_SERVERS['MetaTrader 5']
  );
  const [searchingServers, setSearchingServers] = useState(false);

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [nickname, setNickname] = useState('');
  const [template, setTemplate] = useState('1.0x Lot Multiplier');
  const [multiplier, setMultiplier] = useState('1.0');
  const [copyAllMasters, setCopyAllMasters] = useState(masters.length !== 1);
  const [selectedMasterIds, setSelectedMasterIds] = useState<string[]>(
    masters.length === 1 ? [masters[0].id] : []
  );
  const [connecting, setConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [upgradeRequired, setUpgradeRequired] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close broker dropdown when clicking outside
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setServerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Auto-focus search input when broker dropdown opens
  useEffect(() => {
    if (serverDropdownOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [serverDropdownOpen]);

  // Live Broker Server Search (200+ popular MT4/MT5 directory + global MetaApi lookup)
  useEffect(() => {
    const isMt =
      platform.toLowerCase().includes('metatrader') ||
      platform.toLowerCase().includes('mt4') ||
      platform.toLowerCase().includes('mt5');

    const localBase = LOCAL_POPULAR_SERVERS[platform] || [];
    const q = serverQuery.trim().toLowerCase();

    if (!isMt) {
      setServerItems(
        q
          ? localBase.filter(
              (item) =>
                item.server.toLowerCase().includes(q) || item.broker.toLowerCase().includes(q)
            )
          : localBase
      );
      setSearchingServers(false);
      return;
    }

    let cancelled = false;
    setSearchingServers(true);

    const timer = setTimeout(async () => {
      try {
        const p = platform.toLowerCase().includes('4') ? 'mt4' : 'mt5';
        const res = await fetch(
          `/api/brokers/servers?platform=${p}&query=${encodeURIComponent(serverQuery.trim())}`
        );
        if (res.ok && !cancelled) {
          const json = await res.json();
          if (Array.isArray(json.items) && json.items.length > 0) {
            setServerItems(json.items);
            setSearchingServers(false);
            return;
          }
          if (Array.isArray(json.servers) && json.servers.length > 0) {
            setServerItems(
              json.servers.map((srv: string) => ({ server: srv, broker: '' }))
            );
            setSearchingServers(false);
            return;
          }
        }
      } catch {
        // Fallback to local popular list
      }

      if (!cancelled) {
        setServerItems(
          q
            ? localBase.filter(
                (item) =>
                  item.server.toLowerCase().includes(q) || item.broker.toLowerCase().includes(q)
              )
            : localBase
        );
        setSearchingServers(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [platform, serverQuery]);

  const exactMatchExists = useMemo(() => {
    const q = serverQuery.trim().toLowerCase();
    if (!q) return true;
    return serverItems.some((item) => item.server.toLowerCase() === q);
  }, [serverItems, serverQuery]);

  if (!role) return null;

  const isMaster = role === 'Master';
  const isOtherPlatform = platform !== 'MetaTrader 5' && platform !== 'MetaTrader 4';
  const isTradingView = platform === 'TradingView';
  const isBridgePlatform =
    platform === 'cTrader' ||
    platform === 'NinjaTrader' ||
    platform === 'Fortex' ||
    platform === 'LMAX Exchange' ||
    platform === 'FXCM';
  const availableExtraPlatforms = isMaster
    ? EXTRA_PLATFORMS
    : EXTRA_PLATFORMS.filter((p) => p.name !== 'TradingView');

  const handlePlatformChange = (nextPlatform: string) => {
    setPlatform(nextPlatform);
    if (nextPlatform === 'TradingView') {
      setBrokerServer('NexaCopier-Webhook-Bridge');
      setSelectedBrokerName('NexaCopier Cloud');
      if (!loginId) setLoginId(`TV-${String(Date.now()).slice(-5)}`);
    } else {
      setBrokerServer('');
      setSelectedBrokerName('');
    }
    setServerQuery('');
    setServerItems(LOCAL_POPULAR_SERVERS[nextPlatform] || []);
    setErrorMsg(null);
  };

  const toggleSlaveMaster = (id: string) => {
    setCopyAllMasters(false);
    setSelectedMasterIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSelectServer = (srv: string, broker = '') => {
    setBrokerServer(srv);
    setSelectedBrokerName(broker);
    setServerDropdownOpen(false);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveServer = isTradingView
      ? 'NexaCopier-Webhook-Bridge'
      : brokerServer.trim();
    const effectiveLogin = isTradingView
      ? loginId.trim() || `TV-${String(Date.now()).slice(-5)}`
      : loginId.trim();

    if (!effectiveServer) {
      setErrorMsg('Please select or enter your broker / prop-firm server name.');
      setServerDropdownOpen(true);
      return;
    }
    if (!effectiveLogin) {
      setErrorMsg('Please enter your account login / username.');
      return;
    }
    if (!isMaster && !copyAllMasters && selectedMasterIds.length === 0 && masters.length > 0) {
      setErrorMsg('Select at least one Master account or choose "All Active Masters".');
      return;
    }

    const useAllMasters = copyAllMasters || selectedMasterIds.length === 0;
    const parsedMult = Math.max(0.01, parseFloat(multiplier) || 1.0);
    setErrorMsg(null);
    setConnecting(true);

    // Authenticated cloud connection via NexaCopier Backend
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
            brokerServer: effectiveServer,
            loginId: effectiveLogin,
            password,
            nickname: nickname.trim(),
            template: isMaster ? undefined : `${parsedMult}x Lot Multiplier`,
            multiplier: isMaster ? undefined : parsedMult,
            masterId: isMaster ? undefined : useAllMasters ? 'ALL' : selectedMasterIds[0],
            masterIds: isMaster ? undefined : useAllMasters ? [] : selectedMasterIds,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setErrorMsg(json.error || 'Failed to connect trading account.');
          setUpgradeRequired(Boolean(json.upgradeRequired));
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

    setErrorMsg('Please sign in to connect live trading accounts.');
    setConnecting(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 p-5 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.55)] text-slate-900 dark:text-white">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="cursor-pointer absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3.5 mb-6 pr-8">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 ${
              isMaster
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-400'
                : 'bg-sky-500/15 border-sky-500/35 text-sky-600 dark:text-sky-400'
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
              {isMaster ? 'Signal Source Account' : 'Receiver Copy Account'}
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold tracking-tight">
              Add {role} Account
            </h3>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {errorMsg && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-4 py-3 text-xs sm:text-sm font-medium text-rose-600 dark:text-rose-300 space-y-2.5">
              <div>{errorMsg}</div>
              {upgradeRequired && onUpgradePlan && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onUpgradePlan();
                  }}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-xs shadow-sm hover:opacity-95 transition"
                >
                  Upgrade Plan →
                </button>
              )}
            </div>
          )}

          {/* 1. Quick Platform Selector (MT5 / MT4 / Other) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              1. Trading Platform <span className="text-emerald-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['MetaTrader 5', 'MetaTrader 4'] as const).map((plat) => {
                const active = platform === plat;
                return (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => handlePlatformChange(plat)}
                    className={`cursor-pointer py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow-xs'
                        : 'bg-slate-50 dark:bg-[#070A0F] border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300 hover:border-emerald-500/40'
                    }`}
                  >
                    <span>{plat === 'MetaTrader 5' ? 'MT5' : 'MT4'}</span>
                    <span className="hidden sm:inline font-medium opacity-75">
                      ({plat === 'MetaTrader 5' ? 'MetaTrader 5' : 'MetaTrader 4'})
                    </span>
                  </button>
                );
              })}

              <select
                value={isOtherPlatform ? platform : ''}
                onChange={(e) => {
                  if (e.target.value) handlePlatformChange(e.target.value);
                }}
                aria-label="Other trading platforms"
                className={`cursor-pointer py-2.5 px-2.5 sm:px-3 rounded-xl border text-xs sm:text-sm font-bold focus:outline-none transition ${
                  isOtherPlatform
                    ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-[#070A0F] border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300'
                }`}
              >
                <option value="">More Platforms...</option>
                {availableExtraPlatforms.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2. Searchable Broker / Prop-Firm Server Dropdown */}
          {!isTradingView && (
          <div ref={dropdownRef} className="relative">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              2. {platform === 'DXtrade' ? 'Prop Firm / DXtrade Server or URL' : `Broker / Prop Firm Server (${platform})`}{' '}
              <span className="text-emerald-500">*</span>
            </label>

            {/* Dropdown Trigger */}
            <button
              type="button"
              onClick={() => setServerDropdownOpen((v) => !v)}
              className={`cursor-pointer w-full flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-[#070A0F] border px-4 py-3 text-left transition ${
                serverDropdownOpen
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 dark:border-white/15 hover:border-emerald-500/50'
              }`}
            >
              <div className="min-w-0 flex items-center gap-2.5">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                {brokerServer ? (
                  <div className="truncate flex items-center gap-2">
                    <span className="text-sm font-mono font-bold text-slate-900 dark:text-white truncate">
                      {brokerServer}
                    </span>
                    {selectedBrokerName && (
                      <span className="hidden sm:inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                        {selectedBrokerName}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-sm text-slate-400 truncate">
                    Search &amp; select broker server (e.g. VantageMarkets-Demo)...
                  </span>
                )}
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                  serverDropdownOpen ? 'rotate-180 text-emerald-500' : ''
                }`}
              />
            </button>

            {/* Searchable Dropdown Panel */}
            {serverDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-2 z-40 rounded-2xl bg-white dark:bg-[#0E141D] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden">
                {/* Sticky Search Box inside Dropdown */}
                <div className="p-2.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/80 dark:bg-[#090D13]">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={serverQuery}
                      onChange={(e) => setServerQuery(e.target.value)}
                      placeholder="Type broker or server (Vantage, Exness, OctaFX, XM, FTMO...)"
                      className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-white dark:bg-[#0E141D] border border-slate-200 dark:border-white/12 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                    />
                    {searchingServers && (
                      <Loader2 className="w-4 h-4 text-emerald-500 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                    )}
                  </div>
                </div>

                {/* Matching Servers List */}
                <div className="max-h-60 overflow-y-auto py-1.5 divide-y divide-slate-100/80 dark:divide-white/5">
                  {serverItems.length === 0 && !serverQuery.trim() ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-400">
                      Start typing your broker name to search servers...
                    </div>
                  ) : (
                    serverItems.map((item) => {
                      const isSelected = brokerServer === item.server;
                      const envBadge = getServerEnvBadge(item.server);
                      return (
                        <button
                          key={item.server}
                          type="button"
                          onClick={() => handleSelectServer(item.server, item.broker)}
                          className={`cursor-pointer w-full px-4 py-2.5 text-left flex items-center justify-between gap-2 transition ${
                            isSelected
                              ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                              : 'hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-mono font-semibold text-slate-900 dark:text-white truncate">
                              {item.server}
                            </div>
                            {item.broker && (
                              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {item.broker}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {envBadge && (
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                  envBadge === 'Demo'
                                    ? 'bg-sky-500/12 text-sky-600 dark:text-sky-400'
                                    : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {envBadge}
                              </span>
                            )}
                            {isSelected && <Check className="w-4 h-4 text-emerald-500" />}
                          </div>
                        </button>
                      );
                    })
                  )}

                  {/* Always allow custom server entry if client uses a regional/unlisted broker */}
                  {serverQuery.trim().length > 0 && !exactMatchExists && (
                    <button
                      type="button"
                      onClick={() => handleSelectServer(serverQuery.trim(), 'Custom Broker')}
                      className="cursor-pointer w-full px-4 py-3 text-left flex items-center gap-2 text-sm font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/[0.06] hover:bg-emerald-500/12 transition"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        Use custom server: <span className="font-mono">{serverQuery.trim()}</span>
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
          )}

          {/* 3. Account Login Number & Password */}
          {!isTradingView && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                3.{' '}
                {platform === 'TradeLocker'
                  ? 'TradeLocker Email'
                  : platform === 'DXtrade' || platform === 'Tradovate'
                  ? `${platform} Username`
                  : 'Account Login / ID'}{' '}
                <span className="text-emerald-500">*</span>
              </label>
              <input
                type="text"
                required
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder={
                  platform === 'TradeLocker'
                    ? 'trader@email.com'
                    : platform === 'DXtrade' || platform === 'Tradovate'
                    ? 'Username or Account ID'
                    : 'e.g. 213891421'
                }
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-2.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                {isBridgePlatform
                  ? '4. Password / API Token (Optional)'
                  : isMaster
                  ? '4. Password (Investor / Main)'
                  : '4. Trader Password'}{' '}
                {!isBridgePlatform && <span className="text-emerald-500">*</span>}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required={!isBridgePlatform}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isBridgePlatform ? 'Optional (Bridge uses Token)' : '••••••••••••'}
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none pl-4 pr-10 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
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
          )}

          {/* 4. Account Name (Optional — Currency removed, auto-detected from broker) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Account Name <span className="font-normal normal-case text-slate-400">(Optional)</span>
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={
                isMaster ? 'e.g. Vantage Main Signal MT5' : 'e.g. FTMO 100K Funded Slave'
              }
              className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>

          {/* Slave-Only Copy Template & Flexible Linked Master(s) */}
          {!isMaster && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Slave Copy &amp; Master Assignment (Editable Anytime)
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Copy Trades From Master(s)
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCopyAllMasters(true);
                      setSelectedMasterIds([]);
                    }}
                    className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      copyAllMasters
                        ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                        : 'bg-white dark:bg-[#070A0F] border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    All Active Masters ({masters.length})
                  </button>
                  {masters.map((m) => {
                    const checked = !copyAllMasters && selectedMasterIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleSlaveMaster(m.id)}
                        className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${
                          checked
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                            : 'bg-white dark:bg-[#070A0F] border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                        <span>
                          {m.nickname} ({m.platform})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Risk Mode
                  </label>
                  <select
                    value={template}
                    onChange={(e) => setTemplate(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    <option>1.0x Lot Multiplier</option>
                    <option>0.5x Prop Safe</option>
                    <option>2.0x Scale Mode</option>
                    <option>Equity Ratio Auto</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Lot Multiplier
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max="50"
                    value={multiplier}
                    onChange={(e) => setMultiplier(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Security Trust Note */}
          <div className="flex items-start gap-2.5 rounded-xl bg-emerald-500/8 border border-emerald-500/20 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              {isTradingView ? (
                <>
                  Generates a dedicated <strong>Live TradingView Webhook URL</strong> immediately on
                  connect so every alert copies across all linked Slaves.
                </>
              ) : isBridgePlatform ? (
                <>
                  100% Real Live Connection — generates your encrypted <strong>AccountToken</strong>{' '}
                  &amp; official <strong>{platform} Bridge Connector</strong> (no fake sandbox
                  balance).
                </>
              ) : (
                <>
                  Encrypted with <strong>AES-256</strong>. Direct live broker authentication &amp;
                  real-time balance/trade sync — no VPS required.
                </>
              )}
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-1">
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
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Connect {role}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
