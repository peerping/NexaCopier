import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Server,
  CreditCard,
  FileText,
  Inbox,
  Settings,
  LogOut,
  ExternalLink,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  DollarSign,
  Lock,
  HelpCircle,
  Search,
  Bell,
  ChevronLeft,
  ShieldAlert,
  Activity,
  Layers,
  Receipt,
  Flag,
  Mail,
  ShieldCheck,
  KeyRound,
  Image as ImageIcon,
  Upload,
  Eye,
  Pencil,
  Send,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { BlogPost } from '../data/blogPosts';

const PRESET_BLOG_BANNERS: { label: string; url: string }[] = [
  { label: 'MT5 Master Hub 2027 (Obsidian & Emerald)', url: '/blog/best-mt5-trade-copier-2027.webp' },
  { label: 'MT4 ↔ MT5 Cross-Broker Cloud Bridge', url: '/blog/copy-trades-between-brokers-mt4-mt5.webp' },
  { label: 'Risk Shield & Proportional Lot Scaling', url: '/blog/multi-account-copier-risk-management.webp' },
  { label: 'MT4/MT5 Diagnostic & Error Recovery', url: '/blog/mt4-mt5-trade-copier-troubleshooting.webp' },
  { label: 'Multi-Account Executive Cockpit Matrix', url: '/blog/best-forex-trade-copier-multiple-accounts.webp' },
  { label: 'Multi-Screen Forex Trading Desk', url: '/blog/what-is-a-forex-trade-copier.webp' },
  { label: 'Equinix Cloud Server Racks', url: '/blog/cloud-trade-copier-mt4-mt5.webp' },
  { label: 'Prop Firm Candlestick Chart', url: '/blog/prop-firm-multi-account-copier.webp' },
  { label: 'Cross-Broker Multi-Asset Terminal', url: '/blog/mt4-to-mt5-cross-broker-guide.webp' },
];

function estimatePostWordCount(post: BlogPost): number {
  const chunks: string[] = [post.title, post.excerpt, ...(post.takeaways || [])];
  for (const s of post.sections || []) {
    chunks.push(s.heading, ...(s.paragraphs || []));
    if (s.table) {
      chunks.push(s.table.caption || '', ...s.table.columns, ...s.table.rows.flat());
    }
    for (const sub of s.subsections || []) {
      chunks.push(sub.heading, ...(sub.paragraphs || []));
    }
  }
  for (const f of post.faqs || []) {
    chunks.push(f.q, f.a);
  }
  if (post.cta) {
    chunks.push(post.cta.heading, post.cta.subtext);
  }
  return chunks.join(' ').trim().split(/\s+/).filter(Boolean).length;
}

export interface AdminPlan {
  id: string;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  accounts: string;
  popular?: boolean;
  features: string[];
  cta: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface SiteSettings {
  siteName: string;
  supportEmail: string;
  trialDays: number;
  cloudStatusText: string;
  maintenanceMode: boolean;
  adminEmail: string;
  metaApiToken?: string;
  paypalMode?: 'live' | 'sandbox';
  paypalClientId?: string;
  paypalClientSecret?: string;
  stripePublishableKey?: string;
  stripeSecretKey?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  smtpFromEmail?: string;
  smtpFromName?: string;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  plan: string;
  billing: string;
  status: 'Active' | 'Trial' | 'Suspended';
  accountsUsed: number;
  accountsLimit: number;
  joinedAt: string;
  mrr: number;
}

interface AdminAccount {
  id: string;
  ownerEmail: string;
  nickname: string;
  role: 'Master' | 'Slave';
  platform: string;
  brokerServer: string;
  loginId: string;
  equity: number;
  enabled: boolean;
  status: 'Connected' | 'Inactive' | 'Disconnected';
  latencyMs: number;
}

interface InquiryReply {
  id: string;
  message: string;
  sentBy: string;
  sentAt: string;
  emailDelivered?: boolean;
}

interface AdminInquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'New' | 'Replied' | 'Resolved';
  createdAt: string;
  replies?: InquiryReply[];
}

interface AdminTeamMember {
  id: string;
  name: string;
  email: string;
  role: 'Super Admin' | 'Admin' | 'Support Manager';
  createdAt: string;
}

interface OverviewResponse {
  stats: {
    totalUsers: number;
    activeUsers: number;
    trialUsers: number;
    totalAccounts: number;
    connectedAccounts: number;
    newInquiries: number;
    totalBlogPosts: number;
    totalMrr: number;
  };
  settings: SiteSettings;
  users: AdminUser[];
  accounts: AdminAccount[];
  pricing: AdminPlan[];
  inquiries: AdminInquiry[];
  blog: BlogPost[];
  pricingFaqs: FaqItem[];
  generalFaqs: FaqItem[];
  admins?: AdminTeamMember[];
  primaryAdminEmail?: string;
}

type AdminTab =
  | 'overview'
  | 'reports'
  | 'suspended'
  | 'users'
  | 'admins'
  | 'accounts'
  | 'inquiries'
  | 'audit'
  | 'subscriptions'
  | 'payments'
  | 'pricing'
  | 'blog'
  | 'faqs'
  | 'settings';

interface AdminPanelViewProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigatePath: (path: string) => void;
  onContentChanged: () => void;
}

