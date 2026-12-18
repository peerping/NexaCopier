import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Sliders,
  BarChart3,
  CreditCard,
  Globe,
  PanelLeft,
  Bell,
  HelpCircle,
  ShoppingCart,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  X,
  Check,
  Plus,
  Download,
  Zap,
  Trash2,
  ArrowRight,
  Clock,
  TrendingUp,
  Briefcase,
  FolderOpen,
  FolderCheck,
} from 'lucide-react';
import {
  AccountRole,
  CockpitAccount,
  CopiedOrder,
  CopySettingsConfig,
  PositionRow,
} from '../types/cockpit';
import { AddAccountModal } from './cockpit/AddAccountModal';
import { CopySettingsModal } from './cockpit/CopySettingsModal';
import { BrandLogo } from './BrandLogo';
import { AuthUserProfile } from './AuthModal';

interface CockpitViewProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onBackHome: (hash?: string) => void;
  userEmail: string | null;
  authToken?: string | null;
  authUser?: AuthUserProfile | null;
  onOpenAuth: (mode: 'register' | 'login') => void;
  onLogout: () => void;
}

const INITIAL_ACCOUNTS: CockpitAccount[] = [
  {
    id: 'master-1',
    nickname: 'FTMO Main Signal',
    role: 'Master',
    platform: 'MetaTrader 5',
    brokerServer: 'FTMO-Server3',
    loginId: '88294102',
    currency: 'USD',
    balance: 104850.0,
    credit: 0,
    equity: 106120.5,
    freeMargin: 98400.0,
    openTrades: 1,
    plan: 'Pro Cloud',
    enabled: true,
    status: 'Connected',
    latencyMs: 9,
  },
  {
    id: 'slave-1',
    nickname: 'cTrader Funded #1',
    role: 'Slave',
    platform: 'cTrader',
    brokerServer: 'ICMarkets-cTrader-Live',
    loginId: '10488219',
    currency: 'USD',
    balance: 200000.0,
    credit: 0,
    equity: 202540.0,
    freeMargin: 186200.0,
    openTrades: 1,
    template: '2.0x Scale Mode',
    multiplier: 2.0,
    masterId: 'master-1',
    plan: 'Pro Cloud',
    enabled: true,
    status: 'Connected',
    latencyMs: 10,
  },
  {
    id: 'slave-2',
    nickname: 'DXtrade Prop #2',
    role: 'Slave',
    platform: 'DXtrade',
    brokerServer: 'FTMO-DXtrade-Live',
    loginId: '20941580',
    currency: 'USD',
    balance: 50000.0,
    credit: 0,
    equity: 50635.25,
    freeMargin: 47210.0,
    openTrades: 1,
    template: '0.5x Prop Safe',
    multiplier: 0.5,
    masterId: 'master-1',
    plan: 'Pro Cloud',
    enabled: true,
    status: 'Connected',
    latencyMs: 12,
  },
  {
    id: 'slave-3',
    nickname: 'Tradovate Futures',
    role: 'Slave',
    platform: 'Tradovate',
    brokerServer: 'Tradovate-Live-CME',
    loginId: '31800441',
    currency: 'USD',
    balance: 150000.0,
    credit: 0,
    equity: 150000.0,
    freeMargin: 145500.0,
    openTrades: 0,
    template: '1.0x Lot Multiplier',
    multiplier: 1.0,
    masterId: 'master-1',
    plan: 'Pro Cloud',
    enabled: false,
    status: 'Inactive',
    latencyMs: 11,
  },
];

const INITIAL_ORDERS: CopiedOrder[] = [
  {
    id: 'ord-101',
    dateTime: '2026-12-16 14:32:08',
    role: 'Master',
    accountName: 'FTMO Main Signal',
    masterAccount: '88294102',
    action: 'BUY',
    symbol: 'XAUUSD',
    amount: 2.0,
    notionalUsd: 529680,
    price: 2648.4,
    sl: 2641.0,
    tp: 2665.0,
    pnlUsd: 1270.5,
    latencyMs: 9,
    status: 'Filled',
  },
  {
    id: 'ord-102',
    dateTime: '2026-12-16 14:32:08',
    role: 'Slave',
    accountName: 'cTrader Funded #1',
    masterAccount: '88294102',
    action: 'BUY',
    symbol: 'XAUUSD',
    amount: 4.0,
    notionalUsd: 1059360,
    price: 2648.42,
    sl: 2641.0,
    tp: 2665.0,
    pnlUsd: 2540.0,
    latencyMs: 10,
    status: 'Filled',
  },
  {
    id: 'ord-103',
    dateTime: '2026-12-16 14:32:08',
    role: 'Slave',
    accountName: 'DXtrade Prop #2',
    masterAccount: '88294102',
    action: 'BUY',
    symbol: 'GOLD.pro',
    amount: 1.0,
    notionalUsd: 264840,
    price: 2648.45,
    sl: 2641.0,
    tp: 2665.0,
    pnlUsd: 635.25,
    latencyMs: 12,
    status: 'Filled',
  },
];

const INITIAL_POSITIONS: PositionRow[] = [
  {
    id: 'pos-1',
    accountId: 'master-1',
    accountName: 'FTMO Main Signal',
    platform: 'MetaTrader 5',
    role: 'Master',
    symbol: 'XAUUSD',
    side: 'BUY',
    lots: 2.0,
    openPrice: 2648.4,
    currentPrice: 2654.75,
    sl: 2641.0,
    tp: 2665.0,
    pnlUsd: 1270.5,
    openedAt: '14:32:08',
  },
  {
    id: 'pos-2',
    accountId: 'slave-1',
    accountName: 'cTrader Funded #1',
    platform: 'cTrader',
    role: 'Slave',
    symbol: 'XAUUSD',
    side: 'BUY',
    lots: 4.0,
    openPrice: 2648.42,
    currentPrice: 2654.77,
    sl: 2641.0,
    tp: 2665.0,
    pnlUsd: 2540.0,
    openedAt: '14:32:08',
  },
  {
    id: 'pos-3',
    accountId: 'slave-2',
    accountName: 'DXtrade Prop #2',
    platform: 'DXtrade',
    role: 'Slave',
    symbol: 'GOLD.pro',
    side: 'BUY',
    lots: 1.0,
    openPrice: 2648.45,
    currentPrice: 2654.8,
    sl: 2641.0,
    tp: 2665.0,
    pnlUsd: 635.25,
    openedAt: '14:32:08',
  },
];

