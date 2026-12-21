import React, { useEffect, useRef, useState } from 'react';
import { X, Check, ShieldCheck, CreditCard, Loader2, Sparkles, Lock } from 'lucide-react';
import { AuthUserProfile } from './AuthModal';

interface PayPalCheckoutModalProps {
  open: boolean;
  initialPlan?: string;
  authToken: string | null;
  authUser: AuthUserProfile | null;
  onClose: () => void;
  onUpgraded: (user: AuthUserProfile, message: string) => void;
}

interface PlanOption {
  name: 'Starter' | 'Pro Trader' | 'Prop Firm Scale';
  accountsLimit: number;
  monthlyUsd: number;
  annualUsd: number;
  highlight?: string;
}

const PLAN_OPTIONS: PlanOption[] = [
  { name: 'Starter', accountsLimit: 2, monthlyUsd: 19, annualUsd: 180 },
  { name: 'Pro Trader', accountsLimit: 10, monthlyUsd: 49, annualUsd: 468, highlight: 'Most Popular' },
  { name: 'Prop Firm Scale', accountsLimit: 30, monthlyUsd: 99, annualUsd: 948, highlight: 'Best Value' },
];

declare global {
  interface Window {
    paypal?: {
      Buttons: (config: {
        style?: Record<string, unknown>;
        createOrder: () => Promise<string>;
        onApprove: (data: { orderID: string }) => Promise<void>;
        onError?: (err: unknown) => void;
        onCancel?: () => void;
      }) => { render: (container: HTMLElement) => Promise<void>; close?: () => void };
    };
  }
}

interface CachedPayPalConfig {
  enabled: boolean;
  clientId: string;
  mode: 'live' | 'sandbox';
}

let cachedPayPalConfig: CachedPayPalConfig | null = null;
let configPromise: Promise<CachedPayPalConfig> | null = null;
let sdkLoadPromise: Promise<boolean> | null = null;

function fetchPayPalConfigCached(): Promise<CachedPayPalConfig> {
  if (cachedPayPalConfig) return Promise.resolve(cachedPayPalConfig);
  if (configPromise) return configPromise;
  configPromise = fetch('/api/payments/config')
    .then((r) => r.json())
    .then((json) => {
      const cfg: CachedPayPalConfig = {
        enabled: Boolean(json?.paypalEnabled && json?.paypalClientId),
        clientId: String(json?.paypalClientId || ''),
        mode: json?.paypalMode === 'sandbox' ? 'sandbox' : 'live',
      };
      cachedPayPalConfig = cfg;
      if (cfg.enabled && cfg.clientId) {
        preloadPayPalSdk(cfg.clientId);
      }
      return cfg;
    })
    .catch(() => ({ enabled: false, clientId: '', mode: 'live' as const }));
  return configPromise;
}

