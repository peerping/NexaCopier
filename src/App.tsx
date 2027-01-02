import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Header, ActiveView } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PlatformsMarquee } from './components/PlatformsMarquee';
import { Footer } from './components/Footer';
import type { AuthUserProfile } from './components/AuthModal';
import type { LegalSlug } from './components/LegalPageView';
import type { BlogPost } from './data/blogPosts';
import type { AdminPlan, FaqItem } from './components/AdminPanelView';

// Below-the-fold homepage sections split out of the critical above-the-fold Hero bundle
const HowToSection = lazy(() =>
  import('./components/HowToSection').then((m) => ({ default: m.HowToSection }))
);
const CrossPlatformSyncSection = lazy(() =>
  import('./components/CrossPlatformSyncSection').then((m) => ({
    default: m.CrossPlatformSyncSection,
  }))
);
const PricingSection = lazy(() =>
  import('./components/PricingSection').then((m) => ({ default: m.PricingSection }))
);
const HaveQuestionsSection = lazy(() =>
  import('./components/HaveQuestionsSection').then((m) => ({ default: m.HaveQuestionsSection }))
);
const TestimonialsMarquee = lazy(() =>
  import('./components/TestimonialsMarquee').then((m) => ({ default: m.TestimonialsMarquee }))
);

// Route & modal code splitting: keeps homepage initial JS ultra-light (<50KB gzip!)
const loadCockpit = () =>
  import('./components/CockpitView').then((m) => ({ default: m.CockpitView }));
const loadAdmin = () =>
  import('./components/AdminPanelView').then((m) => ({ default: m.AdminPanelView }));
const loadBlog = () => import('./components/BlogView').then((m) => ({ default: m.BlogView }));
const loadLegal = () =>
  import('./components/LegalPageView').then((m) => ({ default: m.LegalPageView }));
const loadSolution = () =>
  import('./components/SolutionLandingView').then((m) => ({ default: m.SolutionLandingView }));
const loadSupportedPlatforms = () =>
  import('./components/SupportedPlatformsView').then((m) => ({
    default: m.SupportedPlatformsView,
  }));
const loadAuthModal = () =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }));
const loadPayPalModal = () =>
  import('./components/PayPalCheckoutModal').then((m) => ({ default: m.PayPalCheckoutModal }));

const CockpitView = lazy(loadCockpit);
const AdminPanelView = lazy(loadAdmin);
const BlogView = lazy(loadBlog);
const LegalPageView = lazy(loadLegal);
const SolutionLandingView = lazy(loadSolution);
const SupportedPlatformsView = lazy(loadSupportedPlatforms);
const AuthModal = lazy(loadAuthModal);
const PayPalCheckoutModal = lazy(loadPayPalModal);

const LEGAL_SLUGS: LegalSlug[] = [
  'privacy-policy',
  'terms-of-service',
  'trademarks-disclaimer',
  'risk-disclosure',
  'refund-policy',
];

