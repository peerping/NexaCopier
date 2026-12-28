import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Header, ActiveView } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PlatformsMarquee } from './components/PlatformsMarquee';
import { HowToSection } from './components/HowToSection';
import { CrossPlatformSyncSection } from './components/CrossPlatformSyncSection';
import { LeadingCopierBanner } from './components/LeadingCopierBanner';
import { PricingSection } from './components/PricingSection';
import { HaveQuestionsSection } from './components/HaveQuestionsSection';
import { TestimonialsMarquee } from './components/TestimonialsMarquee';
import { Footer } from './components/Footer';
import type { AuthUserProfile } from './components/AuthModal';
import type { LegalSlug } from './components/LegalPageView';
import { BLOG_POSTS, BlogPost } from './data/blogPosts';
import { getSolutionBySlug } from './data/seoSolutions';
import type { AdminPlan, FaqItem } from './components/AdminPanelView';

// Route & modal code splitting: keeps homepage initial JS ultra-fast
const CockpitView = lazy(() =>
  import('./components/CockpitView').then((m) => ({ default: m.CockpitView }))
);
const AdminPanelView = lazy(() =>
  import('./components/AdminPanelView').then((m) => ({ default: m.AdminPanelView }))
);
const BlogView = lazy(() =>
  import('./components/BlogView').then((m) => ({ default: m.BlogView }))
);
const LegalPageView = lazy(() =>
  import('./components/LegalPageView').then((m) => ({ default: m.LegalPageView }))
);
const SolutionLandingView = lazy(() =>
  import('./components/SolutionLandingView').then((m) => ({ default: m.SolutionLandingView }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const PayPalCheckoutModal = lazy(() =>
  import('./components/PayPalCheckoutModal').then((m) => ({ default: m.PayPalCheckoutModal }))
);

const LEGAL_SLUGS: LegalSlug[] = [
  'privacy-policy',
  'terms-of-service',
  'trademarks-disclaimer',
  'risk-disclosure',
  'refund-policy',
];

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
  const [liveBlogPosts, setLiveBlogPosts] = useState<BlogPost[]>(BLOG_POSTS);
  const [livePricingFaqs, setLivePricingFaqs] = useState<FaqItem[] | undefined>(undefined);
  const [liveGeneralFaqs, setLiveGeneralFaqs] = useState<FaqItem[] | undefined>(undefined);

  const fetchPublicContent = async () => {
    try {
      const res = await fetch('/api/public/content');
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.pricing)) setLivePricing(json.pricing);
      if (Array.isArray(json.blog)) setLiveBlogPosts(json.blog);
      if (Array.isArray(json.pricingFaqs)) setLivePricingFaqs(json.pricingFaqs);
      if (Array.isArray(json.generalFaqs)) setLiveGeneralFaqs(json.generalFaqs);
    } catch {
      // Fallback gracefully to bundled defaults if backend server is offline
    }
  };

  useEffect(() => {
    fetchPublicContent();
  }, []);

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
      setAuthNotice('Please register for a free 7-day trial or login first to access the Cloud Cockpit.');
      setAuthMode('login');
      return;
    }

    const fullUrl = hashPart ? `${normalizedPath}#${hashPart}` : normalizedPath;

    if (window.location.pathname + window.location.hash !== fullUrl) {
      window.history.pushState({}, '', fullUrl);
    }
    setCurrentPath(normalizedPath);

    if (normalizedPath === '/' && hashPart) {
      setTimeout(() => {
        const el = document.getElementById(hashPart);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavigateView = (view: ActiveView, hash?: string) => {
    if (view === 'cockpit') {
      navigatePath('/cockpit');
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
    // If user is ALREADY logged in, open PayPal Checkout directly for paid plan upgrades (or go to Cockpit for trial)
    if (authToken && authUser) {
      if (planName && planName !== '7-Day Free Trial') {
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  // If user visits /cockpit directly in URL bar while not logged in, open login popup automatically
  useEffect(() => {
    if (currentPath === '/cockpit' && !authChecking && !authToken) {
      setAuthNotice('Please register for a free 7-day trial or login first to access the Cloud Cockpit.');
      setAuthMode('login');
    }
  }, [currentPath, authChecking, authToken]);

  // Resolve current route
  const rawSlug = currentPath.replace(/^\//, '');
  const slugCandidate = rawSlug as LegalSlug;
  const activeLegalSlug: LegalSlug | null = LEGAL_SLUGS.includes(slugCandidate)
    ? slugCandidate
    : null;
  const activeSolution = !activeLegalSlug ? getSolutionBySlug(rawSlug) : null;
  const isAdmin = currentPath === '/admin';
  const isCockpit = currentPath === '/cockpit';
  const isBlogIndex = currentPath === '/blog';
  const blogSlugMatch = currentPath.startsWith('/blog/')
    ? currentPath.replace(/^\/blog\//, '')
    : null;
  const isBlog = isBlogIndex || Boolean(blogSlugMatch);
  const isHome = !isAdmin && !isCockpit && !isBlog && !activeLegalSlug && !activeSolution;

  // Dynamic On-Page SEO: <title>, <meta description>, robots, canonical, hreflang, OG/Twitter tags & JSON-LD
  useEffect(() => {
    const baseUrl = 'https://nexacopier.com';
    let title = 'NexaCopier – Cloud Trade Copier for MT4 & MT5';
    let desc =
      'One Trade. Every Account. Connected Instantly. Cloud Trade Copier for MT4, MT5, cTrader, DXtrade, Tradovate, NinjaTrader, Fortex, TradingView & more.';
    let canonical = `${baseUrl}/`;
    let ogImage = `${baseUrl}/og-image.jpg?v=2`;
    let robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
    let activeArticle: BlogPost | null = null;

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
    } else if (activeSolution) {
      title = `${activeSolution.title} | NexaCopier`;
      desc = activeSolution.metaDescription;
      canonical = `${baseUrl}/${activeSolution.slug}`;
    } else if (blogSlugMatch) {
      const post = liveBlogPosts.find((p) => p.slug === blogSlugMatch) || null;
      canonical = `${baseUrl}/blog/${blogSlugMatch}`;
      if (post) {
        activeArticle = post;
        title = `${post.title} | NexaCopier Blog`;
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

    // Dynamic Article / Solution + FAQPage + Speakable + BreadcrumbList JSON-LD
    const existingArticleLd = document.getElementById('nexa-article-ld');
    if (existingArticleLd) existingArticleLd.remove();
    if (activeArticle) {
      const script = document.createElement('script');
      script.id = 'nexa-article-ld';
      script.type = 'application/ld+json';
      script.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'BlogPosting',
            headline: activeArticle.title,
            description: activeArticle.metaDescription,
            image: ogImage,
            datePublished: '2026-12-15',
            dateModified: '2026-12-28',
            inLanguage: 'en-US',
            author: { '@type': 'Organization', name: activeArticle.author, url: `${baseUrl}/` },
            publisher: { '@id': `${baseUrl}/#organization` },
            speakable: {
              '@type': 'SpeakableSpecification',
              cssSelector: ['article h1', 'article h2', 'article p'],
            },
            mainEntityOfPage: canonical,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
              { '@type': 'ListItem', position: 2, name: 'Blog', item: `${baseUrl}/blog` },
              { '@type': 'ListItem', position: 3, name: activeArticle.title, item: canonical },
            ],
          },
        ],
      });
      document.head.appendChild(script);
    } else if (activeSolution) {
      const script = document.createElement('script');
      script.id = 'nexa-article-ld';
      script.type = 'application/ld+json';
      script.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'TechArticle',
            headline: activeSolution.title,
            description: activeSolution.metaDescription,
            image: ogImage,
            datePublished: '2026-12-20',
            dateModified: activeSolution.updatedDate,
            inLanguage: 'en-US',
            author: { '@id': `${baseUrl}/#organization` },
            publisher: { '@id': `${baseUrl}/#organization` },
            about: { '@id': `${baseUrl}/#software` },
            speakable: {
              '@type': 'SpeakableSpecification',
              cssSelector: ['.geo-direct-answer', '.geo-faq-item'],
            },
            mainEntityOfPage: canonical,
          },
          {
            '@type': 'FAQPage',
            mainEntity: activeSolution.faqs.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
              { '@type': 'ListItem', position: 2, name: activeSolution.navLabel, item: canonical },
            ],
          },
        ],
      });
      document.head.appendChild(script);
    }
  }, [isAdmin, isCockpit, isBlogIndex, blogSlugMatch, activeLegalSlug, activeSolution, liveBlogPosts]);

  const headerActiveView: ActiveView = isCockpit
    ? 'cockpit'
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
            onSelectPlatform={() => navigatePath('/cockpit')}
          />

          <HowToSection onLaunchCockpit={() => navigatePath('/cockpit')} />

          <CrossPlatformSyncSection
            onStartTrial={() => handleSelectPlanOrTrial('7-Day Free Trial')}
            onNavigatePath={navigatePath}
          />

          <LeadingCopierBanner />

          <PricingSection
            plans={livePricing}
            faqs={livePricingFaqs}
            onSelectPlan={(planName) => handleSelectPlanOrTrial(planName)}
          />

          <HaveQuestionsSection faqs={liveGeneralFaqs} />

          <TestimonialsMarquee />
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
            onContentChanged={fetchPublicContent}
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

        {activeSolution && (
          <SolutionLandingView
            solution={activeSolution}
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

        {(checkoutPlan || authToken) && (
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
