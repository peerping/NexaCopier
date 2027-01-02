import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export type ActiveView = 'home' | 'cockpit' | 'platforms' | 'blog' | 'legal';

interface HeaderProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  activeView: ActiveView;
  onNavigate: (view: ActiveView, hash?: string) => void;
  onOpenAuth: (mode: 'register' | 'login') => void;
  onPrefetch?: (target: 'cockpit' | 'platforms' | 'blog' | 'auth') => void;
  userEmail: string | null;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
  activeView,
  onNavigate,
  onOpenAuth,
  onPrefetch,
  userEmail,
  onLogout,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isHeroOverlay = activeView === 'home' && !scrolled;

  const navLinks = [
    { label: 'Cockpit', emoji: '🚀', prefetch: 'cockpit' as const, action: () => onNavigate('cockpit') },
    { label: 'Platforms', emoji: '🌐', prefetch: 'platforms' as const, action: () => onNavigate('platforms') },
    { label: 'How To', emoji: '📘', prefetch: undefined, action: () => onNavigate('home', '#how-to') },
    { label: 'Pricing', emoji: '💎', prefetch: undefined, action: () => onNavigate('home', '#pricing') },
    { label: 'Blog', emoji: '📝', prefetch: 'blog' as const, action: () => onNavigate('blog') },
  ];

  const handleLinkClick = (fn: () => void) => {
    fn();
    setMobileOpen(false);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        isHeroOverlay
          ? 'bg-transparent h-[84px]'
          : 'bg-white/85 dark:bg-[#080D0F]/85 backdrop-blur-xl border-b border-slate-200/70 dark:border-white/10 h-[72px] shadow-[0_8px_32px_rgba(0,0,0,0.08)]'
      }`}
    >
      <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
        {/* Left: Luxurious Brand Logo */}
        <button
          onClick={() => onNavigate('home')}
          className="cursor-pointer focus:outline-none"
          aria-label="NexaCopier Home"
        >
          <BrandLogo forceLightText={isHeroOverlay} />
        </button>

        {/* Center: Primary Navigation */}
        <nav className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-transparent bg-transparent">
          {navLinks.map((item) => {
            const isActive =
              (item.label === 'Cockpit' && activeView === 'cockpit') ||
              (item.label === 'Platforms' && activeView === 'platforms') ||
              (item.label === 'Blog' && activeView === 'blog');

            return (
              <button
                key={item.label}
                onMouseEnter={() => item.prefetch && onPrefetch?.(item.prefetch)}
                onTouchStart={() => item.prefetch && onPrefetch?.(item.prefetch)}
                onClick={() => handleLinkClick(item.action)}
                className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : isHeroOverlay
                    ? 'text-white/80 hover:text-white hover:bg-white/10'
                    : 'text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100/80 dark:hover:bg-white/5'
                }`}
              >
                <span className="text-[15px] leading-none">{item.emoji}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Theme Toggle Moon + Register for free + Login */}
        <div className="hidden lg:flex items-center gap-2.5">
          {/* Theme Mode Moon / Sun */}
          <button
            onClick={onToggleTheme}
            aria-label="Toggle theme mode"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`cursor-pointer w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all duration-200 border ${
              isHeroOverlay
                ? 'bg-white/8 border-white/15 hover:bg-white/15 text-white'
                : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-emerald-500/40'
            }`}
          >
            {theme === 'dark' ? '🌙' : '☀️'}
          </button>

          {userEmail ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('cockpit')}
                className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 transition"
              >
                <span>🟢</span>
                <span className="max-w-[140px] truncate">{userEmail}</span>
              </button>
              <button
                onClick={onLogout}
                className={`cursor-pointer px-3.5 py-2 rounded-full text-xs font-medium border transition ${
                  isHeroOverlay
                    ? 'border-white/20 text-white/80 hover:bg-white/10'
                    : 'border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                Sign out
              </button>
            </div>
          ) : (
            <>
              <button
                onMouseEnter={() => onPrefetch?.('auth')}
                onTouchStart={() => onPrefetch?.('auth')}
                onClick={() => onOpenAuth('login')}
                className={`cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 border ${
                  isHeroOverlay
                    ? 'border-white/20 text-white/90 hover:text-white hover:bg-white/10 hover:border-white/35'
                    : 'border-slate-300 dark:border-white/15 text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <span>🔐</span>
                <span>Login</span>
              </button>

              <button
                onMouseEnter={() => onPrefetch?.('auth')}
                onTouchStart={() => onPrefetch?.('auth')}
                onClick={() => onOpenAuth('register')}
                className="cursor-pointer inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold text-slate-950 bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] shadow-[0_0_24px_rgba(16,185,129,0.35)] hover:shadow-[0_0_32px_rgba(16,185,129,0.55)] transition-all duration-200"
              >
                <span>✨</span>
                <span>Register for free</span>
              </button>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex lg:hidden items-center gap-2">
          <button
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className={`cursor-pointer w-9 h-9 rounded-full flex items-center justify-center text-base border ${
              isHeroOverlay
                ? 'bg-white/10 border-white/15 text-white'
                : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10'
            }`}
          >
            {theme === 'dark' ? '🌙' : '☀️'}
          </button>
          <button
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className={`cursor-pointer p-2 rounded-xl border ${
              isHeroOverlay
                ? 'border-white/20 text-white bg-white/5'
                : 'border-slate-200 dark:border-white/10 text-slate-800 dark:text-white'
            }`}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white dark:bg-[#0B0F14] border-b border-slate-200 dark:border-white/10 px-4 py-5 space-y-3 shadow-2xl">
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((item) => (
              <button
                key={item.label}
                onClick={() => handleLinkClick(item.action)}
                className="cursor-pointer flex items-center gap-2.5 px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 text-slate-800 dark:text-white font-medium text-sm hover:bg-emerald-500/10 hover:text-emerald-500 transition"
              >
                <span>{item.emoji}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              onClick={() => {
                setMobileOpen(false);
                onOpenAuth('login');
              }}
              className="cursor-pointer flex-1 py-2.5 px-4 rounded-xl border border-slate-300 dark:border-white/15 text-slate-800 dark:text-white font-semibold text-sm"
            >
              🔐 Login
            </button>
            <button
              onClick={() => {
                setMobileOpen(false);
                onOpenAuth('register');
              }}
              className="cursor-pointer flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-semibold text-sm"
            >
              ✨ Register for free
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
