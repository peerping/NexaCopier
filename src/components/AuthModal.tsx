import React, { useState } from 'react';
import { X, Sparkles, Lock } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface AuthModalProps {
  mode: 'register' | 'login' | null;
  selectedPlan?: string | null;
  onClose: () => void;
  onSwitchMode: (mode: 'register' | 'login') => void;
  onSuccess: (email: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  mode,
  selectedPlan,
  onClose,
  onSwitchMode,
  onSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  if (!mode) return null;

  const isRegister = mode === 'register';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    onSuccess(email.trim());
    setEmail('');
    setPassword('');
    setFullName('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 p-7 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.55)] text-slate-900 dark:text-white">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="cursor-pointer absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-6">
          <BrandLogo size="sm" />
          <h3 className="mt-4 text-2xl font-extrabold tracking-tight">
            {isRegister ? 'Start Your 7-Day Free Trial' : 'Welcome Back to NexaCopier'}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isRegister
              ? selectedPlan
                ? `Selected plan: ${selectedPlan} — full cloud access free for 7 days.`
                : 'Connect MT4, MT5, cTrader, DXtrade, Tradovate & more in 60 seconds.'
              : 'Sign in to access your Cloud Trade Copier Cockpit.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-3 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="trader@nexacopier.com"
              className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-3 text-sm"
            />
          </div>

          <button
            type="submit"
            className="cursor-pointer w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_0_25px_rgba(16,185,129,0.35)] transition"
          >
            {isRegister ? (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Create Free Account &amp; Launch Cockpit</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Sign In to Cockpit</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
          {isRegister ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => onSwitchMode('login')}
                className="cursor-pointer text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
              >
                Login
              </button>
            </>
          ) : (
            <>
              New to NexaCopier?{' '}
              <button
                type="button"
                onClick={() => onSwitchMode('register')}
                className="cursor-pointer text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
              >
                Register for free (7-Day Trial)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