// Lightweight slug map (avoids bundling 32KB seoSolutions.json + 26KB blogPosts.ts into initial homepage JS!)
const SOLUTION_META: Record<string, { title: string; desc: string }> = {
  'mt5-to-mt5-trade-copier': {
    title: 'MT5 to MT5 Trade Copier — Copy 1 Master to 30+ MT5 Accounts Without a VPS',
    desc: 'Copy trades from one MetaTrader 5 Master account to up to 30+ MT5 Slave accounts in 9–15ms without a Windows VPS or Expert Advisors.',
  },
  'mt5-to-mt4-trade-copier': {
    title: 'MT5 to MT4 & MT4 to MT5 Trade Copier — Cross-Platform Cloud Sync in 12ms',
    desc: 'Copy trades seamlessly from MT5 to MT4 or MT4 to MT5 in 12ms from the cloud with automatic symbol mapping and SL/TP sync.',
  },
  'one-master-to-multiple-slave-accounts': {
    title: 'One Master to Multiple Slave Accounts Trade Copier — Mirror 1 Trade to 30+ Accounts',
    desc: 'Connect 1 Master account to up to 30+ Slave accounts across MT4, MT5, cTrader, DXtrade, Tradovate & NinjaTrader in parallel.',
  },
  'prop-firm-trade-copier-usa': {
    title: 'Best Prop Firm Trade Copier for US & Global Funded Traders (Zero VPS, Stealth Mode)',
    desc: 'Scale multiple US futures and global CFD prop firm accounts safely across Tradovate, NinjaTrader, DXtrade, cTrader, MT5 & MT4.',
  },
  'tradingview-to-mt5-mt4-copier': {
    title: 'TradingView to MT5, MT4, Tradovate & DXtrade Copier — Cloud Webhook Automation',
    desc: 'Automate TradingView Pine Script strategies and chart alerts directly into MT5, MT4, Tradovate, NinjaTrader, cTrader & DXtrade in under 25ms.',
  },
  'cloud-trade-copier-vs-vps-copier': {
    title: 'Cloud Trade Copier vs. Local Windows VPS EA Copier (2026 Latency & Cost Comparison)',
    desc: 'Side-by-side 2026 engineering comparison of NexaCopier direct-socket Cloud Trade Copier versus Windows VPS EA copiers.',
  },
};

const PLATFORM_META: Record<string, { title: string; desc: string }> = {
  'mt4-trade-copier': {
    title: 'MT4 Trade Copier — Copy MetaTrader 4 Trades Across All Brokers in 12ms (No VPS)',
    desc: 'All MT4 brokers supported! Copy trades from MT4 to MT4, MT5, cTrader, DXtrade & Tradovate in 12ms from the cloud with zero VPS.',
  },
  'mt5-trade-copier': {
    title: 'MT5 Trade Copier — Direct Cloud MetaTrader 5 Copier in 9–15ms (Zero VPS)',
    desc: 'All MT5 brokers & prop firms supported! Copy 1 MT5 Master to 30+ MT5, MT4, cTrader, DXtrade & Tradovate Slaves in 9–15ms.',
  },
  'ctrader-trade-copier': {
    title: 'cTrader Trade Copier — Copy Trades Between cTrader, MT5, MT4 & DXtrade',
    desc: 'Sync trades seamlessly between Spotware cTrader and MT5, MT4, DXtrade, Tradovate & NinjaTrader with NexaCopier Cloud.',
  },
  'dxtrade-trade-copier': {
    title: 'DXtrade Trade Copier — Cloud Copier for Prop Firms (MT5/MT4 ↔ DXtrade)',
    desc: 'Direct cloud DXtrade trade copier for US & global prop firms with zero VPS and zero browser extensions.',
  },
  'tradelocker-trade-copier': {
    title: 'TradeLocker Trade Copier — Copy MT5, MT4 & TradingView to TradeLocker in Cloud',
    desc: 'Connect TradeLocker Live & Demo prop firm accounts directly in the cloud 24/7 without a Windows VPS.',
  },
  'tradovate-trade-copier': {
    title: 'Tradovate Trade Copier — Cloud Futures Copier for Apex, Topstep, MT5 & TradingView',
    desc: 'Copy CME Futures trades across multiple Tradovate accounts or bridge MT5, MT4 & TradingView directly to Tradovate.',
  },
  'ninjatrader-trade-copier': {
    title: 'NinjaTrader 8 Trade Copier — Sync NinjaTrader with MT5, MT4, Tradovate & TradingView',
    desc: 'Official NexaCopier NinjaTrader 8 AddOn & Cloud Trade Copier across Rithmic, Continuum, Tradovate, MT5 & MT4.',
  },
  'tradingview-trade-copier': {
    title: 'TradingView Trade Copier — Automate Alerts & Pine Script to MT5, MT4, Tradovate & DXtrade',
    desc: 'Turn any TradingView alert or Pine Script strategy into live multi-account trades in <25ms without a VPS.',
  },
  'fortex-trade-copier': {
    title: 'Fortex Trade Copier — Institutional XForce ECN & MT4/MT5 Cloud Trade Sync',
    desc: 'Synchronize Fortex XForce ECN / FIX accounts with MT5, MT4, cTrader, LMAX & TradingView in milliseconds.',
  },
  'fxcm-trade-copier': {
    title: 'FXCM Trade Copier — Copy Trading Station II, MT4, MT5 & TradingView in Cloud',
    desc: 'Connect FXCM Trading Station & API accounts with MT5, MT4, cTrader, DXtrade & TradingView in the NexaCopier Cloud Cockpit.',
  },
  'lmax-trade-copier': {
    title: 'LMAX Trade Copier — Institutional Central Limit Order Book to MT5/MT4 Cloud Copier',
    desc: 'Mirror trades between LMAX Global / LMAX Exchange (LD4, NY4, TY3) and MT5, MT4, cTrader, Fortex & TradingView.',
  },
};