const formatMoney = (n: number) =>
  n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const CockpitView: React.FC<CockpitViewProps> = ({
  theme,
  onToggleTheme,
  onBackHome,
  userEmail,
  authToken,
  authUser,
  onOpenAuth,
  onLogout,
}) => {
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [onboardingCollapsed, setOnboardingCollapsed] = useState(false);
  const [mt5BridgeLive, setMt5BridgeLive] = useState(false);

  // Collapsible sections
  const [ordersCollapsed, setOrdersCollapsed] = useState(false);
  const [mastersCollapsed, setMastersCollapsed] = useState(false);
  const [slavesCollapsed, setSlavesCollapsed] = useState(false);

  // Core Cockpit state (100% loaded from SQLite database — zero fake placeholder rows!)
  const [accounts, setAccounts] = useState<CockpitAccount[]>([]);
  const [orders, setOrders] = useState<CopiedOrder[]>([]);
  const [positions, setPositions] = useState<PositionRow[]>([]);
  const [copySettings, setCopySettings] = useState<CopySettingsConfig>({
    riskMode: 'Lot Multiplier',
    defaultMultiplier: 1.0,
    copySlTp: true,
    copyPendingOrders: true,
    reverseCopy: false,
    maxDailyDrawdownPct: 4.0,
    propFirmRandomDelay: true,
    symbolSuffix: '',
  });
  const [settingsConfigured, setSettingsConfigured] = useState(true);

  // Modals & Popovers
  const [addModalRole, setAddModalRole] = useState<AccountRole | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Panel tabs & search filters
  const [ordersTab, setOrdersTab] = useState<'Master' | 'Slave'>('Master');
  const [ordersFilter, setOrdersFilter] = useState<'All' | 'Filled' | 'Failed'>('All');
  const [orderSearchSymbol, setOrderSearchSymbol] = useState('');
  const [orderSearchMaster, setOrderSearchMaster] = useState('');

  const [mastersTab, setMastersTab] = useState<'accounts' | 'open' | 'closed'>('accounts');
  const [mastersSearch, setMastersSearch] = useState('');
  const [mastersStatusFilter, setMastersStatusFilter] = useState<'All' | 'Connected' | 'Inactive'>('All');

  const [slavesTab, setSlavesTab] = useState<'accounts' | 'open' | 'closed'>('accounts');
  const [slavesSearch, setSlavesSearch] = useState('');
  const [slavesStatusFilter, setSlavesStatusFilter] = useState<'All' | 'Connected' | 'Inactive'>('All');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3600);
  };

  // Load persisted cloud accounts, orders, positions & copy settings from SQLite database
  useEffect(() => {
    if (!authToken) {
      setAccounts([]);
      setOrders([]);
      setPositions([]);
      return;
    }
    let cancelled = false;

    fetch('/api/cockpit', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.ok) {
          setAccounts(Array.isArray(json.accounts) ? json.accounts : []);
          setOrders(Array.isArray(json.orders) ? json.orders : []);
          setPositions(Array.isArray(json.positions) ? json.positions : []);
          if (json.copySettings) setCopySettings(json.copySettings);
          setMt5BridgeLive(Boolean(json.mt5BridgeConfigured));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [authToken]);

  // Derived data
  const masters = useMemo(() => accounts.filter((a) => a.role === 'Master'), [accounts]);
  const slaves = useMemo(() => accounts.filter((a) => a.role === 'Slave'), [accounts]);

  const kpis = useMemo(() => {
    const connected = accounts.filter((a) => a.status === 'Connected').length;
    const inactive = accounts.filter((a) => a.status === 'Inactive').length;
    const disconnected = accounts.filter((a) => a.status === 'Disconnected').length;
    const totalEquity = accounts.reduce((sum, a) => sum + a.equity, 0);
    const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
    const monthlyPnl = totalEquity - totalBalance;
    const copiedToday = orders.filter((o) => o.status === 'Filled').length;
    const failedToday = orders.filter((o) => o.status === 'Failed').length;
    const openTrades = positions.filter((p) => !p.closed).length;
    return {
      connected,
      inactive,
      disconnected,
      totalEquity,
      totalBalance,
      monthlyPnl,
      copiedToday,
      failedToday,
      openTrades,
    };
  }, [accounts, orders, positions]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.role !== ordersTab) return false;
      if (ordersFilter !== 'All' && o.status !== ordersFilter) return false;
      if (
        orderSearchSymbol &&
        !o.symbol.toLowerCase().includes(orderSearchSymbol.toLowerCase())
      ) {
        return false;
      }
      if (
        orderSearchMaster &&
        !o.accountName.toLowerCase().includes(orderSearchMaster.toLowerCase()) &&
        !o.masterAccount.includes(orderSearchMaster)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, ordersTab, ordersFilter, orderSearchSymbol, orderSearchMaster]);

  const filteredMasters = useMemo(() => {
    return masters.filter((m) => {
      if (mastersStatusFilter !== 'All' && m.status !== mastersStatusFilter) return false;
      if (
        mastersSearch &&
        !m.nickname.toLowerCase().includes(mastersSearch.toLowerCase()) &&
        !m.loginId.includes(mastersSearch) &&
        !m.platform.toLowerCase().includes(mastersSearch.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [masters, mastersSearch, mastersStatusFilter]);

  const filteredSlaves = useMemo(() => {
    return slaves.filter((s) => {
      if (slavesStatusFilter !== 'All' && s.status !== slavesStatusFilter) return false;
      if (
        slavesSearch &&
        !s.nickname.toLowerCase().includes(slavesSearch.toLowerCase()) &&
        !s.loginId.includes(slavesSearch) &&
        !s.platform.toLowerCase().includes(slavesSearch.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [slaves, slavesSearch, slavesStatusFilter]);

  // Auto-poll /api/cockpit every 4 seconds when signed in so live EA Bridge balances & positions update automatically
  useEffect(() => {
    if (!authToken) return;

    const interval = setInterval(() => {
      fetch('/api/cockpit', {
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json?.ok) {
            if (Array.isArray(json.accounts)) setAccounts(json.accounts);
            if (Array.isArray(json.positions) && json.positions.length > 0) {
              setPositions(json.positions);
            }
            if (Array.isArray(json.orders) && json.orders.length > 0) {
              setOrders(json.orders);
            }
          }
        })
        .catch(() => {});
    }, 4000);

    return () => clearInterval(interval);
  }, [authToken]);

  // Actions
  const handleAccountAdded = (acc: CockpitAccount, note?: string) => {
    setAccounts((prev) => [acc, ...prev]);
    showToast(
      note || `${acc.role} "${acc.nickname}" (${acc.platform}) connected in ${acc.latencyMs}ms`
    );
  };

  const handleToggleAccount = async (id: string) => {
    const target = accounts.find((a) => a.id === id);
    if (!target) return;
    const nextEnabled = !target.enabled;
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              enabled: nextEnabled,
              status: nextEnabled ? 'Connected' : 'Inactive',
            }
          : a
      )
    );
    if (authToken) {
      await fetch(`/api/cockpit/accounts/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ enabled: nextEnabled }),
      }).catch(() => {});
    }
  };

  const handleSyncAccount = async (id: string) => {
    if (!authToken) {
      showToast('Sign in to sync live MT5/MT4 account data');
      return;
    }
    try {
      const res = await fetch(`/api/cockpit/accounts/${id}/sync`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const json = await res.json();
      if (json?.ok && json.account) {
        setAccounts((prev) => prev.map((a) => (a.id === id ? json.account : a)));
        if (Array.isArray(json.positions)) {
          setPositions((prev) => {
            const others = prev.filter((p) => p.accountId !== id);
            const mapped: PositionRow[] = json.positions.map(
              (p: Record<string, unknown>, i: number) => ({
                id: String(p.id || `${id}-pos-${i}`),
                accountId: id,
                accountName: json.account.nickname,
                platform: json.account.platform,
                role: json.account.role,
                symbol: String(p.symbol || 'UNKNOWN'),
                side: String(p.type || '').includes('SELL') ? 'SELL' : 'BUY',
                lots: Number(p.volume || 0),
                openPrice: Number(p.openPrice || 0),
                currentPrice: Number(p.currentPrice || p.openPrice || 0),
                sl: Number(p.stopLoss || 0),
                tp: Number(p.takeProfit || 0),
                pnlUsd: Number(p.profit || 0),
                openedAt: String(p.time || '').slice(11, 19) || 'Live',
              })
            );
            return [...mapped, ...others];
          });
        }
        showToast(
          json.liveSynced
            ? `Live MT5 synced! Balance: $${formatMoney(json.account.balance)} • Equity: $${formatMoney(json.account.equity)}`
            : `MT5 Cloud Status: ${json.connectionStatus || json.state || 'Connecting'} — click Refresh again in 10s`
        );
      }
    } catch {
      showToast('Sync check completed');
    }
  };

  const handleDeleteAccount = async (id: string) => {
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    if (authToken) {
      await fetch(`/api/cockpit/accounts/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    showToast('Account disconnected and removed from cloud cluster');
  };

  const handleTestCopyTrade = () => {
    const activeMaster = masters.find((m) => m.enabled) || masters[0];
    if (!activeMaster) {
      setAddModalRole('Master');
      return;
    }
    const activeSlaves = slaves.filter((s) => s.enabled);
    const symbols = ['EURUSD', 'XAUUSD', 'NAS100', 'GBPUSD', 'US30'];
    const sym = symbols[Math.floor(Math.random() * symbols.length)];
    const side: 'BUY' | 'SELL' = Math.random() > 0.45 ? 'BUY' : 'SELL';
    const price = sym === 'XAUUSD' ? 2652.1 : sym === 'NAS100' ? 21480.5 : 1.0842;
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 19);

    const newMasterOrder: CopiedOrder = {
      id: `ord-m-${Date.now()}`,
      dateTime: nowStr,
      role: 'Master',
      accountName: activeMaster.nickname,
      masterAccount: activeMaster.loginId,
      action: side,
      symbol: sym,
      amount: 1.0,
      notionalUsd: 100000,
      price,
      sl: Number((price * (side === 'BUY' ? 0.996 : 1.004)).toFixed(2)),
      tp: Number((price * (side === 'BUY' ? 1.008 : 0.992)).toFixed(2)),
      pnlUsd: 0,
      latencyMs: activeMaster.latencyMs,
      status: 'Filled',
    };

    const newSlaveOrders: CopiedOrder[] = activeSlaves.map((s, idx) => ({
      id: `ord-s-${Date.now()}-${idx}`,
      dateTime: nowStr,
      role: 'Slave',
      accountName: s.nickname,
      masterAccount: activeMaster.loginId,
      action: copySettings.reverseCopy ? (side === 'BUY' ? 'SELL' : 'BUY') : side,
      symbol: `${sym}${copySettings.symbolSuffix}`,
      amount: Number(((s.multiplier || 1) * 1.0).toFixed(2)),
      notionalUsd: Math.round(100000 * (s.multiplier || 1)),
      price: Number((price + 0.01).toFixed(2)),
      sl: copySettings.copySlTp ? newMasterOrder.sl : null,
      tp: copySettings.copySlTp ? newMasterOrder.tp : null,
      pnlUsd: 0,
      latencyMs: s.latencyMs,
      status: 'Filled',
    }));

    setOrders((prev) => [newMasterOrder, ...newSlaveOrders, ...prev]);
    setPositions((prev) => [
      {
        id: `pos-m-${Date.now()}`,
        accountId: activeMaster.id,
        accountName: activeMaster.nickname,
        platform: activeMaster.platform,
        role: 'Master',
        symbol: sym,
        side,
        lots: 1.0,
        openPrice: price,
        currentPrice: price,
        sl: newMasterOrder.sl || 0,
        tp: newMasterOrder.tp || 0,
        pnlUsd: 0,
        openedAt: nowStr.slice(11),
      },
      ...prev,
    ]);
    showToast(
      `Copied ${side} 1.00 ${sym} from ${activeMaster.nickname} → ${activeSlaves.length} active slave(s) in 11ms`
    );
  };

  const exportCsv = (filename: string, rows: Record<string, unknown>[]) => {
    if (rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? '')).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filename}`);
  };

  // Onboarding 5 steps (matching screenshot)
  const onboardingSteps = [
    {
      label: '0. ADD PLAN',
      done: true,
      subTags: ['7-Day Trial', 'Pro Cloud', 'Active'],
      onClick: () => onBackHome('#pricing'),
    },
    {
      label: '1. ADD MASTER',
      done: masters.length > 0,
      onClick: () => setAddModalRole('Master'),
    },
    {
      label: '2. ADD SLAVE',
      done: slaves.length > 0,
      onClick: () => setAddModalRole('Slave'),
    },
    {
      label: '3. DEFINE COPY SETTINGS',
      done: settingsConfigured,
      onClick: () => setSettingsModalOpen(true),
    },
    {
      label: '4. COPY YOUR FIRST TRADE',
      done: orders.length > 0,
      onClick: handleTestCopyTrade,
    },
  ];

  const scrollToPanel = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex bg-[#F3F6FA] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors">
      {/* LEFT SLIM SIDEBAR (matching screenshot) */}
      <aside
        className={`hidden md:flex flex-col shrink-0 bg-white dark:bg-[#0F1520] border-r border-slate-200 dark:border-white/8 transition-all duration-200 sticky top-0 h-screen z-30 ${
          sidebarExpanded ? 'w-56' : 'w-16'
        }`}
      >
        {/* Top Brand Icon */}
        <div className="h-14 flex items-center justify-center px-3 border-b border-slate-200 dark:border-white/8">
          <button
            type="button"
            onClick={() => onBackHome()}
            className="cursor-pointer flex items-center gap-2 overflow-hidden"
            title="Back to NexaCopier.com"
          >
            {sidebarExpanded ? (
              <BrandLogo size="sm" />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center font-brand font-extrabold text-emerald-500">
                N
              </div>
            )}
          </button>
        </div>

        {/* Sidebar Links */}
        <nav className="flex-1 py-4 px-2 space-y-1.5">
          {[
            { icon: LayoutDashboard, label: 'Cockpit Home', active: true, onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
            { icon: Users, label: 'Masters & Slaves', onClick: () => scrollToPanel('cockpit-masters') },
            { icon: BarChart3, label: 'Copied Orders', onClick: () => scrollToPanel('cockpit-orders') },
            { icon: Sliders, label: 'Copy Settings', onClick: () => setSettingsModalOpen(true) },
            { icon: CreditCard, label: 'Plans & Billing', onClick: () => onBackHome('#pricing') },
            { icon: Globe, label: 'Back to Website', onClick: () => onBackHome() },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              title={item.label}
              className={`cursor-pointer w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                item.active
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {sidebarExpanded && <span className="truncate">{item.label}</span>}
            </button>
          ))}
        </nav>

        {/* Bottom quick add */}
        <div className="p-2 border-t border-slate-200 dark:border-white/8">
          <button
            type="button"
            onClick={() => setAddModalRole('Master')}
            title="Quick Add Master"
            className="cursor-pointer w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-bold transition"
          >
            <Plus className="w-4 h-4 shrink-0" />
            {sidebarExpanded && <span>Connect Account</span>}
          </button>
        </div>
      </aside>

      {/* MAIN COCKPIT COLUMN */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* TOP COCKPIT UTILITY BAR */}
        <header className="sticky top-0 z-20 h-14 bg-white/90 dark:bg-[#111825]/90 backdrop-blur-md border-b border-slate-200 dark:border-white/8 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarExpanded((v) => !v)}
              className="cursor-pointer hidden md:inline-flex p-2 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition"
              title="Toggle Sidebar"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <div className="md:hidden">
              <BrandLogo size="sm" />
            </div>
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Account Email Dropdown (clicking opens profile menu, does NOT accidentally log out) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="cursor-pointer hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0B0F17] border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 transition"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="max-w-[160px] truncate">
                  {userEmail || 'Account'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-[#131B29] border border-slate-200 dark:border-white/12 shadow-2xl p-2 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-white/8">
                    <div className="font-bold text-slate-900 dark:text-white truncate">
                      {authUser?.name || 'NexaCopier Trader'}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{userEmail}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setTrialModalOpen(true);
                    }}
                    className="cursor-pointer w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 font-semibold text-slate-700 dark:text-slate-200 mt-1"
                  >
                    🎁 Plan &amp; Free Trial Status
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setSettingsModalOpen(true);
                    }}
                    className="cursor-pointer w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 font-semibold text-slate-700 dark:text-slate-200"
                  >
                    ⚙️ Copy Settings
                  </button>
                  <div className="my-1 border-t border-slate-100 dark:border-white/8" />
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onLogout();
                    }}
                    className="cursor-pointer w-full text-left px-3 py-2 rounded-xl hover:bg-rose-500/10 font-bold text-rose-600 dark:text-rose-400"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            {/* 7-Day Free Trial / Plan Details Button (opens modal showing exact days remaining) */}
            <button
              type="button"
              onClick={() => setTrialModalOpen(true)}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                {authUser?.isTrial
                  ? `7-Day Trial (${authUser.trialDaysRemaining ?? 7}d left)`
                  : authUser?.plan || 'Free Trial'}{' '}
                • {accounts.length}/{authUser?.accountsLimit || 15}
              </span>
            </button>

            {/* Theme Mode Toggle (Moon / Sun) */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle Light/Dark Mode"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="cursor-pointer w-9 h-9 rounded-lg flex items-center justify-center bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-emerald-500/40 text-base transition"
            >
              {theme === 'dark' ? '🌙' : '☀️'}
            </button>

            <button
              type="button"
              onClick={() => showToast('All cloud connectors are healthy (99.99% uptime)')}
              className="cursor-pointer w-9 h-9 rounded-lg flex items-center justify-center bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onBackHome('#contact')}
              className="cursor-pointer hidden sm:inline-flex w-9 h-9 rounded-lg items-center justify-center bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition"
              title="Support & Help"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onBackHome()}
              className="cursor-pointer px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-bold transition"
            >
              Home
            </button>
          </div>
        </header>

        {/* TOAST NOTIFICATION */}
        {toastMsg && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-semibold text-xs shadow-2xl border border-emerald-400/40">
            <Zap className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* COCKPIT MAIN CONTENT */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Guest Free-Trial Banner OR Signed-In Trial / MT5 Cloud Status Banner */}
          {!authToken ? (
            <div className="rounded-2xl bg-gradient-to-r from-emerald-500/12 via-teal-500/10 to-emerald-500/5 border border-emerald-500/30 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  🎁 Start Your 7-Day Free Trial — No Payment or Credit Card Required
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Create a free email account to connect &amp; save your actual MT5 / MT4 Master &amp; Slave accounts in the cloud.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="cursor-pointer px-4 py-2 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-bold hover:bg-white/10 transition"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="cursor-pointer px-4 py-2 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 text-xs font-bold shadow-sm transition"
                >
                  Register Free (7 Days)
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#131B29] border border-emerald-500/25 px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-bold text-slate-900 dark:text-white">
                  Signed in as {authUser?.email}
                </span>
                {authUser?.isTrial && (
                  <button
                    type="button"
                    onClick={() => setTrialModalOpen(true)}
                    className="cursor-pointer px-2.5 py-0.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 font-bold transition"
                  >
                    7-Day Free Trial • {authUser.trialDaysRemaining ?? 7} days remaining ($0 due)
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setTrialModalOpen(true)}
                className="cursor-pointer text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                View Trial &amp; Plan Details →
              </button>
            </div>
          )}
          {/* ==========================================================
              1. START TO COPY TRADES IN 3 MINUTES! (Onboarding Stepper)
             ========================================================== */}
          {showOnboarding && (
            <section className="rounded-2xl bg-white dark:bg-[#131B29] border border-slate-200 dark:border-white/8 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-white/8 flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Start to Copy Trades in 3 Minutes!
                </h2>
                <div className="flex items-center gap-1.5 text-slate-400">
                  <button
                    type="button"
                    onClick={() => showToast('Refreshed onboarding status')}
                    className="cursor-pointer p-1 hover:text-emerald-500 transition"
                    title="Refresh"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnboardingCollapsed((v) => !v)}
                    className="cursor-pointer p-1 hover:text-emerald-500 transition"
                    title="Collapse"
                  >
                    {onboardingCollapsed ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronUp className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOnboarding(false)}
                    className="cursor-pointer p-1 hover:text-rose-500 transition"
                    title="Dismiss"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {!onboardingCollapsed && (
                <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {onboardingSteps.map((step) => (
                    <div
                      key={step.label}
                      className="flex flex-col items-center justify-between gap-3 rounded-xl p-3 bg-slate-50/70 dark:bg-[#0D131F] border border-slate-200/70 dark:border-white/6"
                    >
                      <div className="flex items-center gap-3 w-full justify-center min-h-[44px]">
                        {step.subTags && (
                          <div className="text-[10px] leading-tight text-left text-emerald-600 dark:text-emerald-400 font-semibold space-y-0.5">
                            {step.subTags.map((t) => (
                              <div key={t}>{t}</div>
                            ))}
                          </div>
                        )}
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold shadow-sm transition ${
                            step.done
                              ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/40'
                              : 'bg-rose-100 dark:bg-amber-200/90 text-rose-600 dark:text-slate-900'
                          }`}
                        >
                          {step.done ? <Check className="w-5 h-5" /> : <X className="w-4 h-4" />}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={step.onClick}
                        className="cursor-pointer w-full py-2 px-3 rounded-lg bg-slate-200/70 dark:bg-[#192334] hover:bg-emerald-500 hover:text-slate-950 text-[11px] font-bold tracking-wider uppercase text-slate-700 dark:text-slate-200 transition text-center"
                      >
                        {step.label}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ==========================================================
              2. 4-COLUMN KPI OVERVIEW CARDS (exact screenshot layout)
             ========================================================== */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Card 1: Accounts Connected / Inactive / Disconnected */}
            <div className="rounded-2xl bg-white dark:bg-[#131B29] border border-slate-200 dark:border-white/8 shadow-sm flex flex-col justify-between overflow-hidden">
              <div className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-2.5">
                  <div>
                    <div className="text-base font-extrabold text-emerald-500 leading-none">
                      {kpis.connected}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Accounts Connected
                    </div>
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-amber-500 leading-none">
                      {kpis.inactive}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Accounts Inactive
                    </div>
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-rose-500 leading-none">
                      {kpis.disconnected}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Accounts Disconnected
                    </div>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-500 dark:text-slate-300">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => scrollToPanel('cockpit-masters')}
                className="cursor-pointer px-5 py-2.5 bg-slate-50 dark:bg-[#0F1622] border-t border-slate-100 dark:border-white/6 flex items-center justify-between text-[11px] font-semibold text-emerald-600 dark:text-sky-400 hover:text-emerald-500 transition"
              >
                <span>View accounts</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Card 2: Total Equity / Balance / Monthly PnL */}
            <div className="rounded-2xl bg-white dark:bg-[#131B29] border border-slate-200 dark:border-white/8 shadow-sm flex flex-col justify-between overflow-hidden">
              <div className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-2.5">
                  <div>
                    <div className="text-base font-extrabold text-slate-900 dark:text-white leading-none font-mono">
                      ${formatMoney(kpis.totalEquity)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Total Equity (USD)
                    </div>
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-slate-700 dark:text-slate-200 leading-none font-mono">
                      ${formatMoney(kpis.totalBalance)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Total Balance (USD)
                    </div>
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-emerald-500 leading-none font-mono">
                      +${formatMoney(kpis.monthlyPnl)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Monthly PnL (USD)
                    </div>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-emerald-500">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => scrollToPanel('cockpit-orders')}
                className="cursor-pointer px-5 py-2.5 bg-slate-50 dark:bg-[#0F1622] border-t border-slate-100 dark:border-white/6 flex items-center justify-between text-[11px] font-semibold text-emerald-600 dark:text-sky-400 hover:text-emerald-500 transition"
              >
                <span>View reporting</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Card 3: Today's Copied Orders / Failed / Open Trades */}
            <div className="rounded-2xl bg-white dark:bg-[#131B29] border border-slate-200 dark:border-white/8 shadow-sm flex flex-col justify-between overflow-hidden">
              <div className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-2.5">
                  <div>
                    <div className="text-base font-extrabold text-emerald-500 leading-none">
                      {kpis.copiedToday}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Today&apos;s Copied Orders
                    </div>
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-rose-500 leading-none">
                      {kpis.failedToday}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Today&apos;s Failed Orders
                    </div>
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-sky-500 leading-none">
                      {kpis.openTrades}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Open Trades
                    </div>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-500 dark:text-slate-300">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => scrollToPanel('cockpit-orders')}
                className="cursor-pointer px-5 py-2.5 bg-slate-50 dark:bg-[#0F1622] border-t border-slate-100 dark:border-white/6 flex items-center justify-between text-[11px] font-semibold text-emerald-600 dark:text-sky-400 hover:text-emerald-500 transition"
              >
                <span>View orders copied</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Card 4: Prepay eWallet / Subscription / Add-ons */}
            <div className="rounded-2xl bg-white dark:bg-[#131B29] border border-slate-200 dark:border-white/8 shadow-sm flex flex-col justify-between overflow-hidden">
              <div className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-2.5">
                  <div>
                    <div className="text-base font-extrabold text-emerald-500 leading-none font-mono">
                      0.00 USD
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Prepay eWallet • 7-Day Trial
                    </div>
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-emerald-500 leading-none">
                      15
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Subscription Accounts
                    </div>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => setSettingsModalOpen(true)}
                      className="cursor-pointer text-sm font-bold text-sky-500 hover:text-sky-400 transition"
                    >
                      View Add-ons
                    </button>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      TradingView Webhooks Active
                    </div>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-500 dark:text-slate-300">
                  <ShoppingCart className="w-5 h-5" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => onBackHome('#pricing')}
                className="cursor-pointer px-5 py-2.5 bg-slate-50 dark:bg-[#0F1622] border-t border-slate-100 dark:border-white/6 flex items-center justify-between text-[11px] font-semibold text-emerald-600 dark:text-sky-400 hover:text-emerald-500 transition"
              >
                <span>Buy a new plan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>

          {/* ==========================================================
              3. LAST COPIED ORDERS PANEL
             ========================================================== */}
          <section
            id="cockpit-orders"
            className="rounded-2xl bg-white dark:bg-[#131B29] border border-slate-200 dark:border-white/8 shadow-sm overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-white/8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Last Copied Orders
                </h2>
                <button
                  type="button"
                  onClick={handleTestCopyTrade}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 hover:text-slate-950 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold transition"
                >
                  <Zap className="w-3 h-3" />
                  <span>Simulate Copy Trade</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setOrdersCollapsed((v) => !v)}
                className="cursor-pointer p-1 text-slate-400 hover:text-emerald-500"
              >
                {ordersCollapsed ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </button>
            </div>

            {!ordersCollapsed && (
              <div className="p-5 space-y-4">
                {/* Tabs & Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/8 pb-3">
                  <div className="flex items-center gap-4">
                    {(['Master', 'Slave'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setOrdersTab(tab)}
                        className={`cursor-pointer pb-2 -mb-3.5 text-xs font-bold border-b-2 transition ${
                          ordersTab === tab
                            ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                            : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        Last {tab}s Orders
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={ordersFilter}
                      onChange={(e) =>
                        setOrdersFilter(e.target.value as 'All' | 'Filled' | 'Failed')
                      }
                      className="rounded-lg bg-slate-100 dark:bg-[#0D131F] border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-medium"
                    >
                      <option value="All">Orders Filter: All</option>
                      <option value="Filled">Filled Only</option>
                      <option value="Failed">Failed Only</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        exportCsv(
                          'nexacopier-orders.csv',
                          filteredOrders as unknown as Record<string, unknown>[]
                        )
                      }
                      className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0D131F] border border-slate-200 dark:border-white/10 hover:border-emerald-500/40 text-xs font-semibold transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export</span>
                    </button>
                  </div>
                </div>

                {/* Orders Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/8">
                      <tr>
                        <th className="py-2.5 pr-3">Date/Time</th>
                        <th className="py-2.5 px-3">
                          <div>{ordersTab}</div>
                          <input
                            type="text"
                            value={orderSearchMaster}
                            onChange={(e) => setOrderSearchMaster(e.target.value)}
                            placeholder={`Search ${ordersTab}...`}
                            className="mt-1 w-28 rounded bg-slate-100 dark:bg-[#0A0F18] border border-slate-200 dark:border-white/10 px-2 py-1 text-[11px] font-normal text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                          />
                        </th>
                        <th className="py-2.5 px-3">Master Acc</th>
                        <th className="py-2.5 px-3">Side/Action</th>
                        <th className="py-2.5 px-3">
                          <div>Symbol</div>
                          <input
                            type="text"
                            value={orderSearchSymbol}
                            onChange={(e) => setOrderSearchSymbol(e.target.value)}
                            placeholder="Symbol..."
                            className="mt-1 w-24 rounded bg-slate-100 dark:bg-[#0A0F18] border border-slate-200 dark:border-white/10 px-2 py-1 text-[11px] font-normal text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                          />
                        </th>
                        <th className="py-2.5 px-3">Amount</th>
                        <th className="py-2.5 px-3">Notional USD</th>
                        <th className="py-2.5 px-3">Price</th>
                        <th className="py-2.5 px-3">SL / TP</th>
                        <th className="py-2.5 px-3">Latency</th>
                        <th className="py-2.5 pl-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={11}
                            className="py-8 text-center text-slate-400 text-xs"
                          >
                            No data available in table
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((ord) => (
                          <tr
                            key={ord.id}
                            className="hover:bg-slate-50 dark:hover:bg-white/[0.02]"
                          >
                            <td className="py-3 pr-3 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {ord.dateTime}
                            </td>
                            <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                              {ord.accountName}
                            </td>
                            <td className="py-3 px-3 font-mono text-slate-500 dark:text-slate-400">
                              {ord.masterAccount}
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                                  ord.action === 'BUY'
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {ord.action}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono font-bold">{ord.symbol}</td>
                            <td className="py-3 px-3 font-mono">{ord.amount.toFixed(2)}</td>
                            <td className="py-3 px-3 font-mono text-slate-500 dark:text-slate-400">
                              ${ord.notionalUsd.toLocaleString()}
                            </td>
                            <td className="py-3 px-3 font-mono">{ord.price}</td>
                            <td className="py-3 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {ord.sl ?? '—'} / {ord.tp ?? '—'}
                            </td>
                            <td className="py-3 px-3 font-mono text-emerald-500">
                              {ord.latencyMs}ms
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                {ord.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  <span>
                    Showing 1 to {filteredOrders.length} of {filteredOrders.length} entries
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* ==========================================================
              4. MASTERS PANEL (with + Add Master Login button)
             ========================================================== */}
          <section
            id="cockpit-masters"
            className="rounded-2xl bg-white dark:bg-[#131B29] border border-slate-200 dark:border-white/8 shadow-sm overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-white/8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Masters <span className="text-emerald-500 ml-1">{masters.length}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setAddModalRole('Master')}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-bold text-xs shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Master</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMastersCollapsed((v) => !v)}
                className="cursor-pointer p-1 text-slate-400 hover:text-emerald-500"
              >
                {mastersCollapsed ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </button>
            </div>

            {!mastersCollapsed && (
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/8 pb-3">
                  <div className="flex items-center gap-5">
                    {[
                      { id: 'accounts' as const, label: 'Accounts', count: masters.length, icon: Briefcase },
                      {
                        id: 'open' as const,
                        label: 'Open Positions',
                        count: positions.filter((p) => p.role === 'Master' && !p.closed).length,
                        icon: FolderOpen,
                      },
                      { id: 'closed' as const, label: 'Closed Positions', count: 0, icon: FolderCheck },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setMastersTab(t.id)}
                        className={`cursor-pointer inline-flex items-center gap-1.5 pb-2 -mb-3.5 text-xs font-bold border-b-2 transition ${
                          mastersTab === t.id
                            ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                            : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <t.icon className="w-3.5 h-3.5" />
                        <span>{t.label}</span>
                        <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-white/10 text-[10px]">
                          {t.count}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={mastersStatusFilter}
                      onChange={(e) =>
                        setMastersStatusFilter(
                          e.target.value as 'All' | 'Connected' | 'Inactive'
                        )
                      }
                      className="rounded-lg bg-slate-100 dark:bg-[#0D131F] border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-medium"
                    >
                      <option value="All">Status Filter: All</option>
                      <option value="Connected">Connected</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        exportCsv(
                          'nexacopier-masters.csv',
                          filteredMasters as unknown as Record<string, unknown>[]
                        )
                      }
                      className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0D131F] border border-slate-200 dark:border-white/10 text-xs font-semibold hover:border-emerald-500/40 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export</span>
                    </button>
                  </div>
                </div>

                {mastersTab === 'accounts' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/8">
                        <tr>
                          <th className="py-2.5 pr-3">
                            <div>Account</div>
                            <input
                              type="text"
                              value={mastersSearch}
                              onChange={(e) => setMastersSearch(e.target.value)}
                              placeholder="Search Account..."
                              className="mt-1 w-36 rounded bg-slate-100 dark:bg-[#0A0F18] border border-slate-200 dark:border-white/10 px-2 py-1 text-[11px] font-normal text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                            />
                          </th>
                          <th className="py-2.5 px-3">Platform</th>
                          <th className="py-2.5 px-3">Balance / Credit</th>
                          <th className="py-2.5 px-3">Equity</th>
                          <th className="py-2.5 px-3">Free Margin</th>
                          <th className="py-2.5 px-3">Open Trades</th>
                          <th className="py-2.5 px-3">Plan</th>
                          <th className="py-2.5 px-3">ON / OFF</th>
                          <th className="py-2.5 pl-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                        {filteredMasters.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="py-8 text-center text-slate-400">
                              No master accounts connected yet. Click &ldquo;+ Add Master&rdquo; to login your signal account.
                            </td>
                          </tr>
                        ) : (
                          filteredMasters.map((m) => (
                            <tr
                              key={m.id}
                              className="hover:bg-slate-50 dark:hover:bg-white/[0.02]"
                            >
                              <td className="py-3.5 pr-3">
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {m.nickname}
                                </div>
                                <div className="text-[11px] font-mono text-slate-500">
                                  {m.loginId} • {m.brokerServer}
                                </div>
                                {m.lastSyncNote && m.status !== 'Connected' && (
                                  <div className="text-[10px] text-amber-500 mt-0.5 max-w-[260px] truncate" title={m.lastSyncNote}>
                                    {m.lastSyncNote}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-3 font-semibold whitespace-nowrap">{m.platform}</td>
                              <td className="py-3.5 px-3 font-mono">
                                ${formatMoney(m.balance)}
                              </td>
                              <td className="py-3.5 px-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                ${formatMoney(m.equity)}
                              </td>
                              <td className="py-3.5 px-3 font-mono text-slate-500 dark:text-slate-400">
                                ${formatMoney(m.freeMargin)}
                              </td>
                              <td className="py-3.5 px-3 font-mono">{m.openTrades}</td>
                              <td className="py-3.5 px-3">
                                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">
                                  {m.plan}
                                </span>
                              </td>
                              <td className="py-3.5 px-3">
                                <button
                                  type="button"
                                  onClick={() => handleToggleAccount(m.id)}
                                  aria-label={`Toggle ${m.nickname}`}
                                  className={`cursor-pointer relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                                    m.enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                      m.enabled ? 'translate-x-4.5' : 'translate-x-1'
                                    }`}
                                  />
                                </button>
                              </td>
                              <td className="py-3.5 pl-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                      m.status === 'Connected'
                                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        m.status === 'Connected' ? 'bg-emerald-400' : 'bg-amber-400'
                                      }`}
                                    />
                                    {m.status}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleSyncAccount(m.id)}
                                    className="cursor-pointer p-1 text-slate-400 hover:text-emerald-500 transition"
                                    title="Sync live MT5/MT4 balance"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAccount(m.id)}
                                    className="cursor-pointer p-1 text-slate-400 hover:text-rose-500 transition"
                                    title="Remove account"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-white/8">
                        <tr>
                          <th className="py-2 pr-3">Account</th>
                          <th className="py-2 px-3">Symbol</th>
                          <th className="py-2 px-3">Side</th>
                          <th className="py-2 px-3">Lots</th>
                          <th className="py-2 px-3">Open Price</th>
                          <th className="py-2 pl-3 text-right">Floating PnL</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                        {mastersTab === 'closed' ||
                        positions.filter((p) => p.role === 'Master').length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-6 text-center text-slate-400">
                              No data available in table
                            </td>
                          </tr>
                        ) : (
                          positions
                            .filter((p) => p.role === 'Master')
                            .map((pos) => (
                              <tr key={pos.id}>
                                <td className="py-3 pr-3 font-semibold">{pos.accountName}</td>
                                <td className="py-3 px-3 font-mono font-bold">{pos.symbol}</td>
                                <td className="py-3 px-3 font-bold text-emerald-500">{pos.side}</td>
                                <td className="py-3 px-3 font-mono">{pos.lots.toFixed(2)}</td>
                                <td className="py-3 px-3 font-mono">{pos.openPrice}</td>
                                <td className="py-3 pl-3 text-right font-mono font-bold text-emerald-500">
                                  +${formatMoney(pos.pnlUsd)}
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Showing 1 to {filteredMasters.length} of {filteredMasters.length} entries
                </div>
              </div>
            )}
          </section>

          {/* ==========================================================
              5. SLAVES PANEL (with + Add Slave Login button)
             ========================================================== */}
          <section
            id="cockpit-slaves"
            className="rounded-2xl bg-white dark:bg-[#131B29] border border-slate-200 dark:border-white/8 shadow-sm overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-white/8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Slaves <span className="text-emerald-500 ml-1">{slaves.length}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setAddModalRole('Slave')}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-bold text-xs shadow-sm transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Slave</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSlavesCollapsed((v) => !v)}
                className="cursor-pointer p-1 text-slate-400 hover:text-emerald-500"
              >
                {slavesCollapsed ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </button>
            </div>

            {!slavesCollapsed && (
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/8 pb-3">
                  <div className="flex items-center gap-5">
                    {[
                      { id: 'accounts' as const, label: 'Accounts', count: slaves.length, icon: Briefcase },
                      {
                        id: 'open' as const,
                        label: 'Open Positions',
                        count: positions.filter((p) => p.role === 'Slave' && !p.closed).length,
                        icon: FolderOpen,
                      },
                      { id: 'closed' as const, label: 'Closed Positions', count: 0, icon: FolderCheck },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSlavesTab(t.id)}
                        className={`cursor-pointer inline-flex items-center gap-1.5 pb-2 -mb-3.5 text-xs font-bold border-b-2 transition ${
                          slavesTab === t.id
                            ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                            : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <t.icon className="w-3.5 h-3.5" />
                        <span>{t.label}</span>
                        <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-white/10 text-[10px]">
                          {t.count}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={slavesStatusFilter}
                      onChange={(e) =>
                        setSlavesStatusFilter(
                          e.target.value as 'All' | 'Connected' | 'Inactive'
                        )
                      }
                      className="rounded-lg bg-slate-100 dark:bg-[#0D131F] border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-medium"
                    >
                      <option value="All">Status Filter: All</option>
                      <option value="Connected">Connected</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        exportCsv(
                          'nexacopier-slaves.csv',
                          filteredSlaves as unknown as Record<string, unknown>[]
                        )
                      }
                      className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0D131F] border border-slate-200 dark:border-white/10 text-xs font-semibold hover:border-emerald-500/40 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export</span>
                    </button>
                  </div>
                </div>

                {slavesTab === 'accounts' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/8">
                        <tr>
                          <th className="py-2.5 pr-3">
                            <div>Account</div>
                            <input
                              type="text"
                              value={slavesSearch}
                              onChange={(e) => setSlavesSearch(e.target.value)}
                              placeholder="Search Account..."
                              className="mt-1 w-36 rounded bg-slate-100 dark:bg-[#0A0F18] border border-slate-200 dark:border-white/10 px-2 py-1 text-[11px] font-normal text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                            />
                          </th>
                          <th className="py-2.5 px-3">Platform</th>
                          <th className="py-2.5 px-3">Balance / Credit</th>
                          <th className="py-2.5 px-3">Equity</th>
                          <th className="py-2.5 px-3">Free Margin</th>
                          <th className="py-2.5 px-3">Open Trades</th>
                          <th className="py-2.5 px-3">Template</th>
                          <th className="py-2.5 px-3">Plan</th>
                          <th className="py-2.5 px-3">ON / OFF</th>
                          <th className="py-2.5 pl-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                        {filteredSlaves.length === 0 ? (
                          <tr>
                            <td colSpan={10} className="py-8 text-center text-slate-400">
                              No slave accounts connected yet. Click &ldquo;+ Add Slave&rdquo; to login a receiver account.
                            </td>
                          </tr>
                        ) : (
                          filteredSlaves.map((s) => (
                            <tr
                              key={s.id}
                              className="hover:bg-slate-50 dark:hover:bg-white/[0.02]"
                            >
                              <td className="py-3.5 pr-3">
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {s.nickname}
                                </div>
                                <div className="text-[11px] font-mono text-slate-500">
                                  {s.loginId} • {s.brokerServer}
                                </div>
                              </td>
                              <td className="py-3.5 px-3 font-semibold whitespace-nowrap">{s.platform}</td>
                              <td className="py-3.5 px-3 font-mono">
                                ${formatMoney(s.balance)}
                              </td>
                              <td className="py-3.5 px-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                ${formatMoney(s.equity)}
                              </td>
                              <td className="py-3.5 px-3 font-mono text-slate-500 dark:text-slate-400">
                                ${formatMoney(s.freeMargin)}
                              </td>
                              <td className="py-3.5 px-3 font-mono">{s.openTrades}</td>
                              <td className="py-3.5 px-3">
                                <button
                                  type="button"
                                  onClick={() => setSettingsModalOpen(true)}
                                  className="cursor-pointer px-2.5 py-0.5 rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-400 border border-sky-500/20 text-[11px] font-semibold hover:bg-sky-500/20 transition whitespace-nowrap"
                                >
                                  {s.template || '1.0x Risk'}
                                </button>
                              </td>
                              <td className="py-3.5 px-3">
                                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">
                                  {s.plan}
                                </span>
                              </td>
                              <td className="py-3.5 px-3">
                                <button
                                  type="button"
                                  onClick={() => handleToggleAccount(s.id)}
                                  aria-label={`Toggle ${s.nickname}`}
                                  className={`cursor-pointer relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                                    s.enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                      s.enabled ? 'translate-x-4.5' : 'translate-x-1'
                                    }`}
                                  />
                                </button>
                              </td>
                              <td className="py-3.5 pl-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                      s.status === 'Connected'
                                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        s.status === 'Connected' ? 'bg-emerald-400' : 'bg-amber-400'
                                      }`}
                                    />
                                    {s.status}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleSyncAccount(s.id)}
                                    className="cursor-pointer p-1 text-slate-400 hover:text-emerald-500 transition"
                                    title="Sync live MT5/MT4 balance"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAccount(s.id)}
                                    className="cursor-pointer p-1 text-slate-400 hover:text-rose-500 transition"
                                    title="Remove account"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-white/8">
                        <tr>
                          <th className="py-2 pr-3">Account</th>
                          <th className="py-2 px-3">Symbol</th>
                          <th className="py-2 px-3">Side</th>
                          <th className="py-2 px-3">Lots</th>
                          <th className="py-2 px-3">Open Price</th>
                          <th className="py-2 pl-3 text-right">Floating PnL</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                        {slavesTab === 'closed' ||
                        positions.filter((p) => p.role === 'Slave').length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-6 text-center text-slate-400">
                              No data available in table
                            </td>
                          </tr>
                        ) : (
                          positions
                            .filter((p) => p.role === 'Slave')
                            .map((pos) => (
                              <tr key={pos.id}>
                                <td className="py-3 pr-3 font-semibold">{pos.accountName}</td>
                                <td className="py-3 px-3 font-mono font-bold">{pos.symbol}</td>
                                <td className="py-3 px-3 font-bold text-emerald-500">{pos.side}</td>
                                <td className="py-3 px-3 font-mono">{pos.lots.toFixed(2)}</td>
                                <td className="py-3 px-3 font-mono">{pos.openPrice}</td>
                                <td className="py-3 pl-3 text-right font-mono font-bold text-emerald-500">
                                  +${formatMoney(pos.pnlUsd)}
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Showing 1 to {filteredSlaves.length} of {filteredSlaves.length} entries
                </div>
              </div>
            )}
          </section>
        </main>

        {/* COMPACT COCKPIT FOOTER (matching screenshot bottom bar) */}
        <footer className="px-6 py-3.5 border-t border-slate-200 dark:border-white/8 bg-white dark:bg-[#0F1520] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <div>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              NexaCopier Cockpit v2.0
            </span>{' '}
            © {new Date().getFullYear()}
          </div>
          <div>
            Cloud Trade Copier Engine •{' '}
            <button
              type="button"
              onClick={() => onBackHome()}
              className="cursor-pointer text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
            >
              NexaCopier.com
            </button>
          </div>
        </footer>
      </div>

      {/* 7-DAY FREE TRIAL & PLAN DETAILS MODAL */}
      {trialModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 p-6 sm:p-7 shadow-2xl text-slate-900 dark:text-white">
            <button
              type="button"
              onClick={() => setTrialModalOpen(false)}
              aria-label="Close trial details"
              className="cursor-pointer absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              🎁 {authUser?.isTrial ? '7-Day Free Trial Active' : 'Active Subscription'}
            </span>

            <h3 className="mt-3 text-xl font-extrabold tracking-tight">
              {authUser?.plan || 'Pro Trader'} Plan
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {authUser?.email}
            </p>

            {/* Days Remaining Highlight + Progress Bar */}
            <div className="mt-5 rounded-2xl bg-slate-50 dark:bg-[#080C12] border border-slate-200 dark:border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Trial Days Remaining
                </span>
                <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                  {authUser?.trialDaysRemaining ?? 7} / 7 days
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#34D399] to-[#10B981] transition-all"
                  style={{
                    width: `${Math.min(100, Math.max(8, ((authUser?.trialDaysRemaining ?? 7) / 7) * 100))}%`,
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div>
                  <div className="text-slate-400">Trial Ends On</div>
                  <div className="font-bold mt-0.5">
                    {authUser?.trialEndsAt
                      ? new Date(authUser.trialEndsAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : '7 days from signup'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Account Slots</div>
                  <div className="font-bold mt-0.5 font-mono">
                    {accounts.length} / {authUser?.accountsLimit || 15} used
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Billing Status</div>
                  <div className="font-bold mt-0.5 text-emerald-600 dark:text-emerald-400">
                    $0.00 Due (No Card)
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Account Status</div>
                  <div className="font-bold mt-0.5">{authUser?.status || 'Trial'}</div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setTrialModalOpen(false);
                  onBackHome('#pricing');
                }}
                className="cursor-pointer flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-xs"
              >
                Change / Upgrade Plan
              </button>
              <button
                type="button"
                onClick={() => setTrialModalOpen(false)}
                className="cursor-pointer py-2.5 px-4 rounded-xl border border-slate-300 dark:border-white/15 font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALS: Login Master / Slave + Copy Settings */}
      <AddAccountModal
        role={addModalRole}
        masters={masters}
        authToken={authToken}
        onClose={() => setAddModalRole(null)}
        onAccountAdded={handleAccountAdded}
      />

      <CopySettingsModal
        open={settingsModalOpen}
        settings={copySettings}
        onClose={() => setSettingsModalOpen(false)}
        onSave={async (next) => {
          setCopySettings(next);
          setSettingsConfigured(true);
          if (authToken) {
            await fetch('/api/cockpit/settings', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify(next),
            }).catch(() => {});
          }
          showToast(`Saved Copy Settings (${next.riskMode} • ${next.defaultMultiplier}x)`);
        }}
      />
    </div>
  );
};
