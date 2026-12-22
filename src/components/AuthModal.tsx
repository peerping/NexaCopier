import React, { useState } from 'react';
import { X, Sparkles, Lock, Loader2, ShieldCheck, Mail, KeyRound, ArrowLeft } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export interface AuthUserProfile {
  id: string;
  name: string;
  email: string;
  plan: string;
  billing: string;
  status: string;
  accountsLimit: number;
  accountsUsed: number;
  isTrial?: boolean;
  trialDaysRemaining?: number;
  trialEndsAt?: string;
}

interface AuthModalProps {
  mode: 'register' | 'login' | null;
  selectedPlan?: string | null;
  notice?: string | null;
  onClose: () => void;
  onSwitchMode: (mode: 'register' | 'login') => void;
  onSuccess: (token: string, user: AuthUserProfile) => void;
}

type ResetStage = 'none' | 'forgot' | 'reset';

export const AuthModal: React.FC<AuthModalProps> = ({
  mode,
  selectedPlan,
  notice,
  onClose,
  onSwitchMode,
  onSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [resetStage, setResetStage] = useState<ResetStage>('none');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!mode) return null;

  const isRegister = mode === 'register' && resetStage === 'none';

  const resetAllResetState = () => {
    setResetStage('none');
    setResetCode('');
    setNewPassword('');
    setConfirmPassword('');
    setInfoMessage(null);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setError(null);
    setInfoMessage(null);
    setLoading(true);

    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const payload = isRegister
        ? {
            name: fullName.trim() || email.split('@')[0],
            email: email.trim(),
            password,
            plan: selectedPlan && selectedPlan !== '7-Day Free Trial' ? selectedPlan : 'Pro Trader',
          }
        : {
            email: email.trim(),
            password,
          };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok || !json.ok) {
        setError(json.error || 'Authentication failed. Please try again.');
        return;
      }

      setEmail('');
      setPassword('');
      setFullName('');
      onSuccess(json.token, json.user);
    } catch {
      setError('Cannot reach NexaCopier Cloud Auth server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError(null);
    setInfoMessage(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = await res.json();

      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not send reset code. Please try again.');
        return;
      }

      setInfoMessage(
        json.message || 'A 6-digit verification code has been sent to your email.'
      );
      setResetStage('reset');
    } catch {
      setError('Cannot reach NexaCopier Cloud Auth server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          code: resetCode.trim(),
          newPassword,
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not reset password. Please check your code.');
        return;
      }

      setEmail('');
      setPassword('');
      resetAllResetState();
      onSuccess(json.token, json.user);
    } catch {
      setError('Cannot reach NexaCopier Cloud Auth server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 p-7 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.55)] text-slate-900 dark:text-white">
        <button
          type="button"
          onClick={() => {
            resetAllResetState();
            onClose();
          }}
          aria-label="Close modal"
          className="cursor-pointer absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-5">
          <BrandLogo size="sm" />
          <h3 className="mt-4 text-2xl font-extrabold tracking-tight">
            {resetStage === 'forgot'
              ? 'Forgot Your Password?'
              : resetStage === 'reset'
              ? 'Enter 6-Digit Reset Code'
              : isRegister
              ? 'Start Your 7-Day Free Trial'
              : 'Welcome Back to NexaCopier'}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {resetStage === 'forgot'
              ? 'Enter your account email and we will send you a 6-digit verification code.'
              : resetStage === 'reset'
              ? `Check your inbox (${email}) for the 6-digit code and set your new password.`
              : isRegister
              ? 'Full Cloud Cockpit & MT4/MT5 account login — free for 7 days, no credit card required.'
              : 'Sign in with your email to access your Cloud Trade Copier Cockpit.'}
          </p>

          {isRegister && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>7 Days Free Trial • $0 Due Today • No Payment Needed</span>
            </div>
          )}
        </div>

        {notice && resetStage === 'none' && (
          <div className="mb-4 rounded-xl bg-amber-500/12 border border-amber-500/30 px-4 py-2.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
            {notice}
          </div>
        )}

        {infoMessage && (
          <div className="mb-4 rounded-xl bg-emerald-500/12 border border-emerald-500/30 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {infoMessage}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/12 border border-rose-500/30 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* FORGOT PASSWORD STEP 1: Request 6-digit code */}
        {resetStage === 'forgot' && (
          <form onSubmit={handleRequestResetCode} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Registered Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="cursor-pointer w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_0_25px_rgba(16,185,129,0.35)] transition disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending Reset Code...</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  <span>Send 6-Digit Reset Code</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={resetAllResetState}
              className="cursor-pointer w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-emerald-500 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </button>
          </form>
        )}

        {/* FORGOT PASSWORD STEP 2: Verify code + Set new password */}
        {resetStage === 'reset' && (
          <form onSubmit={handleConfirmPasswordReset} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-3 text-center text-lg font-mono font-bold tracking-[0.35em]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="cursor-pointer w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_0_25px_rgba(16,185,129,0.35)] transition disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Reset Password &amp; Sign In</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={resetAllResetState}
                className="cursor-pointer inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-emerald-500 font-semibold"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setResetStage('forgot');
                }}
                className="cursor-pointer text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
              >
                Resend code
              </button>
            </div>
          </form>
        )}

        {/* STANDARD LOGIN / REGISTER FORM */}
        {resetStage === 'none' && (
          <>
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
                  placeholder="you@example.com"
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-3 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Password
                  </label>
                  {!isRegister && (
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setInfoMessage(null);
                        setResetStage('forgot');
                      }}
                      className="cursor-pointer text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#070A0F] border border-slate-200 dark:border-white/15 focus:border-emerald-500 focus:outline-none px-4 py-3 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="cursor-pointer w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_0_25px_rgba(16,185,129,0.35)] transition disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRegister ? 'Activating 7-Day Free Trial...' : 'Signing In...'}</span>
                  </>
                ) : isRegister ? (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Start Free Trial &amp; Open Cockpit</span>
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
                    onClick={() => {
                      setError(null);
                      onSwitchMode('login');
                    }}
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
                    onClick={() => {
                      setError(null);
                      onSwitchMode('register');
                    }}
                    className="cursor-pointer text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                  >
                    Start 7-Day Free Trial (No Payment)
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