function getCleanPath(): string {
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '' ? '/' : path;
}

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [currentPath, setCurrentPath] = useState<string>(() => getCleanPath());
  const [authMode, setAuthMode] = useState<'register' | 'login' | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [checkoutPlan, setCheckoutPlan] = useState<string | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(() =>
    localStorage.getItem('nexa_user_token')
  );
  const [authUser, setAuthUser] = useState<AuthUserProfile | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(() =>
    Boolean(localStorage.getItem('nexa_user_token'))
  );
  const userEmail = authUser?.email || null;

  // Instant hover/touch route chunk prefetcher (makes tab clicks 0ms instant!)
  const handlePrefetch = useCallback(
    (target: 'cockpit' | 'platforms' | 'blog' | 'auth' | 'solution') => {
      if (target === 'cockpit') loadCockpit();
      else if (target === 'platforms') loadSupportedPlatforms();
      else if (target === 'blog') loadBlog();
      else if (target === 'auth') loadAuthModal();
      else if (target === 'solution') loadSolution();
    },
    []
  );

  // Hydrate authenticated user session on page reload
  useEffect(() => {
    if (!authToken) {
      setAuthUser(null);
      setAuthChecking(false);
      return;
    }
    setAuthChecking(true);
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.ok && json.user) {
          setAuthUser(json.user);
        } else {
          localStorage.removeItem('nexa_user_token');
          setAuthToken(null);
          setAuthUser(null);
        }
      })
      .catch(() => {})
      .finally(() => setAuthChecking(false));
  }, [authToken]);

  // Live CMS content hydrated from Backend API (/api/public/content)
  const [livePricing, setLivePricing] = useState<AdminPlan[] | undefined>(undefined);
  const [liveBlogPosts, setLiveBlogPosts] = useState<BlogPost[] | undefined>(undefined);
  const [livePricingFaqs, setLivePricingFaqs] = useState<FaqItem[] | undefined>(undefined);
  const [liveGeneralFaqs, setLiveGeneralFaqs] = useState<FaqItem[] | undefined>(undefined);
  const lastContentHashRef = useRef<string>('');
  const blogLoadedRef = useRef<boolean>(false);

  const fetchPublicContent = useCallback(async (includeBlog = false) => {
    try {
      const url = includeBlog ? '/api/public/content' : '/api/public/content?lite=1';
      const res = await fetch(url);
      if (!res.ok) return;
      const rawText = await res.text();
      if (rawText === lastContentHashRef.current) return;
      lastContentHashRef.current = rawText;
      const json = JSON.parse(rawText);
      if (Array.isArray(json.pricing)) setLivePricing(json.pricing);
      if (Array.isArray(json.blog)) {
        setLiveBlogPosts(json.blog);
        blogLoadedRef.current = true;
      }
      if (Array.isArray(json.pricingFaqs)) setLivePricingFaqs(json.pricingFaqs);
      if (Array.isArray(json.generalFaqs)) setLiveGeneralFaqs(json.generalFaqs);
    } catch {
      // Fallback gracefully to bundled defaults if backend server is offline
    }
  }, []);

  // Defer CMS content sync until browser is idle after initial Hero paint (0ms main-thread contention)
  // Also pre-warm lazy route chunks during browser idle time so nav clicks open in 0ms!
  useEffect(() => {
    const needsBlogNow = currentPath.startsWith('/blog');
    if (needsBlogNow) {
      fetchPublicContent(true);
    } else {
      const timer = window.setTimeout(() => {
        fetchPublicContent(false);
      }, 350);
      const warmTimer = window.setTimeout(() => {
        loadSupportedPlatforms();
        loadBlog();
        loadSolution();
        loadAuthModal();
      }, 1400);
      return () => {
        window.clearTimeout(timer);
        window.clearTimeout(warmTimer);
      };
    }
  }, [fetchPublicContent]);

  // Fetch full blog articles on demand if user navigates to /blog later in session
  useEffect(() => {
    if (currentPath.startsWith('/blog') && !blogLoadedRef.current) {
      fetchPublicContent(true);
    }
  }, [currentPath, fetchPublicContent]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(getCleanPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigatePath = (target: string) => {
    const [rawPath, hashPart] = target.split('#');
    const normalizedPath = rawPath === '' || rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '');

    // Strict Auth Gate: if visitor tries to open /cockpit while NOT logged in, show Login/Register popup instead!
    if (normalizedPath === '/cockpit' && !authToken) {
      setAuthNotice(
        'Please register for a free 7-day trial or login first to access the Cloud Cockpit.'
      );
      setAuthMode('login');
      return;
    }

    const fullUrl = hashPart ? `${normalizedPath}#${hashPart}` : normalizedPath;

    if (window.location.pathname + window.location.hash !== fullUrl) {
      window.history.pushState({}, '', fullUrl);
    }
    setCurrentPath(normalizedPath);

    if (normalizedPath === '/' && hashPart) {
      const scrollToTarget = () => {
        const el = document.getElementById(hashPart);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      };
      setTimeout(scrollToTarget, 80);
      setTimeout(scrollToTarget, 360);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleNavigateView = (view: ActiveView, hash?: string) => {
    if (view === 'cockpit') {
      navigatePath('/cockpit');
    } else if (view === 'platforms') {
      navigatePath('/supported-platforms');
    } else if (view === 'blog') {
      navigatePath('/blog');
    } else {
      navigatePath(hash ? `/${hash}` : '/');
    }
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleOpenAuth = (mode: 'register' | 'login', planName?: string, notice?: string) => {
    setSelectedPlan(planName ?? null);
    setAuthNotice(notice ?? null);
    setAuthMode(mode);
  };

  const handleSelectPlanOrTrial = async (planName?: string) => {
    if (authToken && authUser) {
      if (planName && planName !== '7-Day Free Trial') {
        loadPayPalModal();
        setCheckoutPlan(planName);
        return;
      }
      navigatePath('/cockpit');
      return;
    }
    handleOpenAuth('register', planName || '7-Day Free Trial');
  };

  const handleAuthSuccess = (token: string, user: AuthUserProfile) => {
    localStorage.setItem('nexa_user_token', token);
    setAuthToken(token);
    setAuthUser(user);
    setAuthMode(null);
    setAuthNotice(null);
    setSelectedPlan(null);
    window.history.pushState({}, '', '/cockpit');
    setCurrentPath('/cockpit');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleLogout = () => {
    localStorage.removeItem('nexa_user_token');
    setAuthToken(null);
    setAuthUser(null);
    if (currentPath === '/cockpit') {
      window.history.pushState({}, '', '/');
      setCurrentPath('/');
    }
  };

  useEffect(() => {
    if (currentPath === '/cockpit' && !authChecking && !authToken) {
      setAuthNotice(
        'Please register for a free 7-day trial or login first to access the Cloud Cockpit.'
      );
      setAuthMode('login');
    }
  }, [currentPath, authChecking, authToken]);

  // Resolve current route
  const rawSlug = currentPath.replace(/^\//, '');
  const slugCandidate = rawSlug as LegalSlug;
  const activeLegalSlug: LegalSlug | null = LEGAL_SLUGS.includes(slugCandidate)
    ? slugCandidate
    : null;
  const activeSolutionMeta = !activeLegalSlug ? SOLUTION_META[rawSlug] || null : null;
  const activeSolutionSlug = activeSolutionMeta ? rawSlug : null;
  const isAdmin = currentPath === '/admin';
  const isCockpit = currentPath === '/cockpit';
  const isSupportedPlatformsHub = currentPath === '/supported-platforms';
  const supportedPlatformSlugMatch = currentPath.startsWith('/supported-platforms/')
    ? currentPath.replace(/^\/supported-platforms\//, '')
    : null;
  const activePlatformMeta = supportedPlatformSlugMatch
    ? PLATFORM_META[supportedPlatformSlugMatch] || null
    : null;
  const isSupportedPlatforms =
    isSupportedPlatformsHub || Boolean(supportedPlatformSlugMatch && activePlatformMeta);
  const isBlogIndex = currentPath === '/blog';
  const blogSlugMatch = currentPath.startsWith('/blog/')
    ? currentPath.replace(/^\/blog\//, '')
    : null;
  const isBlog = isBlogIndex || Boolean(blogSlugMatch);
  const isHome =
    !isAdmin &&
    !isCockpit &&
    !isBlog &&
    !isSupportedPlatforms &&
    !activeLegalSlug &&
    !activeSolutionSlug;

  // Dynamic On-Page SEO: <title>, <meta description>, robots, canonical, hreflang & OG/Twitter tags
  useEffect(() => {
    const baseUrl = 'https://nexacopier.com';
    let title = 'NexaCopier – Cloud Trade Copier for MT4 & MT5';
    let desc =
      'One Trade. Every Account. Connected Instantly. Cloud Trade Copier for MT4, MT5, cTrader, DXtrade, Tradovate, NinjaTrader, Fortex, TradingView & more.';
    let canonical = `${baseUrl}/`;
    let ogImage = `${baseUrl}/og-image.jpg?v=2`;
    let robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    if (isAdmin) {
      title = 'Backend Admin Panel — NexaCopier.com';
      desc = 'Manage NexaCopier users, subscriptions, cloud nodes, pricing, blog CMS, and inquiries.';
      canonical = `${baseUrl}/admin`;
      robots = 'noindex, nofollow';
    } else if (isCockpit) {
      title = 'Cloud Cockpit — NexaCopier.com';
      desc = 'Connect Master and Slave trading accounts across 10+ platforms in the NexaCopier Cloud Cockpit.';
      canonical = `${baseUrl}/cockpit`;
      robots = 'noindex, nofollow';
    } else if (isSupportedPlatformsHub) {
      title =
        'Supported Trading Platforms & Brokers — Copy Trades Across MT4, MT5, cTrader, DXtrade, Tradovate & More | NexaCopier';
      desc =
        'Copy trades across 11+ trading platforms and 2,500+ brokers in 9–18ms: MetaTrader 4, MetaTrader 5, cTrader, DXtrade, TradeLocker, Tradovate, NinjaTrader, TradingView, Fortex, FXCM & LMAX.';
      canonical = `${baseUrl}/supported-platforms`;
    } else if (supportedPlatformSlugMatch && activePlatformMeta) {
      title = `${activePlatformMeta.title} | NexaCopier`;
      desc = activePlatformMeta.desc;
      canonical = `${baseUrl}/supported-platforms/${supportedPlatformSlugMatch}`;
    } else if (activeSolutionMeta && activeSolutionSlug) {
      title = `${activeSolutionMeta.title} | NexaCopier`;
      desc = activeSolutionMeta.desc;
      canonical = `${baseUrl}/${activeSolutionSlug}`;
    } else if (blogSlugMatch) {
      const post = liveBlogPosts?.find((p) => p.slug === blogSlugMatch) || null;
      canonical = `${baseUrl}/blog/${blogSlugMatch}`;
      if (post) {
        title = post.seoTitle || `${post.title} | NexaCopier Blog`;
        desc = post.metaDescription;
        if (post.bannerImage) {
          ogImage = post.bannerImage.startsWith('http')
            ? post.bannerImage
            : `${baseUrl}${post.bannerImage}`;
        }
      }
    } else if (isBlogIndex) {
      title = 'Blog & Cloud Trade Copying Guides — NexaCopier.com';
      desc = 'Playbooks, MT4 & MT5 setup guides, and prop firm risk management tutorials from NexaCopier.';
      canonical = `${baseUrl}/blog`;
    } else if (activeLegalSlug) {
      const label = activeLegalSlug
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      title = `${label} — NexaCopier.com`;
      canonical = `${baseUrl}/${activeLegalSlug}`;
    }

    document.title = title;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', desc);
    setMeta('meta[name="robots"]', robots);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', desc);
    setMeta('meta[property="og:url"]', canonical);
    setMeta('meta[property="og:image"]', ogImage);
    setMeta('meta[property="og:image:secure_url"]', ogImage);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', desc);
    setMeta('meta[name="twitter:image"]', ogImage);

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.setAttribute('href', canonical);
    }
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => {
      el.setAttribute('href', canonical);
    });
  }, [
    isAdmin,
    isCockpit,
    isSupportedPlatformsHub,
    supportedPlatformSlugMatch,
    activePlatformMeta,
    isBlogIndex,
    blogSlugMatch,
    activeLegalSlug,
    activeSolutionMeta,
    activeSolutionSlug,
    liveBlogPosts,
  ]);

  const headerActiveView: ActiveView = isCockpit
    ? 'cockpit'
    : isSupportedPlatforms
    ? 'platforms'
    : isBlog
    ? 'blog'
    : activeLegalSlug
    ? 'legal'
    : 'home';

  const isCockpitAuthed = isCockpit && Boolean(authToken && authUser);

  return (
    <div className="min-h-screen bg-white dark:bg-[#080d0f] text-slate-900 dark:text-white transition-colors">
      {!isCockpitAuthed && !isAdmin && (
        <Header
          theme={theme}
          onToggleTheme={handleToggleTheme}
          activeView={headerActiveView}
          onNavigate={handleNavigateView}
          onOpenAuth={(mode) => handleOpenAuth(mode)}
          onPrefetch={handlePrefetch}
          userEmail={userEmail}
          onLogout={handleLogout}
        />
      )}

      {isHome && (
        <main>
          <HeroSection
            onStartTrial={() => handleSelectPlanOrTrial('7-Day Free Trial')}
            onExploreFeatures={() => navigatePath('/#how-to')}
          />

          <PlatformsMarquee
            onOpenDisclaimer={() => navigatePath('/trademarks-disclaimer')}
            onNavigatePath={navigatePath}
          />

          <Suspense fallback={<div className="min-h-[640px]" />}>
            <div className="cv-auto">
              <HowToSection onLaunchCockpit={() => navigatePath('/cockpit')} />
            </div>

            <div className="cv-auto">
              <CrossPlatformSyncSection
                onStartTrial={() => handleSelectPlanOrTrial('7-Day Free Trial')}
                onNavigatePath={navigatePath}
              />
            </div>

            <div className="cv-auto">
              <PricingSection
                plans={livePricing}
                faqs={livePricingFaqs}
                onSelectPlan={(planName) => handleSelectPlanOrTrial(planName)}
              />
            </div>

            <div className="cv-auto">
              <HaveQuestionsSection faqs={liveGeneralFaqs} />
            </div>

            <div className="cv-auto">
              <TestimonialsMarquee />
            </div>
          </Suspense>
        </main>
      )}

      {isCockpit && authChecking && (
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 pt-20">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Verifying your NexaCopier Cloud session...
          </p>
        </div>
      )}

      {isCockpit && !authChecking && !authUser && (
        <div className="min-h-screen flex flex-col items-center justify-center px-4 pt-24 pb-20 text-center">
          <div className="max-w-md rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/10 p-8 shadow-xl space-y-4">
            <div className="text-3xl">🔐</div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Login Required for Cloud Cockpit
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Sign in with your email or start your free 7-day trial ($0 due today) to connect your
              MT4/MT5 Master &amp; Slave accounts.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleOpenAuth('register', '7-Day Free Trial')}
                className="cursor-pointer flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-sm"
              >
                ✨ Register Free (7 Days)
              </button>
              <button
                type="button"
                onClick={() => handleOpenAuth('login')}
                className="cursor-pointer flex-1 py-3 px-5 rounded-xl border border-slate-300 dark:border-white/15 font-bold text-sm"
              >
                🔐 Login
              </button>
            </div>
          </div>
        </div>
      )}

      <Suspense
        fallback={
          <div className="min-h-screen flex flex-col items-center justify-center gap-3 pt-20">
            <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading NexaCopier...</p>
          </div>
        }
      >
        {isCockpitAuthed && (
          <CockpitView
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onBackHome={(hash) => navigatePath(hash ? `/${hash}` : '/')}
            userEmail={userEmail}
            authToken={authToken}
            authUser={authUser}
            onOpenAuth={(mode) => handleOpenAuth(mode)}
            onOpenUpgrade={(planName) => setCheckoutPlan(planName || authUser?.plan || 'Pro Trader')}
            onLogout={handleLogout}
          />
        )}

        {isAdmin && (
          <AdminPanelView
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onNavigatePath={navigatePath}
            onContentChanged={() => fetchPublicContent(true)}
          />
        )}

        {isBlog && (
          <BlogView
            posts={liveBlogPosts}
            articleSlug={blogSlugMatch}
            onNavigatePath={navigatePath}
          />
        )}

        {activeLegalSlug && (
          <LegalPageView slug={activeLegalSlug} onNavigatePath={navigatePath} />
        )}

        {isSupportedPlatforms && (
          <SupportedPlatformsView
            platformSlug={supportedPlatformSlugMatch}
            onNavigatePath={navigatePath}
            onStartTrial={() => handleSelectPlanOrTrial('7-Day Free Trial')}
          />
        )}

        {activeSolutionSlug && (
          <SolutionLandingView
            solutionSlug={activeSolutionSlug}
            onNavigatePath={navigatePath}
            onStartTrial={() => handleSelectPlanOrTrial('7-Day Free Trial')}
          />
        )}
      </Suspense>

      {!isCockpitAuthed && !isAdmin && (
        <Footer
          onNavigatePath={navigatePath}
          onOpenAuth={(mode) => handleOpenAuth(mode)}
        />
      )}

      <Suspense fallback={null}>
        {authMode && (
          <AuthModal
            mode={authMode}
            selectedPlan={selectedPlan}
            notice={authNotice}
            onClose={() => {
              setAuthMode(null);
              setAuthNotice(null);
            }}
            onSwitchMode={(mode) => setAuthMode(mode)}
            onSuccess={handleAuthSuccess}
          />
        )}

        {/* Only mount PayPal SDK inside Cockpit or when user clicks an Upgrade plan (never block initial homepage open!) */}
        {(checkoutPlan || isCockpitAuthed) && (
          <PayPalCheckoutModal
            open={Boolean(checkoutPlan)}
            initialPlan={checkoutPlan || 'Pro Trader'}
            authToken={authToken}
            authUser={authUser}
            onClose={() => setCheckoutPlan(null)}
            onUpgraded={(updatedUser) => {
              setAuthUser(updatedUser);
              if (currentPath !== '/cockpit') {
                navigatePath('/cockpit');
              }
            }}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
