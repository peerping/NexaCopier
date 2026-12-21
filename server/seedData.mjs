export const SEED_DATA = {
  settings: {
    siteName: 'NexaCopier.com',
    supportEmail: 'support@nexacopier.com',
    trialDays: 7,
    cloudStatusText: 'All Cloud Nodes Operational • 99.99% Uptime',
    maintenanceMode: false,
    adminEmail: 'admin@nexacopier.com',
  },
  users: [
    {
      id: 'usr-101',
      name: 'Alex Morgan',
      email: 'alex.morgan@propdesk.io',
      plan: 'Pro Trader',
      billing: 'Annual',
      status: 'Active',
      accountsUsed: 11,
      accountsLimit: 15,
      joinedAt: '2026-11-14',
      mrr: 39,
    },
    {
      id: 'usr-102',
      name: 'Priya Sharma',
      email: 'priya@quantedge.in',
      plan: 'Prop Firm Scale',
      billing: 'Monthly',
      status: 'Active',
      accountsUsed: 34,
      accountsLimit: 50,
      joinedAt: '2026-11-28',
      mrr: 119,
    },
    {
      id: 'usr-103',
      name: 'Marcus Weber',
      email: 'm.weber@fxsignals.de',
      plan: 'Starter',
      billing: 'Annual',
      status: 'Active',
      accountsUsed: 3,
      accountsLimit: 3,
      joinedAt: '2026-12-03',
      mrr: 15,
    },
    {
      id: 'usr-104',
      name: 'Liam O’Connor',
      email: 'liam@fundedflow.co.uk',
      plan: 'Pro Trader',
      billing: 'Trial',
      status: 'Trial',
      accountsUsed: 4,
      accountsLimit: 15,
      joinedAt: '2026-12-14',
      mrr: 0,
    },
  ],
  accounts: [
    {
      id: 'acc-1',
      ownerEmail: 'alex.morgan@propdesk.io',
      nickname: 'FTMO Main Signal',
      role: 'Master',
      platform: 'MetaTrader 5',
      brokerServer: 'FTMO-Server3',
      loginId: '88294102',
      equity: 106120.5,
      enabled: true,
      status: 'Connected',
      latencyMs: 9,
    },
    {
      id: 'acc-2',
      ownerEmail: 'alex.morgan@propdesk.io',
      nickname: 'cTrader Funded #1',
      role: 'Slave',
      platform: 'cTrader',
      brokerServer: 'ICMarkets-cTrader-Live',
      loginId: '10488219',
      equity: 202540.0,
      enabled: true,
      status: 'Connected',
      latencyMs: 10,
    },
    {
      id: 'acc-3',
      ownerEmail: 'priya@quantedge.in',
      nickname: 'DXtrade Institutional',
      role: 'Slave',
      platform: 'DXtrade',
      brokerServer: 'FTMO-DXtrade-Live',
      loginId: '20941580',
      equity: 50635.25,
      enabled: true,
      status: 'Connected',
      latencyMs: 12,
    },
    {
      id: 'acc-4',
      ownerEmail: 'priya@quantedge.in',
      nickname: 'Tradovate Futures Mirror',
      role: 'Slave',
      platform: 'Tradovate',
      brokerServer: 'Tradovate-Live-CME',
      loginId: '31800441',
      equity: 150000.0,
      enabled: false,
      status: 'Inactive',
      latencyMs: 11,
    },
  ],
  pricing: [
    {
      id: 'starter',
      name: 'Starter',
      tagline: 'Perfect for individual traders mirroring personal & evaluation accounts.',
      monthlyPrice: 19,
      annualPrice: 15,
      accounts: '2 Connected Accounts',
      accountCount: 2,
      popular: false,
      features: [
        '1 Master + 1 Slave Cloud Accounts',
        'MT4, MT5, cTrader & DXtrade Supported',
        'Sub-20ms Cloud Execution (No VPS)',
        'Fixed Lot & Risk % Multiplier',
        'Auto Symbol Mapping',
        'Email & Ticket Support',
      ],
      cta: 'Start 7-Day Free Trial',
    },
    {
      id: 'pro',
      name: 'Pro Trader',
      tagline: 'Built for multi-funded prop traders & cross-platform automation.',
      monthlyPrice: 49,
      annualPrice: 39,
      accounts: 'Up to 10 Connected Accounts',
      accountCount: 10,
      popular: true,
      features: [
        'Unlimited Masters & up to 10 Accounts',
        'All 10+ Platforms (incl. Tradovate, NinjaTrader, Fortex)',
        'Sub-20ms Cloud Execution (No VPS)',
        'Fixed Lot & Risk % Multiplier',
        'Auto Symbol Mapping',
        'Email & Ticket Support',
      ],
      cta: 'Start 7-Day Free Trial',
    },
    {
      id: 'scale',
      name: 'Prop Firm Scale',
      tagline: 'High-volume institutional cloud copying for signal rooms & account managers.',
      monthlyPrice: 99,
      annualPrice: 79,
      accounts: 'Up to 30 Simultaneous Accounts',
      accountCount: 30,
      popular: false,
      features: [
        'Up to 30 Simultaneous Cloud Accounts',
        'All 10+ Platforms (incl. Tradovate, NinjaTrader, Fortex)',
        'Multi-Master Groups & Reverse Copying',
        'Sub-20ms Ultra-Low Latency Routing',
        'Auto Symbol Mapping',
        'Email & Ticket Support',
      ],
      cta: 'Start 7-Day Free Trial',
    },
  ],
  inquiries: [
    {
      id: 'inq-1',
      name: 'David Chen',
      phone: '+44 7700 900123',
      email: 'david.chen@alphadesk.co.uk',
      subject: 'Enterprise / White-Label Pricing',
      message: 'We manage 120 funded accounts across MT5 and cTrader. Can we get a dedicated LD4 cluster?',
      status: 'New',
      createdAt: '2026-12-16 11:15:00',
    },
    {
      id: 'inq-2',
      name: 'Elena Rostova',
      phone: '+1 312 555 0194',
      email: 'elena@futuresflow.com',
      subject: 'TradingView Webhook Automation',
      message: 'Do you support bracket orders (SL + TP) from TradingView alerts into Tradovate?',
      status: 'Replied',
      createdAt: '2026-12-15 18:42:00',
    },
  ],
  blog: [
    {
      slug: 'best-cloud-trade-copier-mt4-mt5-no-vps-2026',
      tag: 'Cloud Copier',
      title: 'Best Cloud Trade Copier for MT4 & MT5 Without a VPS (2026 Guide)',
      metaDescription:
        'Compare cloud trade copiers vs Windows VPS EAs in 2026. Copy trades across MT4, MT5, cTrader, and DXtrade in under 20ms with zero VPS and a 7-day free trial.',
      bannerImage: '/blog/cloud-trade-copier-mt4-mt5.jpg',
      bannerAlt: 'High-speed Equinix cloud server racks powering sub-20ms MT4 and MT5 trade copying',
      readTime: '6 min read',
      date: 'December 21, 2026',
      author: 'NexaCopier Cloud Engineering',
      excerpt:
        'Discover why professional Forex and funded traders are replacing fragile Windows VPS setups and local Expert Advisors with 100% cloud-hosted MT4 & MT5 trade copying under 20ms.',
      sections: [
        {
          heading: 'What Is a Cloud Trade Copier and Why Traders Are Ditching Windows VPS?',
          paragraphs: [
            'For over a decade, copying trades between MetaTrader 4 (MT4) and MetaTrader 5 (MT5) accounts meant renting an expensive Windows VPS, opening multiple desktop terminals, installing fragile Expert Advisors (EAs) onto every chart, and praying Windows Update never rebooted during London or New York market open.',
            'A modern cloud trade copier eliminates that entire headache. Instead of running software on your laptop or maintaining a $40–$60/month VPS, NexaCopier hosts every Master and Slave connection directly inside collocated institutional cloud clusters. Even when you place a trade from the MetaTrader mobile app on your phone—or if your home internet disconnects—your trades continue replicating 24/7 with zero downtime.',
          ],
        },
        {
          heading: 'How NexaCopier Delivers Sub-20ms Execution Across MT4 & MT5',
          paragraphs: [
            'Speed is everything during high-volatility releases like NFP, CPI, or FOMC. Polling-based copiers check account history every few seconds, causing painful slippage and missed partial closes between your Master and Slave accounts.',
            'NexaCopier uses persistent, event-driven cloud connectors hosted in Equinix LD4 (London), NY4 (New York), and TY3 (Tokyo)—the same financial data centers used by Tier-1 liquidity providers and top Forex brokers. The moment your Master executes an entry, modifies a Stop Loss or Take Profit, or closes a partial position, NexaCopier broadcasts the normalized order simultaneously to every linked Slave in under 20 milliseconds.',
          ],
        },
        {
          heading: '1 Master to Many Slaves: Scaling From 2 to 30 Simultaneous Accounts',
          paragraphs: [
            'Whether you are mirroring one personal account to a funded challenge or managing a full desk of 30 client and prop firm accounts, NexaCopier scales cleanly from a single Cloud Cockpit.',
            'Connect 1 Master to 1 Slave, 1 Master to 10 Slaves, or run Multi-Master groups and Reverse Copying across MT4, MT5, cTrader, DXtrade, Tradovate, NinjaTrader, Fortex, TradingView, LMax, and FXCM. Every Slave account operates independently with its own risk multiplier, lot sizing, and drawdown protection.',
          ],
        },
        {
          heading: 'Transparent Pricing vs. Hidden VPS + EA Costs in 2026',
          paragraphs: [
            'Traditional local trade copiers look cheap upfront until you add Windows VPS hosting ($30–$60/mo), EA license renewals, and hours lost troubleshooting disconnected terminals. NexaCopier bundles all cloud infrastructure into three simple tiers with zero setup fees and 20% off annual billing: Starter at $19/month for 2 accounts ($9.50/acct), Pro Trader at $49/month for up to 10 accounts ($4.90/acct), and Prop Firm Scale at $99/month for up to 30 simultaneous accounts ($3.30/acct).',
            'You can pay seamlessly with PayPal or any major Credit/Debit Card via SSL-encrypted checkout, and cancel or switch plans anytime in one click with zero lock-in.',
          ],
        },
        {
          heading: 'How to Launch Your First Cloud Copier in 3 Minutes (7-Day Free Trial)',
          paragraphs: [
            'Getting started takes less than three minutes and requires no credit card. Create your free NexaCopier account to unlock a full 7-Day Free Trial (1 Master + 1 Slave), select your broker server from 200+ pre-loaded global brokers (or type any custom server name), enter your MT4 or MT5 login credentials, and toggle Copy Active.',
            'Your credentials are encrypted with AES-256 at rest and TLS 1.3 in transit—NexaCopier never has withdrawal access to your trading funds, giving you institutional-grade automation with total peace of mind.',
          ],
        },
      ],
      takeaways: [
        'Zero VPS, zero Expert Advisors, and zero desktop terminals required—100% cloud hosted.',
        'Sub-20ms parallel execution across MT4, MT5, cTrader, DXtrade, Tradovate & more.',
        'Transparent plans starting at $19/mo (Starter), $49/mo (Pro Trader), and $99/mo (Prop Firm Scale).',
        'Start with a free 7-Day Trial (1 Master + 1 Slave) with $0 due today.',
      ],
    },
    {
      slug: 'how-to-copy-trades-across-multiple-prop-firm-accounts-safely',
      tag: 'Prop Firms',
      title: 'How to Copy Trades Across Multiple Prop Firm Accounts Safely in 2026',
      metaDescription:
        'Scale FTMO, FundedNext, The5ers, and multi-broker funded accounts safely. Learn risk % multipliers, daily drawdown equity guards, and cloud copy trading rules.',
      bannerImage: '/blog/prop-firm-multi-account-copier.jpg',
      bannerAlt: 'Live candlestick trading chart with moving averages for prop firm risk management',
      readTime: '6 min read',
      date: 'December 18, 2026',
      author: 'NexaCopier Risk & Prop Desk Team',
      excerpt:
        'Learn how funded traders scale one disciplined Master strategy across 5, 10, or 30 prop firm accounts using Risk % multipliers, Equity Ratio auto-scaling, and daily drawdown guards.',
      sections: [
        {
          heading: 'Why Funded Traders Copy One Master Strategy Across Multiple Prop Firms',
          paragraphs: [
            'Passing a single $100,000 funded challenge is impressive, but relying on one prop firm creates single-firm payout risk. Top funded traders in 2026 diversify their capital across multiple prop firms—such as FTMO, FundedNext, The5ers, Alpha Capital, and futures firms on Tradovate or DXtrade.',
            'Trying to click Buy or Sell manually on 5 to 15 accounts at once inevitably causes missed fills, inconsistent Stop Losses, and emotional revenge trading. By executing your A+ setups on a single Master account and letting NexaCopier mirror every entry and exit automatically, your discipline scales effortlessly without doubling your screen time.',
          ],
        },
        {
          heading: 'Are Cloud Trade Copiers Allowed by Prop Firms in 2026?',
          paragraphs: [
            'Most major prop firms explicitly allow you to copy trades between your own personal and funded accounts, provided you are trading your own strategy rather than mirroring a third-party mass signal service that places identical trades for hundreds of unrelated users.',
            'Because NexaCopier connects your own Master account directly to your own Slave accounts—and supports per-account lot sizing, symbol filtering, and optional execution offsets—you maintain full ownership of your strategy while keeping each evaluation compliant with its firm-specific rules.',
          ],
        },
        {
          heading: 'Per-Account Risk Management: Lot Multiplier, Risk % & Equity Ratio',
          paragraphs: [
            'Funded accounts rarely have the exact same balance or drawdown rules. You might trade a $10,000 personal Master account while copying to a $50,000 evaluation, a $100,000 funded account, and a $200,000 scaling account simultaneously.',
            'Inside the NexaCopier Cloud Cockpit, each Slave account gets its own precision sizing engine: choose Fixed Lot for strict size caps, Lot Multiplier (e.g., 0.5x or 2.0x) for direct scaling, Risk % per Trade to risk an exact percentage of equity on every setup, or Equity Ratio auto-scaling so lot sizes automatically adjust as your funded accounts grow.',
          ],
        },
        {
          heading: 'Protecting Your Daily Drawdown With Automated Equity Guards',
          paragraphs: [
            'The number-one reason traders lose funded accounts is breaching a 4% or 5% daily drawdown limit during an unexpected news spike. Relying on willpower to step away after two losing trades rarely works in fast markets.',
            'NexaCopier lets you configure an automated Equity Protector on every Slave account. If an account approaches your chosen daily drawdown threshold, the cloud engine automatically pauses new copied orders on that account—protecting your funded status while your other accounts continue running smoothly.',
          ],
        },
        {
          heading: 'Choosing the Right NexaCopier Plan for Your Funded Account Portfolio',
          paragraphs: [
            'Start risk-free with our 7-Day Free Trial (1 Master + 1 Slave) to test live execution speed on your demo or evaluation accounts. Once you are ready to scale, upgrade in seconds via PayPal or Card:',
            'Starter ($19/mo) covers 2 accounts ($9.50/acct) for solo evaluation mirroring; Pro Trader ($49/mo) unlocks Unlimited Masters and up to 10 accounts ($4.90/acct) across all 10+ platforms; and Prop Firm Scale ($99/mo) powers up to 30 simultaneous accounts ($3.30/acct) with Multi-Master Groups and Reverse Copying for serious funded desks.',
          ],
        },
      ],
      takeaways: [
        'Diversify across multiple prop firms while executing cleanly from a single Master account.',
        'Customize every Slave independently with Fixed Lot, Lot Multiplier, Risk %, or Equity Ratio.',
        'Use automated daily drawdown protection to safeguard funded evaluations during volatile sessions.',
        'Scale up to 10 accounts on Pro Trader ($49/mo) or 30 accounts on Prop Firm Scale ($99/mo).',
      ],
    },
    {
      slug: 'mt4-to-mt5-trade-copier-cross-broker-symbol-mapping-guide',
      tag: 'Cross-Platform',
      title: 'MT4 to MT5 & Cross-Broker Trade Copying: Complete Setup & Symbol Mapping Guide',
      metaDescription:
        'Copy trades seamlessly between MT4 and MT5 across Exness, Vantage, OctaFX, XM, RoboForex, and Valetax with automatic symbol mapping and zero EA installation.',
      bannerImage: '/blog/mt4-to-mt5-cross-broker-guide.jpg',
      bannerAlt: 'Multi-asset Forex, Gold, and Crypto trading terminal displaying live cross-broker symbols',
      readTime: '5 min read',
      date: 'December 15, 2026',
      author: 'NexaCopier Infrastructure Team',
      excerpt:
        'A complete walkthrough of MT4 → MT4, MT4 → MT5, MT5 → MT4, and MT5 → MT5 cross-broker trade copying—including how Automatic Symbol Mapping solves broker suffixes like EURUSDm and XAUUSD.raw.',
      sections: [
        {
          heading: 'Why Copying Between MT4, MT5, and Different Brokers Breaks Local EAs',
          paragraphs: [
            'Many traders still love executing on MetaTrader 4 because of legacy indicators or custom EAs, yet their prop firm or new ECN broker only offers MetaTrader 5, cTrader, or DXtrade. Bridging MT4 and MT5 locally usually requires running two separate terminals on the same Windows machine, configuring shared DLL folders, and manually mapping every ticker.',
            'Even worse, every broker names instruments differently. Your Master account on Exness might trade EURUSDm or XAUUSDm, while your Slave account on Vantage, OctaFX, XM, RoboForex, or Valetax uses EURUSD, EURUSD.raw, XAUUSD.pro, or GOLD. One mismatched suffix causes traditional copiers to reject the order completely.',
          ],
        },
        {
          heading: 'MT4 → MT4, MT4 → MT5, MT5 → MT4 & MT5 → MT5: Every Combination Explained',
          paragraphs: [
            'NexaCopier normalizes every order into a universal cloud format before routing it to your Slave accounts. That means platform boundaries disappear completely:',
            'You can run MT4 → MT4 for classic Forex broker mirroring, MT4 → MT5 to copy legacy MT4 strategies into modern MT5 prop firm accounts, MT5 → MT4 to feed institutional MT5 executions into MT4 client accounts, or MT5 → MT5 for ultra-fast multi-asset copying across Forex, Gold, Indices, and Crypto—all from one Master to as many Slaves as your plan supports.',
          ],
        },
        {
          heading: 'Automatic Symbol Mapping: Solving Broker Suffixes Like EURUSDm, XAUUSD.raw & GOLD',
          paragraphs: [
            'NexaCopier includes built-in Automatic Symbol Mapping on every single plan—including Starter ($19/mo) and the 7-Day Free Trial. When your Master opens a position on EURUSDm, XAUUSDc, or US30.cash, our cloud engine automatically detects the exact tradable symbol specification on each connected Slave broker.',
            'Need custom overrides for exotic indices or futures contracts (such as mapping XAUUSD on MT5 to MGC on Tradovate or GOLD.pro on another broker)? You can define custom symbol overrides in seconds directly inside Copy Settings without touching a single line of code.',
          ],
        },
        {
          heading: 'Connecting 200+ Global Brokers or Custom Broker Servers in Seconds',
          paragraphs: [
            'Inside the NexaCopier Cloud Cockpit, click Add Master or Add Slave, choose MT5 or MT4 (or cTrader, DXtrade, Tradovate, NinjaTrader, Fortex, LMax, FXCM), and search our directory of 200+ popular global brokers—including Exness, Vantage, OctaFX, FTMO, XM, RoboForex, IC Markets, Pepperstone, FP Markets, JustMarkets, FBS, and Valetax.',
            'Trading with a boutique or newly launched broker? Simply click "Use custom server", enter your broker server name and account credentials, and our cloud discovery engine resolves and connects your account automatically—no currency field guesswork and no manual file uploads.',
          ],
        },
        {
          heading: 'Security, 24/7 Cloud Uptime & Getting Started Risk-Free',
          paragraphs: [
            'Because NexaCopier runs 24/7 on redundant cloud nodes with 99.99% uptime, you can trade from your desktop, web terminal, or mobile phone anywhere in the world while every Slave stays synchronized in real time.',
            'Ready to connect your MT4 and MT5 brokers without a VPS? Launch your free 7-Day Trial right now, link 1 Master and 1 Slave in under 3 minutes, and experience sub-20ms cross-broker trade copying firsthand.',
          ],
        },
      ],
      takeaways: [
        'Full bidirectional support for MT4 → MT4, MT4 → MT5, MT5 → MT4, and MT5 → MT5.',
        'Automatic Symbol Mapping resolves EURUSDm, XAUUSD.raw, GOLD.pro, and index suffixes automatically.',
        'Search 200+ pre-loaded brokers or connect any custom broker server directly from the Cockpit.',
        'Zero VPS or EA installation required—works seamlessly even when trading from mobile.',
      ],
    },
  ],
  pricingFaqs: [
    {
      q: 'Can I switch plans later?',
      a: 'Yes. Upgrade from your 7-Day Free Trial or switch between Starter ($19/mo), Pro Trader ($49/mo), and Prop Firm Scale ($99/mo)—or toggle Monthly/Annual (-20%) billing—anytime directly from your Cloud Cockpit.',
    },
    {
      q: 'What happens after the 7-day free trial?',
      a: 'Your 7-Day Free Trial lets you connect 2 cloud accounts (1 Master + 1 Slave) with $0 due and no card required. After day 7, upgrade to Starter ($19/mo), Pro Trader ($49/mo), or Prop Firm Scale ($99/mo) to keep copying uninterrupted—or walk away with zero charge.',
    },
    {
      q: 'How many accounts do I need for the trade copier?',
      a: 'You need at least 2 trading accounts: 1 Master (signal source) and 1 Slave (receiver). Starter ($19/mo) includes 2 accounts ($9.50/acct), Pro Trader ($49/mo) includes up to 10 accounts ($4.90/acct), and Prop Firm Scale ($99/mo) includes up to 30 simultaneous accounts ($3.30/acct).',
    },
    {
      q: 'Does one subscription cover unlimited accounts?',
      a: 'Each plan includes a dedicated cloud account slot tier—2 accounts on Starter, 10 on Pro Trader, and 30 on Prop Firm Scale—with unlimited trades per day and sub-20ms cloud execution. Need 30+ accounts? Contact us for a custom cluster.',
    },
    {
      q: 'Do you offer refunds?',
      a: 'Every account starts with a free 7-Day Trial (1 Master + 1 Slave) so you can verify execution speed and broker compatibility risk-free before paying. If you experience a verified technical issue within 7 days of your initial charge, reach out to our support team for a prompt review.',
    },
    {
      q: 'Is there a setup fee or VPS cost?',
      a: 'No setup fees and zero VPS cost. NexaCopier runs 100% in the cloud with sub-20ms execution—saving you $30–$60/month in third-party Windows VPS hosting.',
    },
    {
      q: 'What payment methods do you accept?',
      a: 'We accept PayPal as well as all major Credit and Debit Cards (Visa, Mastercard, American Express) via SSL-encrypted PayPal Checkout. Annual plans save 20% automatically.',
    },
    {
      q: 'Can I cancel anytime?',
      a: 'Yes. There are no long-term contracts or lock-ins. You can cancel or change your plan anytime from your Cloud Cockpit, and your cloud connections remain active through the end of your paid period.',
    },
  ],
  generalFaqs: [
    {
      q: '1. What is NexaCopier?',
      a: 'NexaCopier is a 100% cloud-hosted trade copier SaaS that automatically mirrors trades from one Master account to multiple Slave accounts in real time across MT4, MT5, cTrader, DXtrade, Tradovate, NinjaTrader, Fortex, TradingView, LMax, and FXCM.',
    },
    {
      q: '2. Does NexaCopier support MT4 and MT5?',
      a: 'Yes. Both MetaTrader 4 (MT4) and MetaTrader 5 (MT5) are natively supported as Master and Slave accounts—including cross-copying between MT4 and MT5 or to other platforms like cTrader, DXtrade, and Tradovate.',
    },
    {
      q: '3. Do I need a VPS?',
      a: 'No. NexaCopier runs entirely on our collocated cloud servers (Equinix LD4, NY4, and TY3). You never need to rent a Windows VPS, install Expert Advisors, or leave your computer turned on.',
    },
    {
      q: '4. Can I connect multiple brokers?',
      a: 'Yes. Connect accounts across as many different brokers and prop firms as your plan allows—2 accounts on Starter ($19/mo), up to 10 accounts on Pro Trader ($49/mo), and up to 30 simultaneous accounts on Prop Firm Scale ($99/mo).',
    },
    {
      q: '5. Can I copy trades between different brokers?',
      a: 'Yes. NexaCopier seamlessly copies trades across different brokers and different trading platforms, with built-in automatic symbol mapping (e.g. XAUUSD to GOLD.pro or MGC) so broker naming differences never interrupt execution.',
    },
    {
      q: '6. Can I control lot sizes?',
      a: 'Yes. You have full per-account risk control including Lot Multiplier, Risk % per Trade, Equity Ratio auto-scaling, Fixed Lot sizing, and Equity Protector daily drawdown limits.',
    },
    {
      q: '7. What happens if my internet disconnects?',
      a: 'Because NexaCopier runs 24/7 in the cloud, your trades continue copying normally even if your home internet disconnects, your phone loses signal, or your laptop is shut down.',
    },
    {
      q: '8. Is my trading password secure?',
      a: 'Yes. All broker credentials and API tokens are encrypted with AES-256 at rest and TLS 1.3 in transit. NexaCopier never has withdrawal access to your accounts and never shares your data.',
    },
    {
      q: '9. Can I cancel my subscription?',
      a: 'Yes. There are no long-term contracts—you can cancel or switch plans anytime in one click from your account dashboard, and your service remains active through the end of your billing cycle.',
    },
    {
      q: '10. Does NexaCopier guarantee profits?',
      a: 'No. NexaCopier is a trade synchronization and execution technology platform, not a financial advisor or signal provider. Trading leveraged markets involves risk, and all trading results depend on your own strategy and risk management.',
    },
  ],
};