/* Vibrant Gradient Stat Banner Card (exact reference visual) */
const GradientStatCard: React.FC<{
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  gradient: string;
}> = ({ label, value, icon: Icon, gradient }) => (
  <div
    className={`relative overflow-hidden rounded-2xl px-5 py-4 text-white shadow-[0_10px_28px_rgba(15,23,42,0.12)] ${gradient}`}
  >
    {/* Subtle decorative curved overlay on the right */}
    <div className="pointer-events-none absolute -right-6 -top-8 w-28 h-28 rounded-full bg-black/10" />
    <div className="pointer-events-none absolute -right-10 -bottom-10 w-32 h-32 rounded-full bg-white/10" />
    <div className="relative z-10 flex items-center gap-3.5">
      <div className="w-11 h-11 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-medium text-white/90 truncate">{label}</div>
        <div className="text-2xl font-extrabold tracking-tight leading-tight mt-0.5">
          {value}
        </div>
      </div>
    </div>
  </div>
);

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  theme,
  onToggleTheme,
  onNavigatePath,
  onContentChanged,
}) => {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem('nexa_admin_token')
  );
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [selectedUserId, setSelectedUserId] = useState<string | null>('usr-101');
  const [globalSearch, setGlobalSearch] = useState('');
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Add User form (supports VIP Free Lifetime for family/friends + password + custom account limit)
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    plan: 'VIP Free Lifetime',
    accountsLimit: 30,
    status: 'Active',
  });
  const [userCustomLimit, setUserCustomLimit] = useState<string>('');
  const [userResetPassword, setUserResetPassword] = useState<string>('');

  // Editable Pricing, Blog (with Drafts, 1-click Publish & Banner Picker/Uploader), FAQs, Settings
  const [pricingDraft, setPricingDraft] = useState<AdminPlan[]>([]);
  const [blogFilter, setBlogFilter] = useState<'all' | 'draft' | 'published'>('all');
  const [newPost, setNewPost] = useState({
    title: '',
    seoTitle: '',
    tag: 'Guides',
    readTime: '6 min read',
    focusKeyword: '',
    metaDescription: '',
    bannerImage: '/blog/best-mt5-trade-copier-2027.webp',
    bannerAlt: '',
    status: 'draft' as 'draft' | 'published',
    excerpt: '',
    content: '',
  });
  const [editingBlogSlug, setEditingBlogSlug] = useState<string | null>(null);
  const [editBlogForm, setEditBlogForm] = useState<{
    title: string;
    seoTitle: string;
    newSlug: string;
    tag: string;
    readTime: string;
    focusKeyword: string;
    metaDescription: string;
    bannerImage: string;
    bannerAlt: string;
    excerpt: string;
    status: 'draft' | 'published';
  } | null>(null);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [savingBlogEdit, setSavingBlogEdit] = useState(false);
  const [pricingFaqsDraft, setPricingFaqsDraft] = useState<FaqItem[]>([]);
  const [generalFaqsDraft, setGeneralFaqsDraft] = useState<FaqItem[]>([]);
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const apiFetch = async (url: string, options: RequestInit = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    if (res.status === 401) {
      localStorage.removeItem('nexa_admin_token');
      setToken(null);
      throw new Error('Session expired');
    }
    return res.json();
  };

  const loadOverview = async (overrideToken?: string) => {
    const activeTok = overrideToken || token;
    if (!activeTok) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${activeTok}` },
      });
      if (res.status === 401) {
        localStorage.removeItem('nexa_admin_token');
        setToken(null);
        return;
      }
      const json: OverviewResponse = await res.json();
      setData(json);
      setPricingDraft(json.pricing || []);
      setPricingFaqsDraft(json.pricingFaqs || []);
      setGeneralFaqsDraft(json.generalFaqs || []);
      setSettingsDraft(json.settings || null);
    } catch {
      notify('Backend API unreachable — ensure `node server/index.mjs` is running on port 4000.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadOverview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setLoginError(json.error || 'Invalid credentials');
        return;
      }
      localStorage.setItem('nexa_admin_token', json.token);
      setToken(json.token);
      await loadOverview(json.token);
    } catch {
      setLoginError('Cannot connect to Backend API (port 4000).');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('nexa_admin_token');
    setToken(null);
    setData(null);
  };

  // CRUD handlers
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(newUser),
    });
    if (res && res.ok === false) {
      notify(res.error || 'Could not create user');
      return;
    }
    setNewUser({
      name: '',
      email: '',
      password: '',
      plan: 'VIP Free Lifetime',
      accountsLimit: 30,
      status: 'Active',
    });
    setShowAddUser(false);
    await loadOverview();
    notify('User created successfully!');
  };

  const handleUpdateUser = async (
    id: string,
    patch: Partial<AdminUser> & { password?: string }
  ) => {
    const res = await apiFetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (res && res.ok === false) {
      notify(res.error || 'Could not update user');
      return;
    }
    await loadOverview();
    notify(patch.plan === 'VIP Free Lifetime' ? 'Granted VIP Free Lifetime access!' : 'User updated');
  };

  const handleDeleteUser = async (id: string) => {
    await apiFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
    if (selectedUserId === id) setSelectedUserId(null);
    await loadOverview();
    notify('User removed');
  };

  const handleToggleAccount = async (acc: AdminAccount) => {
    await apiFetch(`/api/admin/accounts/${acc.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        enabled: !acc.enabled,
        status: !acc.enabled ? 'Connected' : 'Inactive',
      }),
    });
    await loadOverview();
    notify(`${acc.nickname} ${!acc.enabled ? 'connected' : 'paused'}`);
  };

  const handleDeleteAccount = async (id: string) => {
    await apiFetch(`/api/admin/accounts/${id}`, { method: 'DELETE' });
    await loadOverview();
    notify('Cloud account removed');
  };

  const handleSavePricing = async () => {
    await apiFetch('/api/admin/pricing', {
      method: 'PUT',
      body: JSON.stringify({ pricing: pricingDraft }),
    });
    await loadOverview();
    onContentChanged();
    notify('Pricing plans synced to live website');
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.title.trim()) return;
    const res = await apiFetch('/api/admin/blog', {
      method: 'POST',
      body: JSON.stringify(newPost),
    });
    const wasDraft = newPost.status === 'draft';
    setNewPost({
      title: '',
      seoTitle: '',
      tag: 'Guides',
      readTime: '6 min read',
      focusKeyword: '',
      metaDescription: '',
      bannerImage: '/blog/best-mt5-trade-copier-2027.webp',
      bannerAlt: '',
      status: 'draft',
      excerpt: '',
      content: '',
    });
    await loadOverview();
    onContentChanged();
    notify(
      wasDraft
        ? `Saved draft: "${res.post?.title || ''}"`
        : `Published live at /blog/${res.post?.slug || ''}`
    );
  };

  const openEditBlogModal = (post: BlogPost) => {
    setEditingBlogSlug(post.slug);
    setEditBlogForm({
      title: post.title || '',
      seoTitle: post.seoTitle || '',
      newSlug: post.slug || '',
      tag: post.tag || 'Guides',
      readTime: post.readTime || '8 min read',
      focusKeyword: post.focusKeyword || '',
      metaDescription: post.metaDescription || '',
      bannerImage: post.bannerImage || '/blog/best-mt5-trade-copier-2027.webp',
      bannerAlt: post.bannerAlt || post.title || '',
      excerpt: post.excerpt || '',
      status: post.status === 'draft' ? 'draft' : 'published',
    });
  };

  const handleSaveBlogEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlogSlug || !editBlogForm) return;
    setSavingBlogEdit(true);
    try {
      const res = await apiFetch(`/api/admin/blog/${encodeURIComponent(editingBlogSlug)}`, {
        method: 'PATCH',
        body: JSON.stringify(editBlogForm),
      });
      if (!res?.ok) {
        notify(res?.error || 'Could not update blog post.');
        return;
      }
      setEditingBlogSlug(null);
      setEditBlogForm(null);
      await loadOverview();
      onContentChanged();
      notify(
        editBlogForm.status === 'published'
          ? `Saved & Live at /blog/${res.post?.slug || editingBlogSlug}!`
          : 'Draft updated (including banner & SEO metadata)!'
      );
    } finally {
      setSavingBlogEdit(false);
    }
  };

  const handleToggleBlogStatus = async (post: BlogPost) => {
    const nextStatus = post.status === 'draft' ? 'published' : 'draft';
    const res = await apiFetch(`/api/admin/blog/${encodeURIComponent(post.slug)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res?.ok) {
      notify(res?.error || 'Failed to update post status');
      return;
    }
    await loadOverview();
    onContentChanged();
    notify(
      nextStatus === 'published'
        ? `Published LIVE at /blog/${post.slug} + Sitemap & IndexNow updated!`
        : `Moved "${post.title}" back to Drafts`
    );
  };

  const handleBannerFileUpload = async (
    file: File | undefined,
    target: 'edit' | 'new'
  ) => {
    if (!file) return;
    setUploadingBanner(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('File read error'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch('/api/admin/blog/upload-banner', {
        method: 'POST',
        body: JSON.stringify({
          name: file.name.replace(/\.[^.]+$/, ''),
          dataUrl,
        }),
      });
      if (!res?.ok || !res.bannerUrl) {
        notify(res?.error || 'Banner upload failed');
        return;
      }
      if (target === 'edit' && editBlogForm) {
        setEditBlogForm({ ...editBlogForm, bannerImage: res.bannerUrl });
      } else {
        setNewPost({ ...newPost, bannerImage: res.bannerUrl });
      }
      notify('Custom blog banner uploaded & applied!');
    } catch {
      notify('Could not upload banner image.');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleDeletePost = async (slug: string) => {
    await apiFetch(`/api/admin/blog/${encodeURIComponent(slug)}`, { method: 'DELETE' });
    await loadOverview();
    onContentChanged();
    notify('Blog post deleted');
  };

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [sendingReplyId, setSendingReplyId] = useState<string | null>(null);
  const [newAdminForm, setNewAdminForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Admin' as AdminTeamMember['role'],
  });
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [resetAdminId, setResetAdminId] = useState<string | null>(null);
  const [resetAdminPassword, setResetAdminPassword] = useState('');

  const handleUpdateAdmin = async (
    id: string,
    patch: { role?: AdminTeamMember['role']; password?: string }
  ) => {
    const res = await apiFetch(`/api/admin/admins/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (!res?.ok) {
      notify(res?.error || 'Could not update admin');
      return;
    }
    setResetAdminId(null);
    setResetAdminPassword('');
    await loadOverview();
    notify(patch.password ? 'Admin password updated!' : 'Admin role updated!');
  };

  const handleCreateAdmin = async () => {
    if (!newAdminForm.email.trim() || newAdminForm.password.length < 6) {
      notify('Enter a valid email and password (min 6 characters)');
      return;
    }
    setCreatingAdmin(true);
    try {
      const res = await apiFetch('/api/admin/admins', {
        method: 'POST',
        body: JSON.stringify(newAdminForm),
      });
      if (!res?.ok) {
        notify(res?.error || 'Could not create admin');
        return;
      }
      setNewAdminForm({ name: '', email: '', password: '', role: 'Admin' });
      await loadOverview();
      notify(res.message || 'New admin created!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create admin');
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleDeleteAdmin = async (id: string) => {
    await apiFetch(`/api/admin/admins/${id}`, { method: 'DELETE' });
    await loadOverview();
    notify('Admin account removed');
  };

  const handleUpdateInquiry = async (id: string, status: AdminInquiry['status']) => {
    await apiFetch(`/api/admin/inquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadOverview();
    notify(`Inquiry marked ${status}`);
  };

  const handleDeleteInquiry = async (id: string) => {
    await apiFetch(`/api/admin/inquiries/${id}`, { method: 'DELETE' });
    await loadOverview();
    notify('Inquiry deleted');
  };

  const handleSendInquiryReply = async (id: string) => {
    const message = (replyDrafts[id] || '').trim();
    if (!message) return;
    setSendingReplyId(id);
    try {
      const res = await apiFetch(`/api/admin/inquiries/${id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ message }),
      });
      if (!res?.ok) {
        notify(res?.error || 'Failed to send email reply');
        return;
      }
      setReplyDrafts((prev) => ({ ...prev, [id]: '' }));
      setOpenReplyId(null);
      await loadOverview();
      notify(res.message || 'Reply sent via email!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to send email reply');
    } finally {
      setSendingReplyId(null);
    }
  };

  const handleSaveFaqs = async () => {
    await apiFetch('/api/admin/faqs', {
      method: 'PUT',
      body: JSON.stringify({
        pricingFaqs: pricingFaqsDraft,
        generalFaqs: generalFaqsDraft,
      }),
    });
    await loadOverview();
    onContentChanged();
    notify('FAQs synced to live website');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    await apiFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settingsDraft),
    });
    await loadOverview();
    onContentChanged();
    notify('Site settings saved');
  };

  // =====================================================================
  // ADMIN LOGIN SCREEN
  // =====================================================================
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#080D0F] text-white px-4 py-12">
        <div className="w-full max-w-md rounded-3xl bg-[#0C1017] border border-white/10 p-8 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <BrandLogo forceLightText size="md" />
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              ADMIN
            </span>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight">NexaCopier Admin Login</h1>
          <p className="mt-1 text-sm text-slate-400">
            Sign in to manage users, cloud accounts, billing, blog posts, and inquiries.
          </p>

          {loginError && (
            <div className="mt-4 rounded-xl bg-rose-500/20 border border-rose-400/30 px-4 py-2.5 text-xs text-rose-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                required
                placeholder="Enter admin email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full rounded-xl bg-[#07090F] border border-[#181B24] focus:border-[#10B981] focus:outline-none px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full rounded-xl bg-[#07090F] border border-[#181B24] focus:border-[#10B981] focus:outline-none px-4 py-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="cursor-pointer w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_0_24px_rgba(16,185,129,0.35)] transition disabled:opacity-60"
            >
              <Lock className="w-4 h-4" />
              <span>{loading ? 'Signing In...' : 'Sign In to Admin Panel'}</span>
            </button>
          </form>

          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => onNavigatePath('/')}
              className="cursor-pointer text-xs text-emerald-400 hover:underline"
            >
              ← Return to NexaCopier.com
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Grouped Sidebar Structure (exact 4-group layout matching reference screenshot)
  const sidebarGroups: {
    heading?: string;
    items: {
      id: AdminTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
    }[];
  }[] = [
    {
      items: [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }],
    },
    {
      heading: 'MANAGEMENT',
      items: [
        { id: 'reports', label: 'Reports', icon: Flag },
        { id: 'suspended', label: 'Suspended', icon: ShieldAlert },
        { id: 'users', label: 'Users', icon: Users },
        {
          id: 'admins',
          label: 'Admins',
          icon: ShieldCheck,
          badge: data?.admins?.length || 0,
        },
      ],
    },
    {
      heading: 'ACTIVITY',
      items: [
        { id: 'accounts', label: 'Cloud accounts', icon: Server },
        { id: 'inquiries', label: 'Messages', icon: Inbox, badge: data?.stats.newInquiries },
        { id: 'audit', label: 'Audit log', icon: Activity },
      ],
    },
    {
      heading: 'BILLING',
      items: [
        { id: 'subscriptions', label: 'Subscriptions', icon: Receipt },
        { id: 'payments', label: 'Payments', icon: DollarSign },
        { id: 'pricing', label: 'Plans & pricing', icon: CreditCard },
      ],
    },
    {
      heading: 'CONTENT',
      items: [
        { id: 'blog', label: 'Blog posts', icon: FileText },
        { id: 'faqs', label: 'FAQ', icon: HelpCircle },
        { id: 'settings', label: 'Settings', icon: Settings },
      ],
    },
  ];

  const selectedUser = data?.users.find((u) => u.id === selectedUserId) || null;
  const userAccounts = selectedUser
    ? (data?.accounts || []).filter((a) => a.ownerEmail === selectedUser.email)
    : [];

  const tabTitles: Record<AdminTab, string> = {
    overview: 'Overview',
    reports: 'Reports',
    suspended: 'Suspended',
    users: 'Users',
    admins: 'Admins',
    accounts: 'Cloud accounts',
    inquiries: 'Messages',
    audit: 'Audit log',
    subscriptions: 'Subscriptions',
    payments: 'Payments',
    pricing: 'Plans & pricing',
    blog: 'Blog posts',
    faqs: 'FAQ',
    settings: 'Settings',
  };

  const filteredUsers = (data?.users || []).filter(
    (u) =>
      !globalSearch ||
      u.name.toLowerCase().includes(globalSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(globalSearch.toLowerCase()) ||
      u.plan.toLowerCase().includes(globalSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#080D0F] text-slate-900 dark:text-slate-100 transition-colors">
      {/* =================================================================
          NEXACOPIER OBSIDIAN & EMERALD LEFT SIDEBAR
         ================================================================= */}
      <aside className="hidden sm:flex flex-col w-[220px] xl:w-[240px] shrink-0 bg-gradient-to-b from-[#080D0F] via-[#0B1316] to-[#070B0D] text-white border-r border-emerald-500/15 sticky top-0 h-screen select-none shadow-xl z-30">
        {/* Top Brand Row */}
        <div className="h-16 px-5 flex items-center border-b border-white/8">
          <button
            type="button"
            onClick={() => onNavigatePath('/')}
            className="cursor-pointer focus:outline-none"
          >
            <BrandLogo forceLightText size="sm" />
          </button>
        </div>

        {/* Centered Admin Avatar Profile Block */}
        <div className="px-5 py-6 flex flex-col items-center text-center border-b border-white/8">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#34D399] via-[#10B981] to-[#0D9488] ring-4 ring-emerald-500/20 flex items-center justify-center text-2xl font-extrabold text-slate-950 shadow-[0_0_25px_rgba(16,185,129,0.35)]">
            A
          </div>
          <div className="mt-3 text-sm font-bold text-white">Admin</div>
          <div className="text-[11px] text-emerald-400/80 font-medium">Super Admin</div>

          {/* 3 Compact Action Buttons under Avatar */}
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigatePath('/')}
              title="Open Live Website"
              className="cursor-pointer w-8 h-8 rounded-lg bg-white/6 hover:bg-emerald-500/20 hover:text-emerald-300 flex items-center justify-center text-slate-300 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedUserId(null);
                setActiveTab('settings');
              }}
              title="Site Settings"
              className="cursor-pointer w-8 h-8 rounded-lg bg-white/6 hover:bg-emerald-500/20 hover:text-emerald-300 flex items-center justify-center text-slate-300 transition"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="cursor-pointer w-8 h-8 rounded-lg bg-white/6 hover:bg-rose-500/25 hover:text-rose-300 flex items-center justify-center text-slate-300 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {sidebarGroups.map((group, gi) => (
            <div key={gi}>
              {group.heading && (
                <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  {group.heading}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        if (item.id !== 'users') setSelectedUserId(null);
                      }}
                      className={`cursor-pointer w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition relative ${
                        isActive
                          ? 'bg-emerald-500/14 text-emerald-300 font-semibold border border-emerald-500/25'
                          : 'text-slate-400 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#10B981]" />
                      )}
                      <span className="flex items-center gap-3">
                        <item.icon className="w-4 h-4 opacity-90" />
                        <span>{item.label}</span>
                      </span>
                      {typeof item.badge === 'number' && item.badge > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-slate-950">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* =================================================================
          MAIN CONTENT AREA (NexaCopier Light / Obsidian Dark Canvas)
         ================================================================= */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-[#0C1017]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-white/8 px-4 sm:px-7 flex items-center justify-between gap-4">
          {/* Left Breadcrumb */}
          <div className="flex items-center gap-2.5 text-sm">
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'users' && selectedUserId) {
                  setSelectedUserId(null);
                } else {
                  setActiveTab('overview');
                }
              }}
              className="cursor-pointer w-7 h-7 rounded-lg border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-500 hover:text-emerald-500 hover:border-emerald-500/40 transition"
              title="Back"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-slate-400 font-medium">Admin</span>
            <span className="text-slate-300 dark:text-slate-600">/</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {tabTitles[activeTab]}
            </span>
          </div>

          {/* Right Controls: Search + Bell + Moon + Email + Avatar */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <div className="relative hidden md:block">
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search..."
                className="w-56 lg:w-64 rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 pl-3.5 pr-9 py-2 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 transition"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className="cursor-pointer relative w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {(data?.stats.newInquiries || 0) > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle Light/Dark Mode"
              className="cursor-pointer w-9 h-9 rounded-xl flex items-center justify-center text-base text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>

            <span className="hidden sm:inline text-xs font-medium text-slate-600 dark:text-slate-300">
              {data?.settings.adminEmail || 'admin@nexacopier.com'}
            </span>

            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#34D399] to-[#10B981] text-slate-950 font-extrabold text-xs flex items-center justify-center shadow-sm">
              A
            </div>
          </div>
        </header>

        {/* Mobile Tab Strip (only on <640px phones) */}
        <div className="sm:hidden flex items-center gap-1.5 overflow-x-auto px-4 py-2.5 bg-white dark:bg-[#0C1017] border-b border-slate-200 dark:border-white/8">
          {sidebarGroups.flatMap((g) => g.items).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (item.id !== 'users') setSelectedUserId(null);
              }}
              className={`cursor-pointer shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                activeTab === item.id
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Toast */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-[#0C1017] text-white text-xs font-bold shadow-2xl border border-emerald-500/40">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* Main Workspace Container */}
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-7 py-6 space-y-6">
          {/* ===============================================================
              USER DETAIL VIEW (Exact PeerPing Reference Match!)
             =============================================================== */}
          {activeTab === 'users' && selectedUser && data && (
            <div className="space-y-6">
              {/* Top User Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <button
                    type="button"
                    onClick={() => setSelectedUserId(null)}
                    className="cursor-pointer text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline mb-1 inline-flex items-center gap-1"
                  >
                    ‹ Users
                  </button>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      {selectedUser.email}
                    </h1>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        selectedUser.status === 'Active'
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : selectedUser.status === 'Trial'
                          ? 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300'
                          : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {selectedUser.status}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-pink-100 dark:bg-pink-500/20 text-pink-700 dark:text-pink-300">
                      {selectedUser.plan}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('accounts')}
                  className="cursor-pointer self-start sm:self-auto px-4 py-2 rounded-xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs hover:border-emerald-500/50 transition"
                >
                  Cloud node history
                </button>
              </div>

              {/* 4 Vibrant Gradient Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <GradientStatCard
                  label="Master accounts"
                  value={userAccounts.filter((a) => a.role === 'Master').length}
                  icon={Flag}
                  gradient="bg-gradient-to-r from-[#FA8464] via-[#F26457] to-[#E53E51]"
                />
                <GradientStatCard
                  label="Slave accounts"
                  value={userAccounts.filter((a) => a.role === 'Slave').length}
                  icon={Layers}
                  gradient="bg-gradient-to-r from-[#38B6FF] via-[#2B8EF3] to-[#2364E6]"
                />
                <GradientStatCard
                  label="Slots used"
                  value={`${selectedUser.accountsUsed} / ${selectedUser.accountsLimit}`}
                  icon={ShieldAlert}
                  gradient="bg-gradient-to-r from-[#D97BFF] via-[#A855F7] to-[#7E22CE]"
                />
                <GradientStatCard
                  label="Monthly MRR"
                  value={`$${selectedUser.mrr}`}
                  icon={DollarSign}
                  gradient="bg-gradient-to-r from-[#52DF93] via-[#26C07B] to-[#0D9468]"
                />
              </div>

              {/* 12-Col Body: Left Account + Subscriptions + Nodes | Right Manage */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-8 space-y-5">
                  {/* Account Info Card */}
                  <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white mb-5">
                      Account
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-y-5 gap-x-6 text-xs">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          User ID
                        </div>
                        <div className="mt-1 font-mono font-semibold text-slate-800 dark:text-slate-200">
                          {selectedUser.id}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Full Name
                        </div>
                        <div className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                          {selectedUser.name}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Joined
                        </div>
                        <div className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                          {selectedUser.joinedAt}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Billing Cycle
                        </div>
                        <div className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                          {selectedUser.billing}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Cloud Cluster
                        </div>
                        <div className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                          Equinix LD4 (11ms)
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Language
                        </div>
                        <div className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                          EN
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Subscriptions Card with Vibrant Blue Gradient Header Bar */}
                  <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
                      Subscriptions
                    </h2>
                    <div className="overflow-x-auto">
                      <div className="min-w-[460px]">
                        <div className="grid grid-cols-4 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white text-xs font-bold">
                          <span>Plan</span>
                          <span>Status</span>
                          <span>Billing</span>
                          <span>Started</span>
                        </div>
                        <div className="grid grid-cols-4 items-center px-4 py-3.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {selectedUser.plan}
                          </span>
                          <span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                              {selectedUser.status}
                            </span>
                          </span>
                          <span>{selectedUser.billing}</span>
                          <span>{selectedUser.joinedAt}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Connected Trading Nodes / Payments Card */}
                  <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                      Connected Cloud Accounts
                    </h2>
                    {userAccounts.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No trading accounts connected yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-white/8 text-xs">
                        {userAccounts.map((acc) => (
                          <div
                            key={acc.id}
                            className="py-3 flex items-center justify-between gap-3"
                          >
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white">
                                {acc.nickname}
                              </span>
                              <span className="ml-2 text-slate-500">
                                {acc.role} • {acc.platform} ({acc.loginId})
                              </span>
                            </div>
                            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                              ${acc.equity.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right 4 Cols: Manage Card */}
                <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)] space-y-5">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">Manage</h2>

                  {selectedUser.plan !== 'VIP Free Lifetime' ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateUser(selectedUser.id, {
                          plan: 'VIP Free Lifetime',
                          status: 'Active',
                          accountsLimit: Math.max(selectedUser.accountsLimit || 10, 30),
                        })
                      }
                      className="cursor-pointer w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs shadow-sm transition"
                    >
                      🎁 Grant Free VIP Lifetime ($0/mo)
                    </button>
                  ) : (
                    <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/30 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      ✓ Active on VIP Free Lifetime ($0/mo • No Subscription Needed)
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Subscription Plan / Role
                    </label>
                    <select
                      value={selectedUser.plan}
                      onChange={(e) =>
                        handleUpdateUser(selectedUser.id, { plan: e.target.value })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/12 px-3.5 py-2.5 text-xs font-semibold"
                    >
                      <option value="VIP Free Lifetime">VIP Free Lifetime ($0 — Family / VIP)</option>
                      <option value="Starter">Starter ($19/mo)</option>
                      <option value="Pro Trader">Pro Trader ($49/mo)</option>
                      <option value="Prop Firm Scale">Prop Firm Scale ($99/mo)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Max Cloud Accounts Limit (Current: {selectedUser.accountsLimit})
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={200}
                        placeholder={String(selectedUser.accountsLimit)}
                        value={userCustomLimit}
                        onChange={(e) => setUserCustomLimit(e.target.value)}
                        className="flex-1 rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/12 px-3.5 py-2 text-xs font-mono"
                      />
                      <button
                        type="button"
                        disabled={!userCustomLimit || Number(userCustomLimit) < 1}
                        onClick={() => {
                          handleUpdateUser(selectedUser.id, {
                            accountsLimit: Number(userCustomLimit),
                          });
                          setUserCustomLimit('');
                        }}
                        className="cursor-pointer px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs disabled:opacity-50"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Set / Reset User Password
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        placeholder="New password (min 6 chars)"
                        value={userResetPassword}
                        onChange={(e) => setUserResetPassword(e.target.value)}
                        className="flex-1 rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/12 px-3.5 py-2 text-xs"
                      />
                      <button
                        type="button"
                        disabled={userResetPassword.length < 6}
                        onClick={() => {
                          handleUpdateUser(selectedUser.id, { password: userResetPassword });
                          setUserResetPassword('');
                        }}
                        className="cursor-pointer px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white/10 hover:bg-emerald-600 text-white font-bold text-xs disabled:opacity-50 transition"
                      >
                        Update
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      Account status
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedUser.status !== 'Suspended' ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateUser(selectedUser.id, { status: 'Suspended' })
                          }
                          className="cursor-pointer px-4 py-2 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white font-bold text-xs shadow-sm transition"
                        >
                          Suspend account
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateUser(selectedUser.id, { status: 'Active' })
                          }
                          className="cursor-pointer px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-sm transition"
                        >
                          Activate account
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(selectedUser.id)}
                        className="cursor-pointer px-3.5 py-2 rounded-full border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-500 hover:border-rose-400 transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              OVERVIEW TAB
             =============================================================== */}
          {activeTab === 'overview' && data && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <GradientStatCard
                  label="New inquiries"
                  value={data.stats.newInquiries}
                  icon={Inbox}
                  gradient="bg-gradient-to-r from-[#FA8464] via-[#F26457] to-[#E53E51]"
                />
                <GradientStatCard
                  label="Connected nodes"
                  value={`${data.stats.connectedAccounts} / ${data.stats.totalAccounts}`}
                  icon={Server}
                  gradient="bg-gradient-to-r from-[#38B6FF] via-[#2B8EF3] to-[#2364E6]"
                />
                <GradientStatCard
                  label="Registered users"
                  value={data.stats.totalUsers}
                  icon={Users}
                  gradient="bg-gradient-to-r from-[#D97BFF] via-[#A855F7] to-[#7E22CE]"
                />
                <GradientStatCard
                  label="Estimated MRR"
                  value={`$${data.stats.totalMrr}`}
                  icon={DollarSign}
                  gradient="bg-gradient-to-r from-[#52DF93] via-[#26C07B] to-[#0D9468]"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold">Recent Users</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUserId(null);
                        setActiveTab('users');
                      }}
                      className="cursor-pointer text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="grid grid-cols-4 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white text-xs font-bold mb-1">
                    <span>Email</span>
                    <span>Plan</span>
                    <span>Status</span>
                    <span className="text-right">MRR</span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-white/8">
                    {data.users.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setSelectedUserId(u.id);
                          setActiveTab('users');
                        }}
                        className="cursor-pointer w-full grid grid-cols-4 items-center px-4 py-3 text-left text-xs hover:bg-slate-50 dark:hover:bg-white/[0.03] transition"
                      >
                        <span className="font-semibold truncate pr-2">{u.email}</span>
                        <span>{u.plan}</span>
                        <span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                            {u.status}
                          </span>
                        </span>
                        <span className="text-right font-mono font-bold">${u.mrr}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)] space-y-3">
                  <h2 className="text-base font-bold">Recent Inquiries</h2>
                  {data.inquiries.slice(0, 3).map((inq) => (
                    <div
                      key={inq.id}
                      onClick={() => setActiveTab('inquiries')}
                      className="cursor-pointer rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200/70 dark:border-white/8 p-3.5 hover:border-emerald-500/50 transition"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold">{inq.name}</span>
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          {inq.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {inq.message}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              USERS LIST TAB (when no individual user is selected)
             =============================================================== */}
          {activeTab === 'users' && !selectedUser && data && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight">Users</h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Add paid subscribers or create Free VIP Lifetime accounts ($0/mo) for family &amp; friends.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddUser((v) => !v)}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white font-bold text-xs shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Free / Paid User</span>
                </button>
              </div>

              {showAddUser && (
                <form
                  onSubmit={handleCreateUser}
                  className="rounded-2xl bg-white dark:bg-[#0C1017] border border-emerald-500/45 p-5 space-y-3 shadow-sm"
                >
                  <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                    + Add User (Choose &quot;VIP Free Lifetime&quot; for 100% Free Family / Friend Access)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Full Name (e.g. Family Member)"
                      value={newUser.name}
                      onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                      className="rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2.5 text-xs"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Email Address"
                      value={newUser.email}
                      onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                      className="rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2.5 text-xs"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="Login Password (min 6 chars)"
                      value={newUser.password}
                      onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                      className="rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2.5 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={newUser.plan}
                      onChange={(e) => {
                        const plan = e.target.value;
                        const defaultSlots =
                          plan === 'Starter' ? 2 : plan === 'Pro Trader' ? 10 : 30;
                        setNewUser({ ...newUser, plan, accountsLimit: defaultSlots });
                      }}
                      className="rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2.5 text-xs font-semibold"
                    >
                      <option value="VIP Free Lifetime">VIP Free Lifetime ($0 — Free Forever)</option>
                      <option value="Starter">Starter ($19/mo)</option>
                      <option value="Pro Trader">Pro Trader ($49/mo)</option>
                      <option value="Prop Firm Scale">Prop Firm Scale ($99/mo)</option>
                    </select>
                    <div className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs">
                      <span className="text-slate-400 shrink-0">Account Limit:</span>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={newUser.accountsLimit}
                        onChange={(e) =>
                          setNewUser({
                            ...newUser,
                            accountsLimit: Math.max(1, Number(e.target.value) || 2),
                          })
                        }
                        className="w-full bg-transparent font-mono font-bold focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="cursor-pointer rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white font-bold text-xs px-4 py-2.5"
                    >
                      Create User Account
                    </button>
                  </div>
                </form>
              )}

              <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)] overflow-x-auto">
                <div className="min-w-[640px]">
                  <div className="grid grid-cols-6 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white text-xs font-bold mb-1">
                    <span className="col-span-2">User</span>
                    <span>Plan</span>
                    <span>Slots</span>
                    <span>Status</span>
                    <span className="text-right">Action</span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-white/8">
                    {filteredUsers.map((u) => (
                      <div
                        key={u.id}
                        className="grid grid-cols-6 items-center px-4 py-3.5 text-xs hover:bg-slate-50 dark:hover:bg-white/[0.02]"
                      >
                        <div className="col-span-2 pr-3">
                          <button
                            type="button"
                            onClick={() => setSelectedUserId(u.id)}
                            className="cursor-pointer text-left font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400"
                          >
                            {u.email}
                          </button>
                          <div className="text-[11px] text-slate-400">{u.name}</div>
                        </div>
                        <span className="font-semibold">
                          {u.plan === 'VIP Free Lifetime' ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                              🎁 VIP Free
                            </span>
                          ) : (
                            u.plan
                          )}
                        </span>
                        <span className="font-mono">
                          {u.accountsUsed}/{u.accountsLimit}
                        </span>
                        <span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              u.status === 'Active'
                                ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : u.status === 'Trial'
                                ? 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300'
                                : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {u.status}
                          </span>
                        </span>
                        <div className="text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedUserId(u.id)}
                            className="cursor-pointer px-3 py-1 rounded-lg bg-slate-100 dark:bg-white/8 hover:bg-emerald-500 hover:text-slate-950 font-semibold transition"
                          >
                            Manage
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              CLOUD ACCOUNTS TAB
             =============================================================== */}
          {activeTab === 'accounts' && data && (
            <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)] overflow-x-auto">
              <h2 className="text-base font-bold mb-4">Connected Cloud Accounts</h2>
              <div className="min-w-[680px]">
                <div className="grid grid-cols-6 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white text-xs font-bold mb-1">
                  <span className="col-span-2">Account</span>
                  <span>Owner</span>
                  <span>Platform</span>
                  <span>Equity</span>
                  <span className="text-right">Control</span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-white/8">
                  {data.accounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="grid grid-cols-6 items-center px-4 py-3.5 text-xs"
                    >
                      <div className="col-span-2">
                        <div className="font-bold">{acc.nickname}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {acc.loginId} • {acc.brokerServer}
                        </div>
                      </div>
                      <span className="text-slate-500 truncate pr-2">{acc.ownerEmail}</span>
                      <span className="font-semibold">
                        {acc.role} • {acc.platform}
                      </span>
                      <span className="font-mono font-bold">
                        ${acc.equity.toLocaleString()}
                      </span>
                      <div className="text-right flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleAccount(acc)}
                          className={`cursor-pointer px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            acc.enabled
                              ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {acc.enabled ? 'Connected' : 'Paused'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAccount(acc.id)}
                          className="cursor-pointer p-1 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              REPORTS / SUSPENDED / AUDIT LOG / PAYMENTS TABS
             =============================================================== */}
          {activeTab === 'reports' && data && (
            <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)] space-y-4">
              <h2 className="text-base font-bold">Execution &amp; System Reports</h2>
              <div className="grid grid-cols-4 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white text-xs font-bold">
                <span>Report</span>
                <span>Cluster</span>
                <span>Latency</span>
                <span className="text-right">Status</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-white/8 text-xs">
                {[
                  { name: 'LD4 Trade Copy Health', cluster: 'Equinix LD4', latency: '9ms', status: 'Healthy' },
                  { name: 'NY4 Futures Routing', cluster: 'Equinix NY4', latency: '11ms', status: 'Healthy' },
                  { name: 'TradingView Webhook Bridge', cluster: 'Global Edge', latency: '13ms', status: 'Healthy' },
                ].map((r) => (
                  <div key={r.name} className="grid grid-cols-4 items-center px-4 py-3.5">
                    <span className="font-semibold">{r.name}</span>
                    <span className="text-slate-500">{r.cluster}</span>
                    <span className="font-mono text-emerald-500">{r.latency}</span>
                    <span className="text-right">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                        {r.status}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'suspended' && data && (
            <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)] space-y-4">
              <h2 className="text-base font-bold">Suspended Accounts</h2>
              {data.users.filter((u) => u.status === 'Suspended').length === 0 ? (
                <p className="text-xs text-slate-400">No suspended accounts.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-white/8 text-xs">
                  {data.users
                    .filter((u) => u.status === 'Suspended')
                    .map((u) => (
                      <div key={u.id} className="py-3.5 flex items-center justify-between">
                        <div>
                          <div className="font-bold">{u.email}</div>
                          <div className="text-slate-400">{u.name} • {u.plan}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleUpdateUser(u.id, { status: 'Active' })}
                          className="cursor-pointer px-3.5 py-1.5 rounded-full bg-emerald-500 text-white font-bold text-xs"
                        >
                          Restore account
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'audit' && data && (
            <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)] space-y-4">
              <h2 className="text-base font-bold">Admin &amp; Cloud Audit Log</h2>
              <div className="divide-y divide-slate-100 dark:divide-white/8 text-xs">
                {[
                  { time: 'Today 17:58', actor: 'admin@nexacopier.com', event: 'Signed in to Backend Admin Panel' },
                  { time: 'Today 16:40', actor: 'Cloud Engine', event: 'Synced 4 trading accounts across LD4 & NY4 clusters' },
                  { time: 'Today 14:32', actor: 'MT5-88294102', event: 'Replicated BUY 2.00 XAUUSD to 2 active slaves in 10ms' },
                  { time: 'Yesterday', actor: 'admin@nexacopier.com', event: 'Updated Pricing Plans & FAQ entries' },
                ].map((log, i) => (
                  <div key={i} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{log.event}</span>
                      <span className="ml-2 text-slate-400">by {log.actor}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">{log.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'payments' && data && (
            <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)] overflow-x-auto">
              <h2 className="text-base font-bold mb-4">Payments &amp; Invoices</h2>
              <div className="min-w-[560px]">
                <div className="grid grid-cols-5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white text-xs font-bold mb-1">
                  <span>Invoice</span>
                  <span>Customer</span>
                  <span>Plan</span>
                  <span>Date</span>
                  <span className="text-right">Amount</span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-white/8 text-xs">
                  {data.users
                    .filter((u) => u.mrr > 0)
                    .map((u, idx) => (
                      <div key={u.id} className="grid grid-cols-5 items-center px-4 py-3.5">
                        <span className="font-mono text-slate-500">INV-2026-0{idx + 1}</span>
                        <span className="font-semibold truncate pr-2">{u.email}</span>
                        <span>{u.plan}</span>
                        <span className="text-slate-500">{u.joinedAt}</span>
                        <span className="text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          ${u.mrr}.00
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              SUBSCRIPTIONS TAB
             =============================================================== */}
          {activeTab === 'subscriptions' && data && (
            <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)] overflow-x-auto">
              <h2 className="text-base font-bold mb-4">All Active Subscriptions</h2>
              <div className="min-w-[600px]">
                <div className="grid grid-cols-5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white text-xs font-bold mb-1">
                  <span>Customer</span>
                  <span>Plan</span>
                  <span>Status</span>
                  <span>Billing</span>
                  <span className="text-right">MRR</span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-white/8">
                  {data.users.map((u) => (
                    <div
                      key={u.id}
                      className="grid grid-cols-5 items-center px-4 py-3.5 text-xs"
                    >
                      <span className="font-semibold truncate pr-2">{u.email}</span>
                      <span className="font-bold">{u.plan}</span>
                      <span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                          {u.status}
                        </span>
                      </span>
                      <span>{u.billing}</span>
                      <span className="text-right font-mono font-bold">${u.mrr}/mo</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              PLANS & PRICING EDITOR
             =============================================================== */}
          {activeTab === 'pricing' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-extrabold">Plans &amp; Pricing Editor</h1>
                <button
                  type="button"
                  onClick={handleSavePricing}
                  className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white font-bold text-xs shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  <span>Save to Live Site</span>
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {pricingDraft.map((plan, idx) => (
                  <div
                    key={plan.id}
                    className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-5 shadow-sm space-y-3"
                  >
                    <input
                      type="text"
                      value={plan.name}
                      onChange={(e) => {
                        const copy = [...pricingDraft];
                        copy[idx] = { ...plan, name: e.target.value };
                        setPricingDraft(copy);
                      }}
                      className="w-full font-bold text-base rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-2"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] text-slate-400 font-semibold">
                          Monthly ($)
                        </label>
                        <input
                          type="number"
                          value={plan.monthlyPrice}
                          onChange={(e) => {
                            const copy = [...pricingDraft];
                            copy[idx] = { ...plan, monthlyPrice: Number(e.target.value) };
                            setPricingDraft(copy);
                          }}
                          className="w-full mt-1 font-mono font-bold rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 font-semibold">
                          Annual ($/mo)
                        </label>
                        <input
                          type="number"
                          value={plan.annualPrice}
                          onChange={(e) => {
                            const copy = [...pricingDraft];
                            copy[idx] = { ...plan, annualPrice: Number(e.target.value) };
                            setPricingDraft(copy);
                          }}
                          className="w-full mt-1 font-mono font-bold rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <input
                      type="text"
                      value={plan.accounts}
                      onChange={(e) => {
                        const copy = [...pricingDraft];
                        copy[idx] = { ...plan, accounts: e.target.value };
                        setPricingDraft(copy);
                      }}
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={5}
                      value={plan.features.join('\n')}
                      onChange={(e) => {
                        const copy = [...pricingDraft];
                        copy[idx] = {
                          ...plan,
                          features: e.target.value.split('\n').filter(Boolean),
                        };
                        setPricingDraft(copy);
                      }}
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-2 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===============================================================
              BLOG CMS
             =============================================================== */}
          {activeTab === 'blog' && data && (() => {
            const allPosts = data.blog || [];
            const draftCount = allPosts.filter((p) => p.status === 'draft').length;
            const publishedCount = allPosts.filter((p) => p.status !== 'draft').length;
            const visiblePosts = allPosts.filter((p) => {
              if (blogFilter === 'draft') return p.status === 'draft';
              if (blogFilter === 'published') return p.status !== 'draft';
              return true;
            });

            return (
              <div className="space-y-6">
                {/* Top Summary & Filter Bar */}
                <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-lg font-extrabold">SEO Blog CMS &amp; Daily Draft Queue</h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Drafts stay private until you click <strong>Publish Now</strong>. Publishing automatically updates <code>/blog</code>, <code>sitemap.xml</code>, Schema.org FAQ JSON-LD, and pings IndexNow.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-[#080D0F] p-1">
                    {(
                      [
                        { id: 'all', label: `All (${allPosts.length})` },
                        { id: 'draft', label: `Drafts (${draftCount})` },
                        { id: 'published', label: `Published (${publishedCount})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setBlogFilter(tab.id)}
                        className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                          blogFilter === tab.id
                            ? 'bg-emerald-500 text-slate-950 shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Create New Draft or Immediate Post */}
                  <form
                    onSubmit={handlePublishPost}
                    className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-5 shadow-sm space-y-3.5"
                  >
                    <h2 className="text-sm font-extrabold">Create New Blog Article</h2>
                    <input
                      type="text"
                      required
                      placeholder="Article H1 Title"
                      value={newPost.title}
                      onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs font-semibold"
                    />
                    <input
                      type="text"
                      placeholder="SEO Title Tag (Optional)"
                      value={newPost.seoTitle}
                      onChange={(e) => setNewPost({ ...newPost, seoTitle: e.target.value })}
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Category Tag"
                        value={newPost.tag}
                        onChange={(e) => setNewPost({ ...newPost, tag: e.target.value })}
                        className="rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Read Time"
                        value={newPost.readTime}
                        onChange={(e) => setNewPost({ ...newPost, readTime: e.target.value })}
                        className="rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-2 text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Primary Focus Keyword (e.g. MT5 trade copier)"
                      value={newPost.focusKeyword}
                      onChange={(e) => setNewPost({ ...newPost, focusKeyword: e.target.value })}
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs"
                    />

                    {/* Banner Selector & Upload for New Post */}
                    <div className="space-y-2 rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 p-3">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <ImageIcon className="w-3.5 h-3.5 text-emerald-500" />
                          Banner Image
                        </span>
                        <label className="cursor-pointer inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline">
                          <Upload className="w-3 h-3" />
                          <span>{uploadingBanner ? 'Uploading...' : 'Upload File'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => handleBannerFileUpload(e.target.files?.[0], 'new')}
                          />
                        </label>
                      </div>
                      {newPost.bannerImage && (
                        <img
                          src={newPost.bannerImage}
                          alt="Banner preview"
                          className="w-full aspect-[16/9] object-cover rounded-lg border border-white/10"
                        />
                      )}
                      <select
                        value={
                          PRESET_BLOG_BANNERS.some((b) => b.url === newPost.bannerImage)
                            ? newPost.bannerImage
                            : ''
                        }
                        onChange={(e) => {
                          if (e.target.value) setNewPost({ ...newPost, bannerImage: e.target.value });
                        }}
                        className="w-full rounded-lg bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Choose Website Theme Banner...</option>
                        {PRESET_BLOG_BANNERS.map((b) => (
                          <option key={b.url} value={b.url}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <textarea
                      rows={2}
                      required
                      placeholder="SEO Meta Description & Intro Excerpt..."
                      value={newPost.excerpt}
                      onChange={(e) =>
                        setNewPost({
                          ...newPost,
                          excerpt: e.target.value,
                          metaDescription: newPost.metaDescription || e.target.value.slice(0, 160),
                        })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={5}
                      required
                      placeholder="Article paragraphs (separate with blank lines)..."
                      value={newPost.content}
                      onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-2 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setNewPost({ ...newPost, status: 'draft' })}
                        className={`cursor-pointer py-2 rounded-xl border text-xs font-bold ${
                          newPost.status === 'draft'
                            ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                            : 'border-slate-200 dark:border-white/10 text-slate-500'
                        }`}
                      >
                        Save as Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewPost({ ...newPost, status: 'published' })}
                        className={`cursor-pointer py-2 rounded-xl border text-xs font-bold ${
                          newPost.status === 'published'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-white/10 text-slate-500'
                        }`}
                      >
                        Publish Live
                      </button>
                    </div>
                    <button
                      type="submit"
                      className="cursor-pointer w-full py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white font-bold text-xs shadow-sm"
                    >
                      {newPost.status === 'draft' ? 'Save Draft Article' : 'Publish Live to /blog'}
                    </button>
                  </form>

                  {/* Right: Drafts & Published Posts Queue */}
                  <div className="lg:col-span-8 space-y-3.5">
                    {visiblePosts.map((post) => {
                      const isDraft = post.status === 'draft';
                      const wordCount = estimatePostWordCount(post);
                      return (
                        <div
                          key={post.slug}
                          className={`rounded-2xl bg-white dark:bg-[#0C1017] border p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-start gap-4 transition ${
                            isDraft
                              ? 'border-amber-500/35 bg-amber-500/[0.02]'
                              : 'border-slate-200/70 dark:border-white/8'
                          }`}
                        >
                          {/* 16:9 Banner Thumbnail (Click to Change Banner) */}
                          <button
                            type="button"
                            onClick={() => openEditBlogModal(post)}
                            title="Click to change blog banner or edit SEO metadata"
                            className="cursor-pointer group relative w-full sm:w-44 aspect-[16/9] rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-white/12 shrink-0"
                          >
                            {post.bannerImage ? (
                              <img
                                src={post.bannerImage}
                                alt={post.bannerAlt || post.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                                No Banner
                              </div>
                            )}
                            <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1 text-[11px] font-bold text-white">
                              <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Change Banner</span>
                            </span>
                          </button>

                          {/* Post Metadata & Actions */}
                          <div className="flex-1 min-w-0 w-full">
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              {isDraft ? (
                                <span className="px-2.5 py-0.5 rounded-full font-extrabold bg-amber-500/18 text-amber-700 dark:text-amber-300 border border-amber-500/35">
                                  DRAFT{post.priority ? ` • PRIORITY #${post.priority}` : ''}
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                                  PUBLISHED
                                </span>
                              )}
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                {post.tag}
                              </span>
                              <span className="text-slate-400 font-mono">
                                ~{wordCount.toLocaleString()} words
                              </span>
                              {post.focusKeyword && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/6 text-slate-600 dark:text-slate-300 font-mono">
                                  KW: {post.focusKeyword}
                                </span>
                              )}
                            </div>

                            <h3 className="font-extrabold text-sm sm:text-base mt-1.5 leading-snug">
                              {post.title}
                            </h3>
                            <div className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                              /blog/{post.slug} • {post.date}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2">
                              {post.metaDescription || post.excerpt}
                            </p>

                            <div className="mt-3.5 flex flex-wrap items-center gap-2">
                              {isDraft ? (
                                <button
                                  type="button"
                                  onClick={() => handleToggleBlogStatus(post)}
                                  className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-extrabold text-xs shadow-xs hover:opacity-95 transition"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Publish Now</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleBlogStatus(post)}
                                  className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-amber-700 dark:text-amber-300 font-bold text-xs hover:bg-amber-500/20 transition"
                                >
                                  <span>Move to Draft</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => openEditBlogModal(post)}
                                className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/8 hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-300 text-xs font-bold transition"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Change Banner / Edit SEO</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onNavigatePath(`/blog/${post.slug}`)}
                                className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/8 hover:text-emerald-500 text-xs font-semibold transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>{isDraft ? 'Preview Draft' : 'View Live'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeletePost(post.slug)}
                                className="cursor-pointer ml-auto p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition"
                                title="Delete article"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Modal: Change Blog Banner (Gallery + File Upload + URL) & Edit SEO Metadata */}
                {editingBlogSlug && editBlogForm && (
                  <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
                    <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 p-5 sm:p-7 shadow-2xl text-slate-900 dark:text-white">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBlogSlug(null);
                          setEditBlogForm(null);
                        }}
                        className="cursor-pointer absolute top-4 right-4 p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      <h2 className="text-lg font-extrabold pr-8">
                        Change Banner &amp; Edit SEO Post
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Pick a NexaCopier obsidian-and-emerald banner below, upload your own image, or customize SEO titles &amp; status.
                      </p>

                      <form onSubmit={handleSaveBlogEdit} className="mt-5 space-y-4">
                        {/* Current Banner Preview + Upload Button */}
                        <div className="rounded-2xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                              1. Blog Post Banner (16:9 Website Theme)
                            </span>
                            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs shadow-xs hover:opacity-95">
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {uploadingBanner ? 'Uploading...' : 'Upload Custom Banner'}
                              </span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={(e) =>
                                  handleBannerFileUpload(e.target.files?.[0], 'edit')
                                }
                              />
                            </label>
                          </div>

                          {editBlogForm.bannerImage && (
                            <div className="aspect-[16/9] w-full max-h-52 overflow-hidden rounded-xl bg-slate-900 border border-white/10">
                              <img
                                src={editBlogForm.bannerImage}
                                alt={editBlogForm.bannerAlt || editBlogForm.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          {/* 1-Click Visual Theme Banner Gallery */}
                          <div>
                            <div className="text-[11px] font-bold text-slate-500 mb-2">
                              Or click any NexaCopier theme banner to switch instantly:
                            </div>
                            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                              {PRESET_BLOG_BANNERS.map((b) => {
                                const selected = editBlogForm.bannerImage === b.url;
                                return (
                                  <button
                                    key={b.url}
                                    type="button"
                                    onClick={() =>
                                      setEditBlogForm({ ...editBlogForm, bannerImage: b.url })
                                    }
                                    title={b.label}
                                    className={`cursor-pointer rounded-lg overflow-hidden border-2 aspect-[16/9] transition ${
                                      selected
                                        ? 'border-emerald-500 ring-2 ring-emerald-500/40'
                                        : 'border-transparent opacity-75 hover:opacity-100'
                                    }`}
                                  >
                                    <img
                                      src={b.url}
                                      alt={b.label}
                                      className="w-full h-full object-cover"
                                    />
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                Banner Image Path / URL
                              </label>
                              <input
                                type="text"
                                value={editBlogForm.bannerImage}
                                onChange={(e) =>
                                  setEditBlogForm({ ...editBlogForm, bannerImage: e.target.value })
                                }
                                className="w-full rounded-xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/12 px-3 py-2 text-xs font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                Banner Image SEO Alt Text
                              </label>
                              <input
                                type="text"
                                value={editBlogForm.bannerAlt}
                                onChange={(e) =>
                                  setEditBlogForm({ ...editBlogForm, bannerAlt: e.target.value })
                                }
                                className="w-full rounded-xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/12 px-3 py-2 text-xs"
                              />
                            </div>
                          </div>
                        </div>

                        {/* SEO & Content Fields */}
                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 mb-1">
                              Article H1 Title
                            </label>
                            <input
                              type="text"
                              required
                              value={editBlogForm.title}
                              onChange={(e) =>
                                setEditBlogForm({ ...editBlogForm, title: e.target.value })
                              }
                              className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/12 px-3.5 py-2 text-xs font-bold"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                SEO Title Tag (&lt;title&gt;)
                              </label>
                              <input
                                type="text"
                                value={editBlogForm.seoTitle}
                                onChange={(e) =>
                                  setEditBlogForm({ ...editBlogForm, seoTitle: e.target.value })
                                }
                                className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/12 px-3 py-2 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                URL Slug (/blog/...)
                              </label>
                              <input
                                type="text"
                                required
                                value={editBlogForm.newSlug}
                                onChange={(e) =>
                                  setEditBlogForm({ ...editBlogForm, newSlug: e.target.value })
                                }
                                className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/12 px-3 py-2 text-xs font-mono"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                Primary Keyword
                              </label>
                              <input
                                type="text"
                                value={editBlogForm.focusKeyword}
                                onChange={(e) =>
                                  setEditBlogForm({
                                    ...editBlogForm,
                                    focusKeyword: e.target.value,
                                  })
                                }
                                className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/12 px-3 py-2 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                Category Tag
                              </label>
                              <input
                                type="text"
                                value={editBlogForm.tag}
                                onChange={(e) =>
                                  setEditBlogForm({ ...editBlogForm, tag: e.target.value })
                                }
                                className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/12 px-3 py-2 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                Status
                              </label>
                              <select
                                value={editBlogForm.status}
                                onChange={(e) =>
                                  setEditBlogForm({
                                    ...editBlogForm,
                                    status:
                                      e.target.value === 'draft' ? 'draft' : 'published',
                                  })
                                }
                                className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/12 px-3 py-2 text-xs font-bold"
                              >
                                <option value="draft">Draft (Private)</option>
                                <option value="published">Published (Live)</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 mb-1">
                              Meta Description (150–160 chars)
                            </label>
                            <textarea
                              rows={2}
                              value={editBlogForm.metaDescription}
                              onChange={(e) =>
                                setEditBlogForm({
                                  ...editBlogForm,
                                  metaDescription: e.target.value,
                                })
                              }
                              className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/12 px-3 py-2 text-xs"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 mb-1">
                              Lead Excerpt / GEO Direct-Answer Summary
                            </label>
                            <textarea
                              rows={3}
                              value={editBlogForm.excerpt}
                              onChange={(e) =>
                                setEditBlogForm({ ...editBlogForm, excerpt: e.target.value })
                              }
                              className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/12 px-3 py-2 text-xs"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2.5 pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBlogSlug(null);
                              setEditBlogForm(null);
                            }}
                            className="cursor-pointer px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-bold"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={savingBlogEdit}
                            className="cursor-pointer inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-extrabold text-xs shadow-sm"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>
                              {savingBlogEdit
                                ? 'Saving...'
                                : editBlogForm.status === 'published'
                                ? 'Save & Publish Live'
                                : 'Save Draft Changes'}
                            </span>
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* ===============================================================
              INQUIRIES INBOX (WITH EMAIL REPLY & FULL REPLY HISTORY)
             =============================================================== */}
          {activeTab === 'inquiries' && data && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-extrabold">Contact Inquiries ({data.inquiries.length})</h1>
                  <p className="text-xs text-slate-400">
                    Reply directly from here via support@nexacopier.com — all sent replies are saved below each message.
                  </p>
                </div>
              </div>
              {data.inquiries.map((inq) => {
                const replies = Array.isArray(inq.replies) ? inq.replies : [];
                const isReplying = openReplyId === inq.id;
                const isSending = sendingReplyId === inq.id;
                return (
                  <div
                    key={inq.id}
                    className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm">{inq.name}</span>
                          <span className="text-xs text-slate-400">
                            {inq.email} {inq.phone ? `• ${inq.phone}` : ''}
                          </span>
                          {replies.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                              {replies.length} {replies.length === 1 ? 'Reply' : 'Replies'}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {inq.subject}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setOpenReplyId(isReplying ? null : inq.id)}
                          className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>{isReplying ? 'Hide Reply' : 'Reply'}</span>
                        </button>
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            handleUpdateInquiry(inq.id, e.target.value as AdminInquiry['status'])
                          }
                          className="rounded-lg bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-2.5 py-1 text-xs font-semibold"
                        >
                          <option value="New">New</option>
                          <option value="Replied">Replied</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDeleteInquiry(inq.id)}
                          className="cursor-pointer p-1.5 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Customer Original Message */}
                    <div className="mt-3 rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200/70 dark:border-white/8 p-3.5">
                      <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                        {inq.message}
                      </p>
                      <div className="mt-2 text-[11px] font-mono text-slate-400">
                        Received: {inq.createdAt}
                      </div>
                    </div>

                    {/* Full Reply History Thread */}
                    {replies.length > 0 && (
                      <div className="mt-3.5 space-y-2.5 pl-3 sm:pl-5 border-l-2 border-emerald-500/40">
                        {replies.map((rep) => (
                          <div
                            key={rep.id}
                            className="rounded-xl bg-emerald-500/[0.07] dark:bg-emerald-500/[0.09] border border-emerald-500/25 p-3.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-1.5">
                              <span className="font-bold text-emerald-700 dark:text-emerald-300">
                                Admin Reply ({rep.sentBy})
                              </span>
                              <span className="font-mono text-slate-500 dark:text-slate-400">
                                {rep.sentAt} {rep.emailDelivered ? '• Email Sent ✓' : ''}
                              </span>
                            </div>
                            <p className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap leading-relaxed">
                              {rep.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Inline Email Reply Composer */}
                    {isReplying && (
                      <div className="mt-4 pt-4 border-t border-slate-200/70 dark:border-white/10 space-y-2.5">
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Sending email reply to <span className="text-emerald-600 dark:text-emerald-400 font-mono">{inq.email}</span> from <span className="font-mono">support@nexacopier.com</span>
                        </div>
                        <textarea
                          rows={3}
                          placeholder={`Write your reply to ${inq.name}...`}
                          value={replyDrafts[inq.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                          }
                          className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-3 text-sm"
                        />
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setOpenReplyId(null)}
                            className="cursor-pointer px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-white/15 transition"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isSending || !(replyDrafts[inq.id] || '').trim()}
                            onClick={() => handleSendInquiryReply(inq.id)}
                            className="cursor-pointer inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white font-bold text-xs shadow-sm disabled:opacity-50 transition"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>{isSending ? 'Sending Email...' : 'Send Reply via Email'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ===============================================================
              FAQ MANAGER
             =============================================================== */}
          {activeTab === 'faqs' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-extrabold">FAQ Manager</h1>
                <button
                  type="button"
                  onClick={handleSaveFaqs}
                  className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white font-bold text-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>Save FAQs</span>
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">Pricing Questions</h3>
                    <button
                      type="button"
                      onClick={() =>
                        setPricingFaqsDraft([
                          ...pricingFaqsDraft,
                          { q: 'New pricing question?', a: 'Answer here.' },
                        ])
                      }
                      className="cursor-pointer text-xs font-bold text-emerald-600 dark:text-emerald-400"
                    >
                      + Add
                    </button>
                  </div>
                  {pricingFaqsDraft.map((f, i) => (
                    <div key={i} className="space-y-1.5 pb-3 border-b border-slate-100 dark:border-white/8">
                      <input
                        type="text"
                        value={f.q}
                        onChange={(e) => {
                          const copy = [...pricingFaqsDraft];
                          copy[i] = { ...f, q: e.target.value };
                          setPricingFaqsDraft(copy);
                        }}
                        className="w-full rounded-lg bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-semibold"
                      />
                      <textarea
                        rows={2}
                        value={f.a}
                        onChange={(e) => {
                          const copy = [...pricingFaqsDraft];
                          copy[i] = { ...f, a: e.target.value };
                          setPricingFaqsDraft(copy);
                        }}
                        className="w-full rounded-lg bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">General FAQs</h3>
                    <button
                      type="button"
                      onClick={() =>
                        setGeneralFaqsDraft([
                          ...generalFaqsDraft,
                          { q: 'New FAQ?', a: 'Answer here.' },
                        ])
                      }
                      className="cursor-pointer text-xs font-bold text-emerald-600 dark:text-emerald-400"
                    >
                      + Add
                    </button>
                  </div>
                  {generalFaqsDraft.map((f, i) => (
                    <div key={i} className="space-y-1.5 pb-3 border-b border-slate-100 dark:border-white/8">
                      <input
                        type="text"
                        value={f.q}
                        onChange={(e) => {
                          const copy = [...generalFaqsDraft];
                          copy[i] = { ...f, q: e.target.value };
                          setGeneralFaqsDraft(copy);
                        }}
                        className="w-full rounded-lg bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-semibold"
                      />
                      <textarea
                        rows={2}
                        value={f.a}
                        onChange={(e) => {
                          const copy = [...generalFaqsDraft];
                          copy[i] = { ...f, a: e.target.value };
                          setGeneralFaqsDraft(copy);
                        }}
                        className="w-full rounded-lg bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              SETTINGS TAB
             =============================================================== */}
          {/* ===============================================================
              DEDICATED ADMINS PAGE (ALL ADMINS LIST + ADD / ROLE / PASSWORD / REMOVE)
             =============================================================== */}
          {activeTab === 'admins' && (
            <div className="space-y-6 max-w-4xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-extrabold">
                    Admin Team &amp; Access ({data?.admins?.length || 0})
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    View all administrators, create new admin logins, change roles, reset passwords, or revoke access.
                  </p>
                </div>
              </div>

              {/* Add New Admin Card */}
              <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                  <Plus className="w-4 h-4" />
                  <span>Add New Admin Account</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Rahul Patel"
                      value={newAdminForm.name}
                      onChange={(e) => setNewAdminForm({ ...newAdminForm, name: e.target.value })}
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Admin Email
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. team@nexacopier.com"
                      value={newAdminForm.email}
                      onChange={(e) => setNewAdminForm({ ...newAdminForm, email: e.target.value })}
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      placeholder="Minimum 6 characters"
                      value={newAdminForm.password}
                      onChange={(e) =>
                        setNewAdminForm({ ...newAdminForm, password: e.target.value })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Role
                    </label>
                    <select
                      value={newAdminForm.role}
                      onChange={(e) =>
                        setNewAdminForm({
                          ...newAdminForm,
                          role: e.target.value as AdminTeamMember['role'],
                        })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2.5 text-sm font-semibold"
                    >
                      <option value="Admin">Admin</option>
                      <option value="Super Admin">Super Admin</option>
                      <option value="Support Manager">Support Manager</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={
                    creatingAdmin || !newAdminForm.email.trim() || newAdminForm.password.length < 6
                  }
                  onClick={handleCreateAdmin}
                  className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white font-bold text-xs shadow-sm disabled:opacity-50 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>{creatingAdmin ? 'Creating Admin...' : 'Create Admin Account'}</span>
                </button>
              </div>

              {/* All Admins Directory Card */}
              <div className="rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-sm space-y-3">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-400">
                  All Administrators ({data?.admins?.length || 0})
                </h2>

                {(data?.admins || []).length === 0 && (
                  <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/10 p-5 text-center text-xs text-slate-400">
                    No administrators found. Use the form above to add an admin account.
                  </div>
                )}

                {(data?.admins || []).map((adm) => {
                  const isOwner =
                    adm.email.toLowerCase() ===
                    (data?.primaryAdminEmail || 'paras88661@gmail.com').toLowerCase();
                  return (
                    <div
                      key={adm.id}
                      className={`rounded-xl border px-4 py-3.5 space-y-3 ${
                        isOwner
                          ? 'bg-emerald-500/[0.06] border-emerald-500/30'
                          : 'bg-slate-50 dark:bg-[#080D0F] border-slate-200/80 dark:border-white/10'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-full font-extrabold flex items-center justify-center text-sm shrink-0 ${
                              isOwner
                                ? 'bg-gradient-to-br from-[#34D399] to-[#059669] text-slate-950'
                                : 'bg-slate-200 dark:bg-white/10 text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {(adm.name || adm.email || 'A').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm font-extrabold flex items-center gap-2">
                              <span>{adm.name}</span>
                              {isOwner && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                  Owner • Protected
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                              {adm.email} • Added {adm.createdAt}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {isOwner ? (
                            <span className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                              Super Admin
                            </span>
                          ) : (
                            <select
                              value={adm.role}
                              onChange={(e) =>
                                handleUpdateAdmin(adm.id, {
                                  role: e.target.value as AdminTeamMember['role'],
                                })
                              }
                              className="rounded-lg bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-bold"
                            >
                              <option value="Admin">Admin</option>
                              <option value="Super Admin">Super Admin</option>
                              <option value="Support Manager">Support Manager</option>
                            </select>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setResetAdminId(resetAdminId === adm.id ? null : adm.id);
                              setResetAdminPassword('');
                            }}
                            className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-200/70 dark:bg-white/10 hover:bg-emerald-500/20 text-xs font-semibold transition"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Reset Pass</span>
                          </button>

                          {!isOwner && (
                            <button
                              type="button"
                              onClick={() => handleDeleteAdmin(adm.id)}
                              className="cursor-pointer p-1.5 text-slate-400 hover:text-rose-500 transition"
                              title="Remove admin"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {resetAdminId === adm.id && (
                        <div className="pt-2.5 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-2">
                          <input
                            type="password"
                            placeholder="Enter new password (min 6 chars)"
                            value={resetAdminPassword}
                            onChange={(e) => setResetAdminPassword(e.target.value)}
                            className="flex-1 min-w-[200px] rounded-lg bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            disabled={resetAdminPassword.length < 6}
                            onClick={() =>
                              handleUpdateAdmin(adm.id, { password: resetAdminPassword })
                            }
                            className="cursor-pointer px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs disabled:opacity-50"
                          >
                            Save Password
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'settings' && settingsDraft && (
            <form
              onSubmit={handleSaveSettings}
              className="max-w-2xl rounded-2xl bg-white dark:bg-[#0C1017] border border-slate-200/70 dark:border-white/8 p-6 shadow-sm space-y-4"
            >
              <h1 className="text-xl font-extrabold">Global Site Settings</h1>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Site Name
                </label>
                <input
                  type="text"
                  value={settingsDraft.siteName}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, siteName: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Support Email
                  </label>
                  <input
                    type="email"
                    value={settingsDraft.supportEmail}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })
                    }
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Free Trial Days
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={settingsDraft.trialDays}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        trialDays: Number(e.target.value) || 7,
                      })
                    }
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  MetaApi MT4 / MT5 Cloud Bridge Token (Enables Live Broker Login)
                </label>
                <input
                  type="password"
                  placeholder="Paste your MetaApi API Token (metaapi.cloud)"
                  value={settingsDraft.metaApiToken || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, metaApiToken: e.target.value })
                  }
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-mono"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  When set, users logging in real MT4/MT5 accounts in the Cockpit connect directly to their live broker servers via MetaApi Cloud.
                </p>
              </div>

              {/* Payment Gateways: PayPal (Active) + Stripe (Future-Ready) */}
              <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold">Payment Gateways — PayPal &amp; Stripe</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Connect your PayPal Developer App (Live or Sandbox) for instant plan upgrades. Stripe fields are ready for future activation.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    {settingsDraft.paypalClientId && settingsDraft.paypalClientSecret ? 'PayPal Active' : 'PayPal Ready'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      PayPal Environment
                    </label>
                    <select
                      value={settingsDraft.paypalMode || 'live'}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          paypalMode: e.target.value === 'sandbox' ? 'sandbox' : 'live',
                        })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-3.5 py-2.5 text-sm font-semibold"
                    >
                      <option value="live">Live (Production)</option>
                      <option value="sandbox">Sandbox (Testing)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      PayPal Client ID
                    </label>
                    <input
                      type="text"
                      placeholder="Paste PayPal REST API Client ID"
                      value={settingsDraft.paypalClientId || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, paypalClientId: e.target.value })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    PayPal Client Secret
                  </label>
                  <input
                    type="password"
                    placeholder="Paste PayPal REST API Client Secret"
                    value={settingsDraft.paypalClientSecret || ''}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, paypalClientSecret: e.target.value })
                    }
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-mono"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Stripe Publishable Key (Future)
                    </label>
                    <input
                      type="text"
                      placeholder="pk_live_... (optional for future)"
                      value={settingsDraft.stripePublishableKey || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, stripePublishableKey: e.target.value })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Stripe Secret Key (Future)
                    </label>
                    <input
                      type="password"
                      placeholder="sk_live_... (optional for future)"
                      value={settingsDraft.stripeSecretKey || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, stripeSecretKey: e.target.value })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Email / SMTP Settings (Forgot Password 6-Digit Codes) */}
              <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold">Email / SMTP — Forgot Password Reset</h2>
                    <p className="text-xs text-slate-400">
                      Configure Hostinger Email or Gmail App Password to send 6-digit password reset codes automatically.
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      settingsDraft.smtpHost && settingsDraft.smtpUser && settingsDraft.smtpPass
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    {settingsDraft.smtpHost && settingsDraft.smtpUser && settingsDraft.smtpPass
                      ? 'SMTP Active'
                      : 'Not Configured'}
                  </span>
                </div>

                {/* Quick 1-click SMTP Presets */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-400 font-semibold">Quick Fill:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettingsDraft({
                        ...settingsDraft,
                        smtpHost: 'smtp.resend.com',
                        smtpPort: 465,
                        smtpUser: 'resend',
                        smtpFromEmail: settingsDraft.smtpFromEmail || 'support@nexacopier.com',
                        smtpFromName: settingsDraft.smtpFromName || 'NexaCopier',
                      })
                    }
                    className="cursor-pointer px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 font-semibold transition"
                  >
                    Resend (smtp.resend.com:465)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSettingsDraft({
                        ...settingsDraft,
                        smtpHost: 'smtp.hostinger.com',
                        smtpPort: 465,
                        smtpFromName: settingsDraft.smtpFromName || 'NexaCopier',
                      })
                    }
                    className="cursor-pointer px-3 py-1 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-emerald-500/20 font-semibold transition"
                  >
                    Hostinger (smtp.hostinger.com:465)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSettingsDraft({
                        ...settingsDraft,
                        smtpHost: 'smtp.gmail.com',
                        smtpPort: 465,
                        smtpFromName: settingsDraft.smtpFromName || 'NexaCopier',
                      })
                    }
                    className="cursor-pointer px-3 py-1 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-emerald-500/20 font-semibold transition"
                  >
                    Gmail (smtp.gmail.com:465)
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      SMTP Host
                    </label>
                    <input
                      type="text"
                      placeholder="smtp.hostinger.com"
                      value={settingsDraft.smtpHost || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, smtpHost: e.target.value })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      SMTP Port
                    </label>
                    <input
                      type="number"
                      placeholder="465"
                      value={settingsDraft.smtpPort || 465}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, smtpPort: Number(e.target.value) || 465 })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      SMTP Username (e.g. resend or email)
                    </label>
                    <input
                      type="text"
                      placeholder="resend"
                      value={settingsDraft.smtpUser || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, smtpUser: e.target.value })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      SMTP Password / App Password
                    </label>
                    <input
                      type="password"
                      placeholder="Email password or Gmail 16-char App Password"
                      value={settingsDraft.smtpPass || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, smtpPass: e.target.value })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      From Email
                    </label>
                    <input
                      type="email"
                      placeholder="support@nexacopier.com"
                      value={settingsDraft.smtpFromEmail || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, smtpFromEmail: e.target.value })
                      }
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#080D0F] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-mono"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await apiFetch('/api/admin/smtp-test', {
                            method: 'POST',
                            body: JSON.stringify({
                              toEmail: settingsDraft.supportEmail || settingsDraft.adminEmail || 'nexacopier@gmail.com',
                            }),
                          });
                          if (!res?.ok) {
                            notify(res?.error || 'SMTP test failed');
                          } else {
                            notify(res.message || 'Test email sent!');
                          }
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'SMTP test failed');
                        }
                      }}
                      className="cursor-pointer w-full py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-white/10 hover:bg-emerald-600 text-white font-bold text-xs transition"
                    >
                      Save First, Then Send Test Email
                    </button>
                  </div>
                </div>
              </div>
              {/* Shortcut to Dedicated Admins Page */}
              <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold">Admin Team &amp; Access</h2>
                  <p className="text-xs text-slate-400">
                    Manage all admin accounts, roles, and passwords in the dedicated Admins section.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('admins')}
                  className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 font-bold text-xs transition"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Open Admins ({data?.admins?.length || 0}) →</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="cursor-pointer inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#059669] text-white font-bold text-sm"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Settings</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiFetch('/api/admin/deploy', { method: 'POST' });
                      notify(res.message || 'GitHub sync & rebuild triggered!');
                    } catch {
                      notify('Failed to trigger GitHub deploy');
                    }
                  }}
                  className="cursor-pointer inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-sm hover:bg-emerald-500/20 transition"
                >
                  <Server className="w-4 h-4" />
                  <span>Deploy Latest from GitHub</span>
                </button>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
};
