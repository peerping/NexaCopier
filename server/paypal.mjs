/**
 * PayPal Orders v2 REST API integration for NexaCopier.com
 * Supports both Live and Sandbox modes, plus easy future Stripe extension.
 */

export const PLAN_CATALOG = {
  Starter: {
    name: 'Starter',
    accountsLimit: 3,
    monthlyUsd: 19,
    annualUsd: 180, // $15/mo billed annually
  },
  'Pro Trader': {
    name: 'Pro Trader',
    accountsLimit: 15,
    monthlyUsd: 49,
    annualUsd: 468, // $39/mo billed annually
  },
  'Prop Firm Scale': {
    name: 'Prop Firm Scale',
    accountsLimit: 50,
    monthlyUsd: 119,
    annualUsd: 1140, // $95/mo billed annually
  },
};

function getPayPalBase(mode) {
  return String(mode || 'live').toLowerCase() === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';
}

export function resolvePayPalConfig(dbSettings = {}) {
  const clientId = String(
    process.env.PAYPAL_CLIENT_ID || dbSettings.paypalClientId || ''
  ).trim();
  const clientSecret = String(
    process.env.PAYPAL_CLIENT_SECRET || dbSettings.paypalClientSecret || ''
  ).trim();
  const mode = String(
    process.env.PAYPAL_MODE || dbSettings.paypalMode || 'live'
  )
    .trim()
    .toLowerCase();

  return {
    enabled: Boolean(clientId && clientSecret),
    clientId,
    clientSecret,
    mode: mode === 'sandbox' ? 'sandbox' : 'live',
  };
}

async function getAccessToken({ clientId, clientSecret, mode }) {
  const base = getPayPalBase(mode);
  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const res = await fetch(`${base}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    throw new Error(json.error_description || json.message || 'PayPal authentication failed');
  }
  return json.access_token;
}

export async function createPayPalOrder({
  config,
  planName,
  billingCycle = 'monthly',
  userEmail,
  returnUrl,
  cancelUrl,
}) {
  const plan = PLAN_CATALOG[planName] || PLAN_CATALOG['Pro Trader'];
  const isAnnual = String(billingCycle).toLowerCase() === 'annual';
  const amountValue = (isAnnual ? plan.annualUsd : plan.monthlyUsd).toFixed(2);
  const accessToken = await getAccessToken(config);
  const base = getPayPalBase(config.mode);

  const payload = {
    intent: 'CAPTURE',
    purchase_units: [
      {
        reference_id: `${plan.name.replace(/\s+/g, '_')}_${isAnnual ? 'ANNUAL' : 'MONTHLY'}`,
        description: `NexaCopier ${plan.name} Plan (${isAnnual ? 'Annual' : 'Monthly'} • Up to ${plan.accountsLimit} Accounts)`,
        custom_id: `${userEmail}|${plan.name}|${isAnnual ? 'annual' : 'monthly'}`,
        amount: {
          currency_code: 'USD',
          value: amountValue,
        },
      },
    ],
    application_context: {
      brand_name: 'NexaCopier.com',
      landing_page: 'LOGIN',
      user_action: 'PAY_NOW',
      return_url: returnUrl || 'https://nexacopier.com/cockpit?paypal=success',
      cancel_url: cancelUrl || 'https://nexacopier.com/cockpit?paypal=cancel',
    },
  };

  const res = await fetch(`${base}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.id) {
    throw new Error(json.message || 'Failed to create PayPal order');
  }

  const approveLink = Array.isArray(json.links)
    ? json.links.find((l) => l.rel === 'approve')?.href || ''
    : '';

  return {
    orderId: json.id,
    status: json.status,
    amountUsd: Number(amountValue),
    plan: plan.name,
    billingCycle: isAnnual ? 'annual' : 'monthly',
    accountsLimit: plan.accountsLimit,
    approveUrl: approveLink,
  };
}

export async function capturePayPalOrder({ config, orderId }) {
  const accessToken = await getAccessToken(config);
  const base = getPayPalBase(config.mode);

  const res = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Failed to capture PayPal payment');
  }

  const unit = json.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];
  const customId = capture?.custom_id || unit?.custom_id || '';
  const [, planFromOrder, cycleFromOrder] = customId.split('|');

  return {
    orderId: json.id,
    status: json.status,
    captureId: capture?.id || '',
    amountUsd: Number(capture?.amount?.value || unit?.amount?.value || 0),
    currency: capture?.amount?.currency_code || 'USD',
    payerEmail: json.payer?.email_address || '',
    planName: planFromOrder || '',
    billingCycle: cycleFromOrder || 'monthly',
  };
}