function preloadPayPalSdk(clientId: string): Promise<boolean> {
  if (!clientId) return Promise.resolve(false);
  if (window.paypal) return Promise.resolve(true);
  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = new Promise((resolve) => {
    const existing = document.getElementById('nexa-paypal-sdk') as HTMLScriptElement | null;
    if (existing && existing.dataset.clientId === clientId) {
      if (window.paypal) return resolve(true);
      existing.addEventListener('load', () => resolve(true), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    if (existing) existing.remove();

    const script = document.createElement('script');
    script.id = 'nexa-paypal-sdk';
    script.dataset.clientId = clientId;
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
      clientId
    )}&currency=USD&intent=capture&disable-funding=paylater,venmo`;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      sdkLoadPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return sdkLoadPromise;
}

export const PayPalCheckoutModal: React.FC<PayPalCheckoutModalProps> = ({
  open,
  initialPlan,
  authToken,
  authUser,
  onClose,
  onUpgraded,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanOption['name']>('Pro Trader');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [configLoading, setConfigLoading] = useState(!cachedPayPalConfig);
  const [paypalEnabled, setPaypalEnabled] = useState(Boolean(cachedPayPalConfig?.enabled));
  const [paypalClientId, setPaypalClientId] = useState(cachedPayPalConfig?.clientId || '');
  const [paypalMode, setPaypalMode] = useState<'live' | 'sandbox'>(cachedPayPalConfig?.mode || 'live');
  const [sdkReady, setSdkReady] = useState(Boolean(typeof window !== 'undefined' && window.paypal));
  const [buttonsRendered, setButtonsRendered] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const buttonsContainerRef = useRef<HTMLDivElement>(null);
  const selectedPlanRef = useRef(selectedPlan);
  const billingCycleRef = useRef(billingCycle);
  const onUpgradedRef = useRef(onUpgraded);

  selectedPlanRef.current = selectedPlan;
  billingCycleRef.current = billingCycle;
  onUpgradedRef.current = onUpgraded;

  // Warm up PayPal config & SDK in the background as soon as the user is signed in (0ms wait when opening modal!)
  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    fetchPayPalConfigCached().then((cfg) => {
      if (cancelled) return;
      setPaypalEnabled(cfg.enabled);
      setPaypalClientId(cfg.clientId);
      setPaypalMode(cfg.mode);
      setConfigLoading(false);
      if (cfg.enabled && cfg.clientId) {
        preloadPayPalSdk(cfg.clientId).then((ok) => {
          if (!cancelled && ok) setSdkReady(true);
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  useEffect(() => {
    if (initialPlan === 'Starter' || initialPlan === 'Pro Trader' || initialPlan === 'Prop Firm Scale') {
      setSelectedPlan(initialPlan);
    }
  }, [initialPlan, open]);

  // Reset transient error/success state when modal opens
  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!cachedPayPalConfig) {
      setConfigLoading(true);
      fetchPayPalConfigCached().then((cfg) => {
        setPaypalEnabled(cfg.enabled);
        setPaypalClientId(cfg.clientId);
        setPaypalMode(cfg.mode);
        setConfigLoading(false);
        if (cfg.enabled && cfg.clientId) {
          preloadPayPalSdk(cfg.clientId).then((ok) => {
            if (ok) setSdkReady(true);
          });
        }
      });
    } else if (paypalEnabled && paypalClientId && !sdkReady) {
      preloadPayPalSdk(paypalClientId).then((ok) => {
        if (ok) setSdkReady(true);
      });
    }
  }, [open, paypalEnabled, paypalClientId, sdkReady]);

  // Render official PayPal Buttons cleanly once config + SDK + container are mounted
  // Uses refs for selectedPlan, billingCycle, and onUpgraded so switching plans NEVER tears down or blanks the PayPal buttons!
  useEffect(() => {
    if (
      !open ||
      configLoading ||
      !paypalEnabled ||
      !sdkReady ||
      !window.paypal ||
      !buttonsContainerRef.current ||
      !authToken ||
      successMsg
    ) {
      return;
    }

    let cancelled = false;
    const container = buttonsContainerRef.current;
    container.innerHTML = '';
    setButtonsRendered(false);

    const buttons = window.paypal.Buttons({
      style: {
        layout: 'vertical',
        color: 'gold',
        shape: 'rect',
        label: 'paypal',
        height: 44,
      },
      createOrder: async () => {
        setErrorMsg(null);
        const res = await fetch('/api/payments/paypal/create-order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            plan: selectedPlanRef.current,
            billingCycle: billingCycleRef.current,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok || !json.orderId) {
          throw new Error(json.error || 'Unable to start PayPal checkout.');
        }
        return json.orderId;
      },
      onApprove: async (data) => {
        setProcessing(true);
        setErrorMsg(null);
        try {
          const res = await fetch('/api/payments/paypal/capture-order', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              orderId: data.orderID,
              plan: selectedPlanRef.current,
              billingCycle: billingCycleRef.current,
            }),
          });
          const json = await res.json();
          if (!res.ok || !json.ok || !json.user) {
            throw new Error(json.error || 'Payment capture failed.');
          }
          const msg = json.message || `Upgraded to ${selectedPlanRef.current}!`;
          setSuccessMsg(msg);
          onUpgradedRef.current(json.user, msg);
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Payment capture failed.');
        } finally {
          setProcessing(false);
        }
      },
      onCancel: () => {
        setErrorMsg('PayPal checkout was cancelled. No charge was made.');
      },
      onError: () => {
        setErrorMsg('PayPal checkout encountered an error. Please try again.');
      },
    });

    buttons
      .render(container)
      .then(() => {
        if (!cancelled) setButtonsRendered(true);
      })
      .catch(() => {
        if (!cancelled) setButtonsRendered(false);
      });

    return () => {
      cancelled = true;
      try {
        buttons.close?.();
      } catch {
        // ignore cleanup error
      }
      container.innerHTML = '';
    };
  }, [open, configLoading, paypalEnabled, sdkReady, authToken, successMsg]);

  if (!open) return null;

  const currentPlan = PLAN_OPTIONS.find((p) => p.name === selectedPlan) || PLAN_OPTIONS[1];
  const dueNow = billingCycle === 'annual' ? currentPlan.annualUsd : currentPlan.monthlyUsd;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0C1017] border border-slate-200 dark:border-white/15 p-5 sm:p-7 shadow-2xl text-slate-900 dark:text-white">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close checkout"
          className="cursor-pointer absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="pr-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
            <Sparkles className="w-3.5 h-3.5" />
            Instant Plan Upgrade
          </span>
          <h3 className="mt-3 text-xl sm:text-2xl font-extrabold tracking-tight">
            Upgrade Your NexaCopier Plan
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {authUser?.email ? `Account: ${authUser.email}` : 'Unlock more Master & Slave cloud slots instantly.'}
          </p>
        </div>

        {/* Billing Cycle Toggle */}
        <div className="mt-5 flex items-center justify-between gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`cursor-pointer flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition ${
              billingCycle === 'monthly'
                ? 'bg-white dark:bg-emerald-500 text-slate-900 dark:text-slate-950 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('annual')}
            className={`cursor-pointer flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition ${
              billingCycle === 'annual'
                ? 'bg-white dark:bg-emerald-500 text-slate-900 dark:text-slate-950 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Annual Billing <span className="text-emerald-600 dark:text-emerald-950 ml-1">(-20%)</span>
          </button>
        </div>

        {/* Plan Selector Cards */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {PLAN_OPTIONS.map((p) => {
            const active = selectedPlan === p.name;
            const price = billingCycle === 'annual' ? Math.round(p.annualUsd / 12) : p.monthlyUsd;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => setSelectedPlan(p.name)}
                className={`cursor-pointer text-left rounded-2xl p-3.5 border transition ${
                  active
                    ? 'bg-emerald-500/12 border-emerald-500 ring-1 ring-emerald-500/30'
                    : 'bg-slate-50 dark:bg-[#080C12] border-slate-200 dark:border-white/10 hover:border-emerald-500/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {p.name}
                  </span>
                  {active && <Check className="w-4 h-4 text-emerald-500" />}
                </div>
                <div className="mt-2 text-xl font-extrabold font-mono text-slate-900 dark:text-white">
                  ${price}
                  <span className="text-xs font-sans font-normal text-slate-400">/mo</span>
                </div>
                <div className="mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {p.accountsLimit} accounts • ${(price / p.accountsLimit).toFixed(2)}/acct
                </div>
              </button>
            );
          })}
        </div>

        {/* Order Summary */}
        <div className="mt-4 rounded-2xl bg-slate-50 dark:bg-[#080C12] border border-slate-200 dark:border-white/10 p-4 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold">
              {currentPlan.name} ({billingCycle === 'annual' ? 'Annual' : 'Monthly'})
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Instant unlock • Up to {currentPlan.accountsLimit} Master &amp; Slave accounts
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
              ${dueNow.toFixed(2)}
            </div>
            <div className="text-[11px] text-slate-400">USD total</div>
          </div>
        </div>

        {/* Error / Success Messages */}
        {errorMsg && (
          <div className="mt-4 rounded-xl bg-rose-500/12 border border-rose-500/30 px-4 py-3 text-xs sm:text-sm font-medium text-rose-600 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="mt-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 px-4 py-4 text-sm font-bold text-emerald-700 dark:text-emerald-300 space-y-3">
            <div>🎉 {successMsg}</div>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
            >
              Return to Cloud Cockpit
            </button>
          </div>
        )}

        {/* Payment Methods Area */}
        {!successMsg && (
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span>Pay with PayPal or Card</span>
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <Lock className="w-3.5 h-3.5" />
                {paypalMode === 'sandbox' ? 'Sandbox Mode' : 'Live SSL Checkout'}
              </span>
            </div>

            {configLoading || processing ? (
              <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-emerald-500" />
                <span>{processing ? 'Activating your upgraded plan...' : 'Loading PayPal Checkout...'}</span>
              </div>
            ) : paypalEnabled ? (
              <div className="rounded-2xl bg-white p-3.5 border border-slate-200 relative min-h-[124px] overflow-hidden">
                {!buttonsRendered && (
                  <div className="absolute inset-0 p-3.5 flex flex-col justify-center gap-2.5 bg-white z-10">
                    <div className="h-11 rounded-lg bg-slate-100 animate-pulse" />
                    <div className="h-11 rounded-lg bg-slate-100 animate-pulse" />
                  </div>
                )}
                <div
                  ref={buttonsContainerRef}
                  className={`transition-opacity duration-300 ${
                    buttonsRendered ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </div>
            ) : (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
                <div className="font-bold mb-1">PayPal Gateway Ready to Activate</div>
                <p className="opacity-90">
                  Admin: paste your PayPal <strong>Client ID</strong> and <strong>Client Secret</strong>{' '}
                  in <strong>/admin → Settings → Payment Gateways</strong> to enable live PayPal &amp;
                  card checkout immediately.
                </p>
              </div>
            )}

            {/* Future Stripe Slot */}
            <div className="flex items-center justify-between rounded-xl border border-dashed border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-2 font-semibold">
                <CreditCard className="w-4 h-4" />
                Stripe Direct Card Checkout
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-[10px] font-bold uppercase">
                Ready for Future
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Encrypted checkout via PayPal Orders v2. Cancel or switch plans anytime.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
