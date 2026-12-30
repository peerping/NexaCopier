import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Sliders,
  BarChart3,
  CreditCard,
  Globe,
  PanelLeft,
  Menu,
  HelpCircle,
  RefreshCw,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  Plus,
  Download,
  Zap,
  Trash2,
  TrendingUp,
  Clock,
  Calendar,
  Sparkles,
  Search,
  ShieldCheck,
  Pencil,
  Webhook,
  Terminal,
  Layers,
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
import { EditSlaveModal } from './cockpit/EditSlaveModal';
import { BridgeSetupModal } from './cockpit/BridgeSetupModal';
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
  onOpenUpgrade?: (planName?: string) => void;
  onLogout: () => void;
}

const formatMoney = (n: number) =>
  n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const CockpitView: React.FC<CockpitViewProps> = ({
  theme,
  onToggleTheme,
  onBackHome,
  userEmail,
  authToken,
  authUser,
  onOpenUpgrade,
  onLogout,
}) => {
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<'dashboard' | 'masters' | 'slaves' | 'orders'>('dashboard');
  const [showOnboarding, setShowOnboarding] = useState(true);

  // Core Cockpit state (100% live from SQLite database)
  const [accounts, setAccounts] = useState<CockpitAccount[]>([]);
  const [orders, setOrders] = useState<CopiedOrder[]>([]);
  const [positions, setPositions] = useState<PositionRow[]>([]);
  const [copySettings, setCopySettings] = useState<CopySettingsConfig>({
    riskMode: 'Lot Multiplier',
    defaultMultiplier: 1.0,
    copySlTp: true,
    copyPendingOrders: true,
    reverseCopy: false,
    enableDailyDrawdownLimit: false,
    maxDailyDrawdownPct: 0,
    propFirmRandomDelay: true,
    symbolSuffix: '',
  });

  // Modals & Popovers
  const [addModalRole, setAddModalRole] = useState<AccountRole | null>(null);
  const [editingSlave, setEditingSlave] = useState<CockpitAccount | null>(null);
  const [bridgeSetupAccount, setBridgeSetupAccount] = useState<CockpitAccount | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [upgradePromptMsg, setUpgradePromptMsg] = useState<string | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Tabs, Search, Date Filter & Pagination (1,000 Order History)
  const [ordersTab, setOrdersTab] = useState<'Master' | 'Slave'>('Master');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderDatePreset, setOrderDatePreset] = useState<'all' | 'today' | 'yesterday' | '7d' | '30d' | 'custom'>('all');
  const [orderDateFrom, setOrderDateFrom] = useState('');
  const [orderDateTo, setOrderDateTo] = useState('');
  const [ordersPageSize, setOrdersPageSize] = useState<number>(10);
  const [ordersPage, setOrdersPage] = useState<number>(1);
  const [mastersTab, setMastersTab] = useState<'accounts' | 'open'>('accounts');
  const [mastersSearch, setMastersSearch] = useState('');
  const [slavesTab, setSlavesTab] = useState<'accounts' | 'open'>('accounts');
  const [slavesSearch, setSlavesSearch] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Load persisted accounts, orders, positions & copy settings from SQLite
  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;

    const loadCockpit = () => {
      fetch('/api/cockpit', {
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (!cancelled && json?.ok) {
            if (Array.isArray(json.accounts)) setAccounts(json.accounts);
            if (Array.isArray(json.orders)) setOrders(json.orders);
            if (Array.isArray(json.positions)) setPositions(json.positions);
            if (json.copySettings) setCopySettings(json.copySettings);
          }
        })
        .catch(() => {});
    };

    loadCockpit();
    const interval = setInterval(loadCockpit, 4000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [authToken]);

  const masters = useMemo(() => accounts.filter((a) => a.role === 'Master'), [accounts]);
  const slaves = useMemo(() => accounts.filter((a) => a.role === 'Slave'), [accounts]);

  const isAccountConnected = (status?: string) =>
    !!status &&
    status.toLowerCase().includes('connected') &&
    !status.toLowerCase().includes('disconnected');

  const kpis = useMemo(() => {
    const connected = accounts.filter((a) => isAccountConnected(a.status)).length;
    const connecting = accounts.filter((a) => a.status === 'Connecting').length;
    const totalEquity = accounts.reduce((sum, a) => sum + (Number(a.equity) || 0), 0);
    const totalBalance = accounts.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
    const floatingPnl = totalEquity - totalBalance;
    const copiedToday = orders.filter((o) => o.status === 'Filled' || o.status === 'Closed').length;
    const openTrades = accounts.reduce((sum, a) => sum + (Number(a.openTrades) || 0), 0);
    return {
      connected,
      connecting,
      totalEquity,
      totalBalance,
      floatingPnl,
      copiedToday,
      openTrades,
    };
  }, [accounts, orders]);

  const applyOrderDatePreset = (preset: 'all' | 'today' | 'yesterday' | '7d' | '30d') => {
    setOrderDatePreset(preset);
    const now = new Date();
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    if (preset === 'all') {
      setOrderDateFrom('');
      setOrderDateTo('');
    } else if (preset === 'today') {
      const t = fmt(now);
      setOrderDateFrom(t);
      setOrderDateTo(t);
    } else if (preset === 'yesterday') {
      const y = new Date(now.getTime() - 86400000);
      const ys = fmt(y);
      setOrderDateFrom(ys);
      setOrderDateTo(ys);
    } else if (preset === '7d') {
      setOrderDateFrom(fmt(new Date(now.getTime() - 6 * 86400000)));
      setOrderDateTo(fmt(now));
    } else if (preset === '30d') {
      setOrderDateFrom(fmt(new Date(now.getTime() - 29 * 86400000)));
      setOrderDateTo(fmt(now));
    }
  };

  // Newest event first (recently closed or opened orders always appear at Row #1), up to 1,000 history items
  const filteredOrders = useMemo(() => {
    return orders
      .filter((o) => {
        if (o.role !== ordersTab) return false;
        if (
          orderSearch &&
          !o.symbol.toLowerCase().includes(orderSearch.toLowerCase()) &&
          !o.accountName.toLowerCase().includes(orderSearch.toLowerCase()) &&
          !o.action.toLowerCase().includes(orderSearch.toLowerCase())
        ) {
          return false;
        }
        const dayStr = String(o.dateTime || '').slice(0, 10);
        if (orderDateFrom && dayStr && dayStr < orderDateFrom) return false;
        if (orderDateTo && dayStr && dayStr > orderDateTo) return false;
        return true;
      })
      .sort((a, b) => String(b.dateTime || '').localeCompare(String(a.dateTime || '')))
      .slice(0, 1000);
  }, [orders, ordersTab, orderSearch, orderDateFrom, orderDateTo]);

  const masterOrdersCount = useMemo(
    () => orders.filter((o) => o.role === 'Master').length,
    [orders]
  );
  const slaveOrdersCount = useMemo(
    () => orders.filter((o) => o.role === 'Slave').length,
    [orders]
  );

  useEffect(() => {
    setOrdersPage(1);
  }, [ordersTab, orderSearch, ordersPageSize, orderDateFrom, orderDateTo]);

  const totalOrderPages = Math.max(1, Math.ceil(filteredOrders.length / ordersPageSize));
  const safeOrdersPage = Math.min(ordersPage, totalOrderPages);

  const paginatedOrders = useMemo(() => {
    const startIdx = (safeOrdersPage - 1) * ordersPageSize;
    return filteredOrders.slice(startIdx, startIdx + ordersPageSize);
  }, [filteredOrders, safeOrdersPage, ordersPageSize]);

  const visiblePageNumbers = useMemo(() => {
    if (totalOrderPages <= 7) {
      return Array.from({ length: totalOrderPages }, (_, i) => i + 1);
    }
    const pages: (number | 'ellipsis-left' | 'ellipsis-right')[] = [1];
    const start = Math.max(2, safeOrdersPage - 1);
    const end = Math.min(totalOrderPages - 1, safeOrdersPage + 1);
    if (start > 2) pages.push('ellipsis-left');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < totalOrderPages - 1) pages.push('ellipsis-right');
    pages.push(totalOrderPages);
    return pages;
  }, [totalOrderPages, safeOrdersPage]);

  const filteredMasters = useMemo(() => {
    return masters.filter(
      (m) =>
        !mastersSearch ||
        m.nickname.toLowerCase().includes(mastersSearch.toLowerCase()) ||
        m.loginId.includes(mastersSearch) ||
        m.brokerServer.toLowerCase().includes(mastersSearch.toLowerCase())
    );
  }, [masters, mastersSearch]);

  const filteredSlaves = useMemo(() => {
    return slaves.filter(
      (s) =>
        !slavesSearch ||
        s.nickname.toLowerCase().includes(slavesSearch.toLowerCase()) ||
        s.loginId.includes(slavesSearch) ||
        s.brokerServer.toLowerCase().includes(slavesSearch.toLowerCase())
    );
  }, [slaves, slavesSearch]);

  // Actions
  const handleAccountAdded = (acc: CockpitAccount, note?: string) => {
    setAccounts((prev) => [acc, ...prev]);
    showToast(note || `${acc.role} "${acc.nickname}" added and connecting...`);
    if (acc.connectionMode === 'tradingview-webhook' || acc.connectionMode === 'ea-bridge') {
      setBridgeSetupAccount(acc);
    }
  };

  const handleSlaveEdited = (updated: CockpitAccount) => {
    setAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    showToast(`Updated Slave "${updated.nickname}" (${updated.multiplier ?? 1}x)`);
  };

  const describeSlaveLinkedMasters = (s: CockpitAccount): { label: string; title: string; warning?: boolean } => {
    if (
      s.masterId === 'ALL' ||
      (!s.masterId && (!Array.isArray(s.masterIds) || s.masterIds.length === 0))
    ) {
      return {
        label: masters.length > 0 ? `All Masters (${masters.length})` : 'All Masters',
        title: 'Mirrors trades from every active Master account',
      };
    }
    const ids =
      Array.isArray(s.masterIds) && s.masterIds.length > 0
        ? s.masterIds
        : s.masterId
        ? [s.masterId]
        : [];
    const matched = masters.filter((m) => ids.includes(m.id));
    if (matched.length === 0) {
      return {
        label: 'Select Master',
        title: 'Previously linked Master was removed — click to assign a Master',
        warning: true,
      };
    }
    if (matched.length === 1) {
      return {
        label: matched[0].nickname,
        title: `${matched[0].nickname} (${matched[0].platform} • ${matched[0].loginId})`,
      };
    }
    const names = matched.map((m) => m.nickname).join(', ');
    return {
      label: `${matched.length} Masters`,
      title: `Copying from: ${names}`,
    };
  };

  const handleToggleAccount = async (id: string) => {
    const target = accounts.find((a) => a.id === id);
    if (!target) return;
    const nextEnabled = !target.enabled;
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, enabled: nextEnabled, status: nextEnabled ? 'Connected' : 'Inactive' }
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
    if (!authToken) return;
    try {
      const res = await fetch(`/api/cockpit/accounts/${id}/sync`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const json = await res.json();
      if (json?.ok && json.account) {
        setAccounts((prev) => prev.map((a) => (a.id === id ? json.account : a)));
        showToast(
          json.liveSynced
            ? `Synced! Balance: $${formatMoney(json.account.balance)} • Equity: $${formatMoney(json.account.equity)}`
            : `Account status: ${json.account.status}`
        );
      }
    } catch {
      showToast('Refresh requested');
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
    showToast('Account disconnected and removed');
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

  const isTrialAccount = Boolean(authUser?.isTrial);
  const maxAllowedSlots = isTrialAccount ? 2 : authUser?.accountsLimit || 15;

  const requestAddAccount = (role: AccountRole) => {
    if (isTrialAccount) {
      if (role === 'Master' && masters.length >= 1) {
        setUpgradePromptMsg(
          'Your 7-Day Free Trial includes 1 Master + 1 Slave account (2 total). Upgrade your plan to connect more Master accounts.'
        );
        setTrialModalOpen(true);
        return;
      }
      if (role === 'Slave' && slaves.length >= 1) {
        setUpgradePromptMsg(
          'Your 7-Day Free Trial includes 1 Master + 1 Slave account (2 total). Upgrade your plan to connect more Slave accounts.'
        );
        setTrialModalOpen(true);
        return;
      }
    }
    if (accounts.length >= maxAllowedSlots) {
      setUpgradePromptMsg(
        `You have reached your ${maxAllowedSlots}-account limit. Upgrade your plan to connect more accounts.`
      );
      setTrialModalOpen(true);
      return;
    }
    setUpgradePromptMsg(null);
    setAddModalRole(role);
  };

  const selectNav = (nav: 'dashboard' | 'masters' | 'slaves' | 'orders') => {
    setActiveNav(nav);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const masterPositions = positions.filter((p) => p.role === 'Master');
  const slavePositions = positions.filter((p) => p.role === 'Slave');

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex bg-[#F8FAFC] dark:bg-[#080D0F] text-slate-900 dark:text-slate-100 transition-colors">
      {/* =================================================================
          MOBILE / TABLET SLIDE-OVER NAVIGATION DRAWER (< lg)
         ================================================================= */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[84vw] bg-white dark:bg-[#0C1116] border-r border-slate-200 dark:border-white/10 h-full flex flex-col shadow-2xl">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200/80 dark:border-white/8">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onBackHome();
                }}
                className="cursor-pointer focus:outline-none"
              >
                <BrandLogo size="sm" />
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="cursor-pointer p-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {[
                {
                  icon: LayoutDashboard,
                  label: 'Dashboard',
                  active: activeNav === 'dashboard',
                  onClick: () => selectNav('dashboard'),
                },
                {
                  icon: Users,
                  label: 'Masters',
                  active: activeNav === 'masters',
                  onClick: () => selectNav('masters'),
                },
                {
                  icon: ShieldCheck,
                  label: 'Slaves',
                  active: activeNav === 'slaves',
                  onClick: () => selectNav('slaves'),
                },
                {
                  icon: BarChart3,
                  label: 'Copied Orders',
                  active: activeNav === 'orders',
                  onClick: () => selectNav('orders'),
                },
                {
                  icon: Sliders,
                  label: 'Copy Settings',
                  onClick: () => {
                    setMobileMenuOpen(false);
                    setSettingsModalOpen(true);
                  },
                },
                {
                  icon: CreditCard,
                  label: 'Plan & Trial',
                  onClick: () => {
                    setMobileMenuOpen(false);
                    setTrialModalOpen(true);
                  },
                },
                {
                  icon: HelpCircle,
                  label: 'Support',
                  onClick: () => {
                    setMobileMenuOpen(false);
                    onBackHome('#contact');
                  },
                },
                {
                  icon: Globe,
                  label: 'Main Website',
                  onClick: () => {
                    setMobileMenuOpen(false);
                    onBackHome();
                  },
                },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className={`cursor-pointer w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    item.active
                      ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <item.icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </nav>

            <div className="p-3 border-t border-slate-200/80 dark:border-white/8 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  requestAddAccount(masters.length === 0 ? 'Master' : 'Slave');
                }}
                className="cursor-pointer w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-sm shadow-sm"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Connect Account</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="cursor-pointer w-full py-2.5 px-3 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 font-bold text-sm hover:bg-rose-500/10 transition"
              >
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* =================================================================
          LUXURY LEFT SIDEBAR (Desktop lg+)
         ================================================================= */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white dark:bg-[#0C1116] border-r border-slate-200/80 dark:border-white/8 transition-all duration-200 sticky top-0 h-screen z-30 ${
          sidebarExpanded ? 'w-60' : 'w-[72px]'
        }`}
      >
        <div className="h-16 flex items-center justify-center px-4 border-b border-slate-200/80 dark:border-white/8">
          <button
            type="button"
            onClick={() => onBackHome()}
            className="cursor-pointer focus:outline-none"
          >
            {sidebarExpanded ? (
              <BrandLogo size="sm" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center font-brand font-extrabold text-emerald-500 text-lg">
                N
              </div>
            )}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1.5">
          {[
            {
              icon: LayoutDashboard,
              label: 'Dashboard',
              active: activeNav === 'dashboard',
              onClick: () => selectNav('dashboard'),
            },
            {
              icon: Users,
              label: 'Masters',
              active: activeNav === 'masters',
              onClick: () => selectNav('masters'),
            },
            {
              icon: ShieldCheck,
              label: 'Slaves',
              active: activeNav === 'slaves',
              onClick: () => selectNav('slaves'),
            },
            {
              icon: BarChart3,
              label: 'Copied Orders',
              active: activeNav === 'orders',
              onClick: () => selectNav('orders'),
            },
            {
              icon: Sliders,
              label: 'Copy Settings',
              onClick: () => setSettingsModalOpen(true),
            },
            {
              icon: CreditCard,
              label: 'Plan & Trial',
              onClick: () => setTrialModalOpen(true),
            },
            {
              icon: Globe,
              label: 'Main Website',
              onClick: () => onBackHome(),
            },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              title={item.label}
              className={`cursor-pointer w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                item.active
                  ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <item.icon className="w-[18px] h-[18px] shrink-0" />
              {sidebarExpanded && <span className="truncate">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200/80 dark:border-white/8">
          <button
            type="button"
            onClick={() => requestAddAccount(masters.length === 0 ? 'Master' : 'Slave')}
            className="cursor-pointer w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_6px_20px_rgba(16,185,129,0.28)] hover:opacity-95 transition"
          >
            <Plus className="w-4 h-4 shrink-0" />
            {sidebarExpanded && <span>Connect Account</span>}
          </button>
        </div>
      </aside>

      {/* =================================================================
          MAIN COCKPIT WORKSPACE
         ================================================================= */}
      <div className="flex-1 min-w-0 w-full flex flex-col">
        {/* TOP HEADER BAR — Fully Responsive (320px → 1920px+) */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-[#0C1116]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-white/8 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Hamburger (< lg) + Logo (< lg) / Sidebar Toggle + Title (lg+) */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="cursor-pointer lg:hidden w-9 h-9 shrink-0 rounded-xl inline-flex items-center justify-center bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarExpanded((v) => !v)}
              className="cursor-pointer hidden lg:inline-flex p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition shrink-0"
              title="Toggle Sidebar"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onBackHome()}
              className="cursor-pointer lg:hidden shrink-0 focus:outline-none inline-flex items-center"
              aria-label="NexaCopier Home"
            >
              {/* Compact Hexagon N mark on narrow phones (< 440px) so header never overlaps */}
              <span className="min-[440px]:hidden w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center font-brand font-extrabold text-emerald-600 dark:text-emerald-400 text-base">
                N
              </span>
              <span className="hidden min-[440px]:inline-flex">
                <BrandLogo size="sm" />
              </span>
            </button>
            <h1 className="hidden lg:block text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              {activeNav === 'masters'
                ? 'Master Accounts'
                : activeNav === 'slaves'
                ? 'Slave Accounts'
                : activeNav === 'orders'
                ? 'Copied Orders'
                : 'Cloud Cockpit'}
            </h1>
          </div>

          {/* Right Utility Controls — Never wraps, never overflows */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* 7-Day Free Trial / Plan Details Button */}
            <button
              type="button"
              onClick={() => setTrialModalOpen(true)}
              className="cursor-pointer inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/18 border border-emerald-500/30 text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0 transition"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
              <span className="sm:hidden">
                {authUser?.isTrial
                  ? `${authUser.trialDaysRemaining ?? 7}d Trial`
                  : authUser?.plan || 'Pro'}
              </span>
              <span className="hidden sm:inline">
                {authUser?.isTrial
                  ? `7-Day Trial (${authUser.trialDaysRemaining ?? 7}d left)`
                  : authUser?.plan || 'Pro Plan'}
              </span>
            </button>

            {/* Account Email Dropdown (compact avatar pill on mobile, full email on md+) */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-label="Account menu"
                className="cursor-pointer inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 whitespace-nowrap transition"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="md:hidden font-bold uppercase">
                  {(authUser?.name || userEmail || 'U').slice(0, 1)}
                </span>
                <span className="hidden md:inline max-w-[140px] xl:max-w-[190px] truncate">
                  {userEmail || 'Account'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white dark:bg-[#111822] border border-slate-200 dark:border-white/12 shadow-2xl p-2 z-50 text-sm">
                  <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-white/8">
                    <div className="font-bold text-slate-900 dark:text-white truncate">
                      {authUser?.name || 'NexaCopier Trader'}
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">{userEmail}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setTrialModalOpen(true);
                    }}
                    className="cursor-pointer w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 font-semibold text-slate-700 dark:text-slate-200 mt-1"
                  >
                    🎁 Plan &amp; Free Trial Status
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setSettingsModalOpen(true);
                    }}
                    className="cursor-pointer w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 font-semibold text-slate-700 dark:text-slate-200"
                  >
                    ⚙️ Copy Settings
                  </button>
                  <div className="my-1.5 border-t border-slate-100 dark:border-white/8" />
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onLogout();
                    }}
                    className="cursor-pointer w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-rose-500/10 font-bold text-rose-600 dark:text-rose-400"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            {/* Theme Mode Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle Light/Dark Mode"
              className="cursor-pointer w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-emerald-500/40 text-base sm:text-lg transition"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? '🌙' : '☀️'}
            </button>

            <button
              type="button"
              onClick={() => onBackHome('#contact')}
              className="cursor-pointer hidden lg:inline-flex w-10 h-10 shrink-0 rounded-xl items-center justify-center bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition"
              title="Support"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onBackHome()}
              className="cursor-pointer hidden lg:inline-flex px-4 py-2 shrink-0 rounded-xl bg-slate-900 dark:bg-white/10 hover:bg-emerald-500 hover:text-slate-950 text-white text-sm font-bold transition"
            >
              Home
            </button>
          </div>
        </header>

        {/* TOAST */}
        {toastMsg && (
          <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 flex items-center gap-2.5 px-4 sm:px-5 py-3.5 rounded-2xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-bold text-sm shadow-2xl border border-emerald-400/40">
            <Zap className="w-4 h-4 shrink-0" />
            <span className="break-words">{toastMsg}</span>
          </div>
        )}

        {/* MAIN CONTENT CONTAINER */}
        <main className="flex-1 max-w-[1380px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
          {activeNav !== 'dashboard' && (
            <div className="flex items-center justify-between gap-3">
              <div>
                <button
                  type="button"
                  onClick={() => selectNav('dashboard')}
                  className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline mb-1"
                >
                  ← Back to Dashboard Overview
                </button>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {activeNav === 'masters'
                    ? 'Master Accounts'
                    : activeNav === 'slaves'
                    ? 'Slave Accounts'
                    : 'Copied Orders'}
                </h2>
              </div>
            </div>
          )}

          {/* ==========================================================
              1. PREMIUM QUICK-START ONBOARDING BAR
             ========================================================== */}
          {activeNav === 'dashboard' && showOnboarding && (
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#0D131A] border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Start Copying Trades in 3 Minutes
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    Complete these quick steps to mirror trades automatically across all your accounts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowOnboarding(false)}
                  className="cursor-pointer p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-700 dark:hover:text-white transition"
                  title="Dismiss checklist"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    step: '01',
                    title: 'Add Master Account',
                    desc: 'Connect your signal MT5/MT4 account',
                    done: masters.length > 0,
                    action: () => requestAddAccount('Master'),
                  },
                  {
                    step: '02',
                    title: 'Add Slave Account',
                    desc: 'Attach receiver or prop firm accounts',
                    done: slaves.length > 0,
                    action: () => requestAddAccount('Slave'),
                  },
                  {
                    step: '03',
                    title: 'Define Copy Settings',
                    desc: 'Set lot multiplier & drawdown guard',
                    done: true,
                    action: () => setSettingsModalOpen(true),
                  },
                  {
                    step: '04',
                    title: 'Review 7-Day Trial',
                    desc: `${authUser?.trialDaysRemaining ?? 7} days remaining ($0 due)`,
                    done: true,
                    action: () => setTrialModalOpen(true),
                  },
                ].map((s) => (
                  <button
                    key={s.step}
                    type="button"
                    onClick={s.action}
                    className={`cursor-pointer text-left rounded-2xl p-4 border transition-all ${
                      s.done
                        ? 'bg-emerald-50/60 dark:bg-emerald-500/[0.07] border-emerald-500/35 hover:border-emerald-500/60'
                        : 'bg-slate-50/80 dark:bg-[#090D12] border-slate-200 dark:border-white/10 hover:border-emerald-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        STEP {s.step}
                      </span>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center ${
                          s.done
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-200 dark:bg-white/10 text-slate-500'
                        }`}
                      >
                        {s.done ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {s.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {s.desc}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* ==========================================================
              2. 4 EXECUTIVE KPI CARDS (Large, Crisp Typography)
             ========================================================== */}
          {activeNav === 'dashboard' && (
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-5">
            {/* KPI 1: Connected Accounts */}
            <div className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#0D131A] border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  Connected Accounts
                </span>
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {kpis.connected}
                  <span className="text-base font-semibold text-slate-400 ml-1.5">
                    / {accounts.length} total
                  </span>
                </div>
                <div className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {masters.length} Master • {slaves.length} Slave
                  {kpis.connecting > 0 ? ` • ${kpis.connecting} Connecting` : ''}
                </div>
              </div>
            </div>

            {/* KPI 2: Total Equity & Balance */}
            <div className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#0D131A] border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  Total Equity
                </span>
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight font-mono text-slate-900 dark:text-white">
                  ${formatMoney(kpis.totalEquity)}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Balance: <strong className="font-mono">${formatMoney(kpis.totalBalance)}</strong>
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      kpis.floatingPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {kpis.floatingPnl >= 0 ? '+' : ''}
                    ${formatMoney(kpis.floatingPnl)}
                  </span>
                </div>
              </div>
            </div>

            {/* KPI 3: Open Trades & Orders */}
            <div className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#0D131A] border border-slate-200/80 dark:border-white/10 p-4 sm:p-6 shadow-[0_8px_30px_rgba(15,23,42,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  Open Trades
                </span>
                <div className="w-10 h-10 rounded-2xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {kpis.openTrades}
                </div>
                <div className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {kpis.copiedToday} orders copied today
                </div>
              </div>
            </div>

            {/* KPI 4: Active Plan & 7-Day Trial */}
            <button
              type="button"
              onClick={() => setTrialModalOpen(true)}
              className="cursor-pointer text-left rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#0B1416] to-[#081012] border border-emerald-500/35 p-4 sm:p-6 text-white shadow-[0_12px_36px_rgba(16,185,129,0.12)] hover:border-emerald-400/60 transition flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-emerald-300">
                  {authUser?.plan || 'Pro Trader'}
                </span>
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {authUser?.isTrial
                    ? `${authUser.trialDaysRemaining ?? 7} Days Left`
                    : 'Active Plan'}
                </div>
                <div className="mt-2 text-xs text-slate-300 flex items-center justify-between">
                  <span>
                    {accounts.length} / {maxAllowedSlots} slots used
                    {isTrialAccount ? ' (1M + 1S)' : ''}
                  </span>
                  <span className="text-emerald-400 font-bold">View details →</span>
                </div>
              </div>
            </button>
          </section>
          )}

          {/* ==========================================================
              3. MASTERS ACCOUNTS SECTION
             ========================================================== */}
          {(activeNav === 'dashboard' || activeNav === 'masters') && (
          <section
            id="cockpit-masters"
            className="scroll-mt-20 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#0D131A] border border-slate-200/80 dark:border-white/10 shadow-[0_8px_30px_rgba(15,23,42,0.04)] overflow-hidden"
          >
            <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-200/70 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-3">
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Master Accounts
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                  {masters.length}
                </span>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={mastersSearch}
                    onChange={(e) => setMastersSearch(e.target.value)}
                    placeholder="Search master..."
                    className="pl-9 pr-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#080C10] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 w-full sm:w-52"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => requestAddAccount('Master')}
                  className="cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-sm shadow-sm hover:opacity-95 whitespace-nowrap shrink-0 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Master</span>
                </button>
              </div>
            </div>

            {/* Sub-Tabs */}
            <div className="px-4 sm:px-6 pt-3 border-b border-slate-100 dark:border-white/6 flex items-center gap-5 sm:gap-6 overflow-x-auto">
              <button
                type="button"
                onClick={() => setMastersTab('accounts')}
                className={`cursor-pointer pb-3 text-sm font-bold border-b-2 transition ${
                  mastersTab === 'accounts'
                    ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Accounts ({masters.length})
              </button>
              <button
                type="button"
                onClick={() => setMastersTab('open')}
                className={`cursor-pointer pb-3 text-sm font-bold border-b-2 transition ${
                  mastersTab === 'open'
                    ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Open Positions ({masterPositions.length})
              </button>
            </div>

            {mastersTab === 'accounts' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 dark:bg-white/[0.02] text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/70 dark:border-white/8">
                    <tr>
                      <th className="py-3.5 px-6">Account</th>
                      <th className="py-3.5 px-4">Platform</th>
                      <th className="py-3.5 px-4">Balance</th>
                      <th className="py-3.5 px-4">Equity</th>
                      <th className="py-3.5 px-4">Free Margin</th>
                      <th className="py-3.5 px-4">Trades</th>
                      <th className="py-3.5 px-4">Active</th>
                      <th className="py-3.5 px-6 text-right">Status &amp; Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                    {filteredMasters.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 px-6 text-center text-slate-500 dark:text-slate-400">
                          <div className="text-base font-semibold text-slate-700 dark:text-slate-200">
                            No Master accounts connected yet
                          </div>
                          <p className="text-sm mt-1">
                            Click <strong>+ Add Master</strong> above to connect your MT5, MT4, cTrader, or DXtrade signal account.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredMasters.map((m) => (
                        <tr
                          key={m.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors"
                        >
                          <td className="py-4 px-6">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {m.nickname}
                            </div>
                            <div className="text-xs font-mono text-slate-500 mt-0.5">
                              {m.loginId} · {m.brokerServer}
                            </div>
                            {m.lastSyncNote && !isAccountConnected(m.status) && (
                              <div className="text-xs text-amber-500 mt-1">{m.lastSyncNote}</div>
                            )}
                          </td>
                          <td className="py-4 px-4 font-semibold whitespace-nowrap">{m.platform}</td>
                          <td className="py-4 px-4 font-mono font-semibold whitespace-nowrap">
                            ${formatMoney(m.balance)}
                          </td>
                          <td className="py-4 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            ${formatMoney(m.equity)}
                          </td>
                          <td className="py-4 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            ${formatMoney(m.freeMargin)}
                          </td>
                          <td className="py-4 px-4 font-mono font-bold">{m.openTrades}</td>
                          <td className="py-4 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleAccount(m.id)}
                              aria-label={`Toggle ${m.nickname}`}
                              className={`cursor-pointer relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                m.enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                                  m.enabled ? 'translate-x-6' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </td>
                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2.5">
                              <span
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                                  isAccountConnected(m.status)
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                    : m.status === 'Connecting'
                                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isAccountConnected(m.status)
                                      ? 'bg-emerald-400'
                                      : m.status === 'Connecting'
                                      ? 'bg-sky-400 animate-ping'
                                      : 'bg-amber-400'
                                  }`}
                                />
                                {m.status}
                              </span>
                              {m.connectionMode === 'tradingview-webhook' && (
                                <button
                                  type="button"
                                  onClick={() => setBridgeSetupAccount(m)}
                                  className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-500/20 transition"
                                  title="View TradingView Webhook URL & JSON"
                                >
                                  <Webhook className="w-3.5 h-3.5" />
                                  <span>Webhook</span>
                                </button>
                              )}
                              {m.connectionMode === 'ea-bridge' && (
                                <button
                                  type="button"
                                  onClick={() => setBridgeSetupAccount(m)}
                                  className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-sky-500/12 border border-sky-500/30 text-sky-700 dark:text-sky-300 text-xs font-bold hover:bg-sky-500/20 transition"
                                  title="Download Bridge & Copy AccountToken"
                                >
                                  <Terminal className="w-3.5 h-3.5" />
                                  <span>Bridge</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleSyncAccount(m.id)}
                                className="cursor-pointer p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 hover:text-emerald-500 transition"
                                title="Refresh balance"
                              >
                                <RefreshCw className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAccount(m.id)}
                                className="cursor-pointer p-2 rounded-xl hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 transition"
                                title="Remove account"
                              >
                                <Trash2 className="w-4 h-4" />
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
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 dark:bg-white/[0.02] text-xs font-bold uppercase text-slate-500 border-b border-slate-200/70 dark:border-white/8">
                    <tr>
                      <th className="py-3.5 px-6">Account</th>
                      <th className="py-3.5 px-4">Symbol</th>
                      <th className="py-3.5 px-4">Side</th>
                      <th className="py-3.5 px-4">Lots</th>
                      <th className="py-3.5 px-4">Open Price</th>
                      <th className="py-3.5 px-6 text-right">Floating PnL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                    {masterPositions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-400">
                          No open Master positions right now.
                        </td>
                      </tr>
                    ) : (
                      masterPositions.map((pos) => (
                        <tr key={pos.id}>
                          <td className="py-4 px-6 font-semibold">{pos.accountName}</td>
                          <td className="py-4 px-4 font-mono font-bold">{pos.symbol}</td>
                          <td className="py-4 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                                pos.side === 'BUY'
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {pos.side}
                            </span>
                          </td>
                          <td className="py-4 px-4 font-mono">{pos.lots.toFixed(2)}</td>
                          <td className="py-4 px-4 font-mono">{pos.openPrice}</td>
                          <td
                            className={`py-4 px-6 text-right font-mono font-bold ${
                              pos.pnlUsd >= 0 ? 'text-emerald-500' : 'text-rose-500'
                            }`}
                          >
                            {pos.pnlUsd >= 0 ? '+' : ''}${formatMoney(pos.pnlUsd)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          )}

          {/* ==========================================================
              4. SLAVES ACCOUNTS SECTION
             ========================================================== */}
          {(activeNav === 'dashboard' || activeNav === 'slaves') && (
          <section
            id="cockpit-slaves"
            className="scroll-mt-20 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#0D131A] border border-slate-200/80 dark:border-white/10 shadow-[0_8px_30px_rgba(15,23,42,0.04)] overflow-hidden"
          >
            <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-200/70 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-3">
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Slave Accounts
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-500/12 text-sky-600 dark:text-sky-400">
                  {slaves.length}
                </span>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={slavesSearch}
                    onChange={(e) => setSlavesSearch(e.target.value)}
                    placeholder="Search slave..."
                    className="pl-9 pr-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#080C10] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 w-full sm:w-52"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => requestAddAccount('Slave')}
                  className="cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-sm shadow-sm hover:opacity-95 whitespace-nowrap shrink-0 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Slave</span>
                </button>
              </div>
            </div>

            <div className="px-4 sm:px-6 pt-3 border-b border-slate-100 dark:border-white/6 flex items-center gap-5 sm:gap-6 overflow-x-auto">
              <button
                type="button"
                onClick={() => setSlavesTab('accounts')}
                className={`cursor-pointer pb-3 text-sm font-bold border-b-2 transition ${
                  slavesTab === 'accounts'
                    ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Accounts ({slaves.length})
              </button>
              <button
                type="button"
                onClick={() => setSlavesTab('open')}
                className={`cursor-pointer pb-3 text-sm font-bold border-b-2 transition ${
                  slavesTab === 'open'
                    ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Open Positions ({slavePositions.length})
              </button>
            </div>

            {slavesTab === 'accounts' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 dark:bg-white/[0.02] text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/70 dark:border-white/8">
                    <tr>
                      <th className="py-3.5 px-6">Account</th>
                      <th className="py-3.5 px-4">Platform</th>
                      <th className="py-3.5 px-4">Copying From</th>
                      <th className="py-3.5 px-4">Balance</th>
                      <th className="py-3.5 px-4">Equity</th>
                      <th className="py-3.5 px-4">Lot Multiplier</th>
                      <th className="py-3.5 px-4">Active</th>
                      <th className="py-3.5 px-6 text-right">Status &amp; Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                    {filteredSlaves.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 px-6 text-center text-slate-500 dark:text-slate-400">
                          <div className="text-base font-semibold text-slate-700 dark:text-slate-200">
                            No Slave accounts connected yet
                          </div>
                          <p className="text-sm mt-1">
                            Click <strong>+ Add Slave</strong> to mirror trades across MT4, MT5, cTrader, DXtrade, TradeLocker, Tradovate, NinjaTrader, or Fortex.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredSlaves.map((s) => {
                        const masterInfo = describeSlaveLinkedMasters(s);
                        return (
                        <tr
                          key={s.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors"
                        >
                          <td className="py-4 px-6">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {s.nickname}
                            </div>
                            <div className="text-xs font-mono text-slate-500 mt-0.5">
                              {s.loginId} · {s.brokerServer}
                            </div>
                            {s.lastSyncNote && !isAccountConnected(s.status) && (
                              <div className="text-xs text-amber-500 mt-1">{s.lastSyncNote}</div>
                            )}
                          </td>
                          <td className="py-4 px-4 font-semibold whitespace-nowrap">{s.platform}</td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setEditingSlave(s)}
                              title={masterInfo.title}
                              className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-bold transition ${
                                masterInfo.warning
                                  ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                                  : 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25 hover:bg-sky-500/20'
                              }`}
                            >
                              <Layers className="w-3.5 h-3.5 shrink-0" />
                              <span className="max-w-[140px] truncate">{masterInfo.label}</span>
                              <Pencil className="w-3 h-3 opacity-70 shrink-0" />
                            </button>
                          </td>
                          <td className="py-4 px-4 font-mono font-semibold whitespace-nowrap">
                            ${formatMoney(s.balance)}
                          </td>
                          <td className="py-4 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            ${formatMoney(s.equity)}
                          </td>
                          <td className="py-4 px-4">
                            <button
                              type="button"
                              onClick={() => setEditingSlave(s)}
                              title="Edit Slave multiplier & linked Master"
                              className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-xs font-bold hover:bg-emerald-500/20 transition whitespace-nowrap"
                            >
                              <span>{s.template || `${s.multiplier ?? 1}x Lot Multiplier`}</span>
                              <Pencil className="w-3 h-3 opacity-70" />
                            </button>
                          </td>
                          <td className="py-4 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleAccount(s.id)}
                              aria-label={`Toggle ${s.nickname}`}
                              className={`cursor-pointer relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                s.enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                                  s.enabled ? 'translate-x-6' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </td>
                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                                  isAccountConnected(s.status)
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                    : s.status === 'Connecting'
                                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isAccountConnected(s.status)
                                      ? 'bg-emerald-400'
                                      : s.status === 'Connecting'
                                      ? 'bg-sky-400 animate-ping'
                                      : 'bg-amber-400'
                                  }`}
                                />
                                {s.status}
                              </span>
                              {s.connectionMode === 'ea-bridge' && (
                                <button
                                  type="button"
                                  onClick={() => setBridgeSetupAccount(s)}
                                  className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-sky-500/12 border border-sky-500/30 text-sky-700 dark:text-sky-300 text-xs font-bold hover:bg-sky-500/20 transition"
                                  title="Download Bridge & Copy AccountToken"
                                >
                                  <Terminal className="w-3.5 h-3.5" />
                                  <span>Bridge</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setEditingSlave(s)}
                                className="cursor-pointer p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 hover:text-sky-500 transition"
                                title="Edit Slave (Change Master, Nickname, Multiplier)"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSyncAccount(s.id)}
                                className="cursor-pointer p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 hover:text-emerald-500 transition"
                                title="Refresh balance"
                              >
                                <RefreshCw className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAccount(s.id)}
                                className="cursor-pointer p-2 rounded-xl hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 transition"
                                title="Remove account"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 dark:bg-white/[0.02] text-xs font-bold uppercase text-slate-500 border-b border-slate-200/70 dark:border-white/8">
                    <tr>
                      <th className="py-3.5 px-6">Account</th>
                      <th className="py-3.5 px-4">Symbol</th>
                      <th className="py-3.5 px-4">Side</th>
                      <th className="py-3.5 px-4">Lots</th>
                      <th className="py-3.5 px-4">Open Price</th>
                      <th className="py-3.5 px-6 text-right">Floating PnL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                    {slavePositions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-400">
                          No open Slave positions right now.
                        </td>
                      </tr>
                    ) : (
                      slavePositions.map((pos) => (
                        <tr key={pos.id}>
                          <td className="py-4 px-6 font-semibold">{pos.accountName}</td>
                          <td className="py-4 px-4 font-mono font-bold">{pos.symbol}</td>
                          <td className="py-4 px-4 font-bold text-emerald-500">{pos.side}</td>
                          <td className="py-4 px-4 font-mono">{pos.lots.toFixed(2)}</td>
                          <td className="py-4 px-4 font-mono">{pos.openPrice}</td>
                          <td
                            className={`py-4 px-6 text-right font-mono font-bold ${
                              pos.pnlUsd >= 0 ? 'text-emerald-500' : 'text-rose-500'
                            }`}
                          >
                            {pos.pnlUsd >= 0 ? '+' : ''}${formatMoney(pos.pnlUsd)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          )}

          {/* ==========================================================
              5. LAST COPIED ORDERS SECTION
             ========================================================== */}
          {(activeNav === 'dashboard' || activeNav === 'orders') && (
          <section
            id="cockpit-orders"
            className="scroll-mt-20 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#0D131A] border border-slate-200/80 dark:border-white/10 shadow-[0_8px_30px_rgba(15,23,42,0.04)] overflow-hidden"
          >
            <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-200/70 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Last Copied Orders
                </h2>
                <div className="inline-flex rounded-xl bg-slate-100 dark:bg-white/5 p-1">
                  {(['Master', 'Slave'] as const).map((tab) => {
                    const count = tab === 'Master' ? masterOrdersCount : slaveOrdersCount;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setOrdersTab(tab)}
                        className={`cursor-pointer px-3.5 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 ${
                          ordersTab === tab
                            ? 'bg-white dark:bg-emerald-500 text-slate-900 dark:text-slate-950 shadow-xs'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <span>{tab}s</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                            ordersTab === tab
                              ? 'bg-slate-900/10 dark:bg-slate-950/20'
                              : 'bg-slate-200/70 dark:bg-white/10'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 dark:bg-[#080C10] border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                  <span className="text-slate-400">Show</span>
                  <select
                    value={ordersPageSize}
                    onChange={(e) => setOrdersPageSize(Number(e.target.value) || 10)}
                    aria-label="Orders per page"
                    className="cursor-pointer bg-transparent font-mono font-bold text-slate-900 dark:text-white focus:outline-none"
                  >
                    {[10, 20, 50, 100, 1000].map((sz) => (
                      <option key={sz} value={sz} className="bg-white dark:bg-[#0D131A]">
                        {sz}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Filter symbol..."
                    className="pl-9 pr-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#080C10] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 w-full sm:w-44"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'nexacopier-orders.csv',
                      filteredOrders as unknown as Record<string, unknown>[]
                    )
                  }
                  className="cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-emerald-500/40 text-sm font-semibold whitespace-nowrap shrink-0 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Date Filter Bar (Presets: All / Today / Yesterday / 7D / 30D + From & To Date Pickers) */}
            <div className="px-4 sm:px-6 py-3 border-b border-slate-100 dark:border-white/6 bg-slate-50/40 dark:bg-white/[0.01] flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 font-bold text-slate-500 dark:text-slate-400 mr-1">
                  <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Date:</span>
                </span>
                {(
                  [
                    { id: 'all', label: 'All (1,000)' },
                    { id: 'today', label: 'Today' },
                    { id: 'yesterday', label: 'Yesterday' },
                    { id: '7d', label: 'Last 7D' },
                    { id: '30d', label: 'Last 30D' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyOrderDatePreset(p.id)}
                    className={`cursor-pointer px-2.5 py-1 rounded-lg font-bold border transition ${
                      orderDatePreset === p.id
                        ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                        : 'bg-white dark:bg-[#080C10] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-emerald-500/40'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#080C10] border border-slate-200 dark:border-white/10 px-2.5 py-1">
                  <span className="text-slate-400 font-semibold">From</span>
                  <input
                    type="date"
                    value={orderDateFrom}
                    onChange={(e) => {
                      setOrderDatePreset('custom');
                      setOrderDateFrom(e.target.value);
                    }}
                    aria-label="Filter orders from date"
                    className="bg-transparent font-mono text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#080C10] border border-slate-200 dark:border-white/10 px-2.5 py-1">
                  <span className="text-slate-400 font-semibold">To</span>
                  <input
                    type="date"
                    value={orderDateTo}
                    onChange={(e) => {
                      setOrderDatePreset('custom');
                      setOrderDateTo(e.target.value);
                    }}
                    aria-label="Filter orders to date"
                    className="bg-transparent font-mono text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
                {(orderDateFrom || orderDateTo) && (
                  <button
                    type="button"
                    onClick={() => applyOrderDatePreset('all')}
                    className="cursor-pointer px-2.5 py-1 rounded-lg bg-rose-500/12 text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-500/20 transition"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 dark:bg-white/[0.02] text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/70 dark:border-white/8">
                  <tr>
                    <th className="py-3.5 px-6">Date / Time</th>
                    <th className="py-3.5 px-4">Account</th>
                    <th className="py-3.5 px-4">Action</th>
                    <th className="py-3.5 px-4">Symbol</th>
                    <th className="py-3.5 px-4">Lots</th>
                    <th className="py-3.5 px-4">Price</th>
                    <th className="py-3.5 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        No copied orders recorded yet. Orders executed on your Master account will appear here in real time.
                      </td>
                    </tr>
                  ) : (
                    paginatedOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                        <td className="py-4 px-6 font-mono text-xs text-slate-500 whitespace-nowrap">
                          {ord.dateTime}
                        </td>
                        <td className="py-4 px-4 font-semibold whitespace-nowrap">
                          {ord.accountName}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                              ord.action.startsWith('CLOSE')
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25'
                                : ord.action === 'BUY'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {ord.action}
                          </span>
                        </td>
                        <td className="py-4 px-4 font-mono font-bold">{ord.symbol}</td>
                        <td className="py-4 px-4 font-mono">{ord.amount.toFixed(2)}</td>
                        <td className="py-4 px-4 font-mono">{ord.price}</td>
                        <td className="py-4 px-6 text-right">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${
                              ord.status === 'Failed'
                                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                : ord.status === 'Pending'
                                ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                                : ord.status === 'Closed'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {ord.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer Bar (10 / 20 / 50 / 100 per page + Prev / Page Numbers / Next) */}
            {filteredOrders.length > 0 && (
              <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200/70 dark:border-white/8 bg-slate-50/50 dark:bg-white/[0.015] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3 text-slate-500 dark:text-slate-400">
                  <span>
                    Showing{' '}
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {(safeOrdersPage - 1) * ordersPageSize + 1}–
                      {Math.min(safeOrdersPage * ordersPageSize, filteredOrders.length)}
                    </strong>{' '}
                    of{' '}
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {filteredOrders.length}
                    </strong>{' '}
                    {ordersTab} orders
                  </span>

                  <div className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-[#080C10] border border-slate-200 dark:border-white/10 p-0.5">
                    {[10, 20, 50, 100, 1000].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setOrdersPageSize(sz)}
                        className={`cursor-pointer px-2 py-1 rounded-md font-mono font-bold transition ${
                          ordersPageSize === sz
                            ? 'bg-emerald-500 text-slate-950'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeOrdersPage <= 1}
                    onClick={() => setOrdersPage((p) => Math.max(1, p - 1))}
                    className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-[#080C10] border border-slate-200 dark:border-white/10 font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>

                  <div className="hidden xs:flex sm:flex items-center gap-1">
                    {visiblePageNumbers.map((item) =>
                      typeof item === 'string' ? (
                        <span key={item} className="px-1.5 text-slate-400 font-mono">
                          …
                        </span>
                      ) : (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setOrdersPage(item)}
                          className={`cursor-pointer min-w-[30px] h-[30px] px-2 rounded-xl font-mono font-bold border transition ${
                            safeOrdersPage === item
                              ? 'bg-emerald-500 border-emerald-500 text-slate-950 shadow-xs'
                              : 'bg-white dark:bg-[#080C10] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-emerald-500/40'
                          }`}
                        >
                          {item}
                        </button>
                      )
                    )}
                  </div>

                  <span className="sm:hidden px-2 font-mono font-bold text-slate-700 dark:text-slate-300">
                    {safeOrdersPage} / {totalOrderPages}
                  </span>

                  <button
                    type="button"
                    disabled={safeOrdersPage >= totalOrderPages}
                    onClick={() => setOrdersPage((p) => Math.min(totalOrderPages, p + 1))}
                    className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-[#080C10] border border-slate-200 dark:border-white/10 font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </section>
          )}
        </main>

        {/* CLEAN COCKPIT FOOTER */}
        <footer className="px-4 sm:px-8 py-4 border-t border-slate-200/80 dark:border-white/8 bg-white dark:bg-[#0C1116] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div>© {new Date().getFullYear()} NexaCopier.com</div>
          <button
            type="button"
            onClick={() => onBackHome()}
            className="cursor-pointer text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
          >
            Back to Website
          </button>
        </footer>
      </div>

      {/* 7-DAY FREE TRIAL & PLAN DETAILS MODAL */}
      {trialModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 p-5 sm:p-7 shadow-2xl text-slate-900 dark:text-white">
            <button
              type="button"
              onClick={() => {
                setTrialModalOpen(false);
                setUpgradePromptMsg(null);
              }}
              aria-label="Close trial details"
              className="cursor-pointer absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              🎁 {authUser?.isTrial ? '7-Day Free Trial Active' : 'Active Subscription'}
            </span>

            {upgradePromptMsg && (
              <div className="mt-4 rounded-2xl bg-amber-500/12 border border-amber-500/35 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-700 dark:text-amber-300">
                ⚡ {upgradePromptMsg}
              </div>
            )}

            <h3 className="mt-3 text-2xl font-extrabold tracking-tight">
              {authUser?.plan || 'Pro Trader'} Plan
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {authUser?.email}
            </p>

            <div className="mt-5 rounded-2xl bg-slate-50 dark:bg-[#080C12] border border-slate-200 dark:border-white/10 p-5 space-y-3.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Trial Days Remaining
                </span>
                <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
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

              <div className="grid grid-cols-2 gap-4 pt-2 text-sm">
                <div>
                  <div className="text-xs text-slate-400">Trial Ends On</div>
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
                  <div className="text-xs text-slate-400">Account Slots</div>
                  <div className="font-bold mt-0.5 font-mono">
                    {accounts.length} / {maxAllowedSlots} used
                  </div>
                  {isTrialAccount && (
                    <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                      1 Master + 1 Slave max
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-xs text-slate-400">Billing Status</div>
                  <div className="font-bold mt-0.5 text-emerald-600 dark:text-emerald-400">
                    $0.00 Due (No Card)
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Account Status</div>
                  <div className="font-bold mt-0.5">{authUser?.status || 'Trial'}</div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setTrialModalOpen(false);
                  setUpgradePromptMsg(null);
                  if (onOpenUpgrade) {
                    onOpenUpgrade(authUser?.plan || 'Pro Trader');
                  } else {
                    onBackHome('#pricing');
                  }
                }}
                className="cursor-pointer flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-sm"
              >
                Upgrade Plan (PayPal)
              </button>
              <button
                type="button"
                onClick={() => setTrialModalOpen(false)}
                className="cursor-pointer py-3 px-4 rounded-xl border border-slate-300 dark:border-white/15 font-semibold text-sm"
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
        onUpgradePlan={() => {
          if (onOpenUpgrade) {
            onOpenUpgrade(authUser?.plan || 'Pro Trader');
          } else {
            onBackHome('#pricing');
          }
        }}
      />

      <EditSlaveModal
        slave={editingSlave}
        masters={masters}
        authToken={authToken}
        onClose={() => setEditingSlave(null)}
        onSaved={handleSlaveEdited}
      />

      <BridgeSetupModal
        account={bridgeSetupAccount}
        onClose={() => setBridgeSetupAccount(null)}
      />

      <CopySettingsModal
        open={settingsModalOpen}
        settings={copySettings}
        onClose={() => setSettingsModalOpen(false)}
        onSave={async (next) => {
          setCopySettings(next);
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
