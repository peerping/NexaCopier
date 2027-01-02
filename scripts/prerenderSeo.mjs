/**
 * Build-time Static SEO + GEO Pre-Renderer for NexaCopier.com
 * Generates server-rendered static HTML files (dist/<route>/index.html) for all 17 public routes
 * so Googlebot, Bingbot, GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, and Applebot receive
 * 100% complete <title>, <meta description>, canonical, hreflang, JSON-LD, H1/H2s, comparison tables,
 * and FAQs directly in raw HTTP HTML with zero JavaScript execution wait.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SEED_DATA } from '../server/seedData.mjs';
import {
  renderBlogArticleStaticBody,
  buildBlogPostJsonLd,
} from '../server/blogSeoPublisher.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const BASE_URL = 'https://nexacopier.com';

const solutions = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src', 'data', 'seoSolutions.json'), 'utf8')
);
const supportedPlatforms = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src', 'data', 'supportedPlatformsSeo.json'), 'utf8')
);
const blogPosts = (Array.isArray(SEED_DATA.blog) ? SEED_DATA.blog : []).filter(
  (p) => p.status !== 'draft'
);

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPageHtml(
  baseTemplate,
  {
    title,
    description,
    canonical,
    ogImage,
    extraJsonLd,
    bodyHtml,
    instantShellHtml = '',
    injectIntoRoot = false,
  }
) {
  let html = baseTemplate;

  // Replace <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${esc(title)}</title>`);

  // Replace meta description
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="description" content="${esc(description)}" />`
  );

  // Replace canonical & hreflang links
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    () => `<link rel="canonical" href="${esc(canonical)}" />`
  );
  html = html.replace(
    /<link\s+rel="alternate"\s+hreflang="en-us"\s+href="[^"]*"\s*\/?>/i,
    () => `<link rel="alternate" hreflang="en-us" href="${esc(canonical)}" />`
  );
  html = html.replace(
    /<link\s+rel="alternate"\s+hreflang="en"\s+href="[^"]*"\s*\/?>/i,
    () => `<link rel="alternate" hreflang="en" href="${esc(canonical)}" />`
  );
  html = html.replace(
    /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/i,
    () => `<link rel="alternate" hreflang="x-default" href="${esc(canonical)}" />`
  );

  // Replace Open Graph & Twitter tags
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta property="og:url" content="${esc(canonical)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta property="og:title" content="${esc(title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta property="og:description" content="${esc(description)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta name="twitter:title" content="${esc(title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/?>/i,
    () => `<meta name="twitter:description" content="${esc(description)}" />`
  );

  if (ogImage) {
    html = html.replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta property="og:image" content="${esc(ogImage)}" />`
    );
    html = html.replace(
      /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta property="og:image:secure_url" content="${esc(ogImage)}" />`
    );
    html = html.replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta name="twitter:image" content="${esc(ogImage)}" />`
    );
  }

  // Inject page-specific server-rendered JSON-LD into <head>
  if (extraJsonLd) {
    const ldTag = `    <script type="application/ld+json">\n${JSON.stringify(extraJsonLd, null, 2)}\n    </script>\n  </head>`;
    html = html.replace(/<\/head>/i, () => ldTag);
  }

  if (bodyHtml) {
    if (injectIntoRoot) {
      // Used ONLY in dist/_bot/ for non-JS AI crawlers (GPTBot, ClaudeBot, PerplexityBot, etc.)
      html = html.replace(
        /<div id="root"><\/div>/i,
        () => `<div id="root">${bodyHtml}</div>`
      );
    } else {
      // Standard browser HTML: optional 100% inline-styled Instant Hero Shell inside #root (0ms FCP, zero unstyled flash!) + full SEO <noscript>
      html = html.replace(
        /<div id="root"><\/div>\s*<noscript>[\s\S]*?<\/noscript>/i,
        () => `<div id="root">${instantShellHtml}</div>\n    <noscript>${bodyHtml}</noscript>`
      );
    }
  }

  return html;
}

function renderNavLinksHtml() {
  const solLinks = solutions
    .map((s) => `<li><a href="/${esc(s.slug)}">${esc(s.title)}</a></li>`)
    .join('');
  const platLinks = supportedPlatforms
    .map(
      (p) =>
        `<li><a href="/supported-platforms/${esc(p.slug)}">${esc(p.cardHeading)} (${esc(
          p.avgLatency
        )})</a></li>`
    )
    .join('');
  const blogLinks = blogPosts
    .map((b) => `<li><a href="/blog/${esc(b.slug)}">${esc(b.title)}</a></li>`)
    .join('');
  return `
    <nav aria-label="NexaCopier Solutions, Platforms and Guides">
      <h2>Supported Trading Platforms</h2>
      <ul><li><a href="/supported-platforms">All 11 Supported Trading Platforms &amp; Brokers</a></li>${platLinks}</ul>
      <h2>Cloud Trade Copier Solutions</h2>
      <ul>${solLinks}</ul>
      <h2>Trade Copying Engineering Guides</h2>
      <ul><li><a href="/blog">All NexaCopier Blog Guides</a></li>${blogLinks}</ul>
    </nav>`;
}

const HUB_FAQS = [
  {
    q: 'Which trading platforms can NexaCopier copy trades between simultaneously?',
    a: 'NexaCopier supports cross-platform cloud trade copying across 11 major platforms: MetaTrader 4 (MT4), MetaTrader 5 (MT5), Spotware cTrader, Devexperts DXtrade, TradeLocker, Tradovate, NinjaTrader 8, TradingView Webhooks, Fortex XForce, FXCM Trading Station, and LMAX Global.',
  },
  {
    q: 'Do I need a Windows VPS or local Expert Advisor (.ex4/.ex5) to copy MT4, MT5, DXtrade, or Tradovate?',
    a: 'No. NexaCopier connects to MT5, MT4, DXtrade, TradeLocker, Tradovate, and TradingView 100% from our 24/7 cloud infrastructure with zero Windows VPS and zero local Expert Advisor files.',
  },
  {
    q: 'What if my broker or prop firm server is not yet listed in the NexaCopier Cockpit?',
    a: 'NexaCopier pre-indexes over 2,500 global broker and prop firm servers, allows instant custom server entry directly inside the Add Account modal, and adds any new broker server on demand at support@nexacopier.com free of charge.',
  },
  {
    q: 'How does NexaCopier handle different symbol names like XAUUSD, XAUUSDm, GOLD.pro, and CME GC Futures?',
    a: 'NexaCopier includes built-in Automatic Symbol Suffix & Asset Normalization that maps broker suffixes (EURUSD ↔ EURUSDm ↔ EURUSD.raw, XAUUSD ↔ GOLD.pro) and CFD-to-Futures tickers (NAS100 ↔ NQ/MNQ, US500 ↔ ES/MES, XAUUSD ↔ GC/MGC) automatically.',
  },
];

function renderSupportedPlatformsHubHtml() {
  const cards = supportedPlatforms
    .map(
      (p) =>
        `<article><h2><a href="/supported-platforms/${esc(p.slug)}">${esc(
          p.cardHeading
        )}</a></h2><p>${esc(p.cardSummary)}</p><p>${esc(p.directAnswer)}</p></article>`
    )
    .join('');
  const rows = supportedPlatforms
    .map(
      (p) =>
        `<tr><td><a href="/supported-platforms/${esc(p.slug)}">${esc(p.name)}</a></td><td>${esc(
          p.rolesSupported
        )}</td><td>${esc(p.avgLatency)}</td><td>${esc(p.connectionMethod)}</td><td>${esc(
          p.markets
        )}</td></tr>`
    )
    .join('');
  const faqs = HUB_FAQS.map(
    (f) => `<div class="geo-faq-item"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`
  ).join('');

  return `<main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;line-height:1.65;">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Supported Trading Platforms</span></nav>
    <h1>Copy Trades Across Multiple Trading Platforms</h1>
    <p class="geo-direct-answer"><strong>NexaCopier</strong> is a 100% cloud-hosted cross-platform Trade Copier that synchronizes trades in 9–18 milliseconds between 2,500+ brokers and prop firms worldwide across MetaTrader 4 (MT4), MetaTrader 5 (MT5), cTrader, DXtrade, TradeLocker, Tradovate, NinjaTrader 8, TradingView, Fortex, FXCM, and LMAX—requiring zero Windows VPS hosting.</p>
    <p><em>NexaCopier is compatible with the listed trading platforms but does not directly provide them (<a href="/trademarks-disclaimer">read trademarks disclaimers</a>).</em></p>
    <section>${cards}</section>
    <section>
      <h2>2027 Cross-Platform Cloud Trade Copier Compatibility Matrix</h2>
      <table>
        <thead><tr><th>Trading Platform</th><th>Supported Roles</th><th>Avg Cloud Sync</th><th>Connection Method</th><th>Primary Markets</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
    <section><h2>Supported Platforms — Frequently Asked Questions</h2>${faqs}</section>
    ${renderNavLinksHtml()}
  </main>`;
}

function renderSupportedPlatformDetailHtml(plat) {
  const routes = (plat.copyRoutes || []).map((r) => `<li>${esc(r)}</li>`).join('');
  const brokers = (plat.popularBrokers || []).map((b) => `<li>${esc(b)}</li>`).join('');
  const specs = (plat.specRows || [])
    .map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`)
    .join('');
  const faqs = (plat.faqs || [])
    .map((f) => `<div class="geo-faq-item"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`)
    .join('');

  return `<main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;line-height:1.65;">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/supported-platforms">Supported Platforms</a> / <span>${esc(
      plat.copierTitle
    )}</span></nav>
    <article>
      <h1>${esc(plat.copierTitle)}</h1>
      <p>${esc(plat.heroSubtitle)}</p>
      <h2>${esc(plat.cardHeading)}</h2>
      <p>${esc(plat.cardSummary)}</p>
      <p class="geo-direct-answer">${esc(plat.directAnswer)}</p>
      <section><h2>Supported ${esc(plat.shortName)} Copy Combinations</h2><ul>${routes}</ul></section>
      <section><h2>Popular ${esc(plat.shortName)} Brokers &amp; Prop Firms</h2><ul>${brokers}</ul></section>
      <section>
        <h2>${esc(plat.name)} Cloud Copier — Technical Specifications</h2>
        <table><thead><tr><th>Capability</th><th>NexaCopier Cloud Specification</th></tr></thead><tbody>${specs}</tbody></table>
      </section>
      <section>
        <h2>Your broker is not yet listed in the NexaCopier Cloud Cockpit?</h2>
        <p>Type any custom server name directly inside the Add Account modal or contact <a href="mailto:support@nexacopier.com">support@nexacopier.com</a> with: (1) Platform technology (${esc(
          plat.brokerTechExample
        )}), (2) Exact broker server name or trading URL, and (3) A test login ID &amp; Investor/temporary password for instant cloud server indexing.</p>
      </section>
      <section><h2>${esc(plat.copierTitle)} — Frequently Asked Questions</h2>${faqs}</section>
    </article>
    ${renderNavLinksHtml()}
  </main>`;
}

function renderHomeBodyHtml() {
  return `<main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;line-height:1.65;">
    <h1>NexaCopier – Cloud Trade Copier for MT4 &amp; MT5</h1>
    <p class="geo-direct-answer"><strong>NexaCopier</strong> is a 100% cloud-hosted trade copier SaaS that replicates trades in real time (<strong>9–18 milliseconds average latency</strong>) from one or more Master accounts to up to <strong>30+ simultaneous Slave accounts</strong> across <strong>MetaTrader 5 (MT5), MetaTrader 4 (MT4), cTrader, DXtrade, Tradovate, NinjaTrader, Fortex, and TradingView webhooks</strong>—requiring zero Windows VPS hosting and zero Expert Advisor (EA) installation.</p>
    <h2>Universal Cross-Platform Trade Copying (One Master to Many Slaves)</h2>
    <p>Execute one trade on your lead Master account from mobile, desktop, or TradingView alerts and mirror every entry, Stop-Loss, Take-Profit, partial close, and exit across MT5 to MT5, MT5 to MT4, MT4 to MT5, MT4 to MT4, cTrader, DXtrade, and Tradovate across 200+ US and global brokers with built-in Automatic Symbol Suffix Mapping.</p>
    <h2>2026 Cloud Trade Copier Comparison &amp; Pricing</h2>
    <table>
      <thead>
        <tr><th>Plan</th><th>Monthly Price (USD)</th><th>Simultaneous Accounts</th><th>Platforms &amp; Key Capabilities</th></tr>
      </thead>
      <tbody>
        <tr><td>7-Day Free Trial</td><td>$0 (No Card Required)</td><td>2 Accounts (1 Master + 1 Slave)</td><td>Sub-20ms Cloud Execution, Auto Symbol Mapping, Zero VPS</td></tr>
        <tr><td>Starter</td><td>$19/month ($9.50/account)</td><td>2 Accounts (1 Master + 1 Slave)</td><td>MT4, MT5, cTrader &amp; DXtrade, Fixed Lot &amp; Risk % Multiplier</td></tr>
        <tr><td>Pro Trader</td><td>$49/month ($4.90/account)</td><td>Up to 10 Accounts (Unlimited Masters)</td><td>All 10+ Platforms incl. Tradovate, NinjaTrader, Fortex &amp; TradingView</td></tr>
        <tr><td>Prop Firm Scale</td><td>$99/month ($3.30/account)</td><td>Up to 30 Simultaneous Cloud Accounts</td><td>Multi-Master Groups, Reverse Copying, Prop Firm Stealth &amp; Daily Drawdown Guard</td></tr>
      </tbody>
    </table>
    ${renderNavLinksHtml()}
  </main>`;
}

function renderSolutionBodyHtml(sol) {
  const ths = sol.comparisonColumns.map((c) => `<th>${esc(c)}</th>`).join('');
  const trs = sol.comparisonRows
    .map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`)
    .join('');
  const secs = sol.sections
    .map(
      (sec) =>
        `<section><h2>${esc(sec.heading)}</h2>${sec.paragraphs
          .map((p) => `<p>${esc(p)}</p>`)
          .join('')}</section>`
    )
    .join('');
  const steps = sol.steps.map((st) => `<li>${esc(st)}</li>`).join('');
  const faqs = sol.faqs
    .map(
      (f) =>
        `<div class="geo-faq-item"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`
    )
    .join('');

  return `<main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;line-height:1.65;">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>${esc(sol.navLabel)}</span></nav>
    <article>
      <h1>${esc(sol.h1)} — ${esc(sol.h1Accent)}</h1>
      <p class="geo-direct-answer">${esc(sol.directAnswer)}</p>
      <h2>${esc(sol.comparisonTitle)}</h2>
      <table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
      ${secs}
      <section><h2>${esc(sol.stepsTitle)}</h2><ol>${steps}</ol></section>
      <section><h2>${esc(sol.navLabel)} — Frequently Asked Questions</h2>${faqs}</section>
    </article>
    ${renderNavLinksHtml()}
  </main>`;
}

function renderBlogArticleBodyHtml(post) {
  const takeaways = (post.takeaways || []).map((t) => `<li>${esc(t)}</li>`).join('');
  const secs = (post.sections || [])
    .map(
      (sec) =>
        `<section><h2>${esc(sec.heading)}</h2>${(sec.paragraphs || [])
          .map((p) => `<p>${esc(p)}</p>`)
          .join('')}</section>`
    )
    .join('');

  return `<main style="max-width:900px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;line-height:1.65;">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog">Blog</a> / <span>${esc(post.title)}</span></nav>
    <article>
      <h1>${esc(post.title)}</h1>
      <p><em>Published ${esc(post.date)} by ${esc(post.author)} • ${esc(post.readTime)}</em></p>
      <p class="geo-direct-answer">${esc(post.excerpt)}</p>
      <h2>Key Takeaways</h2>
      <ul>${takeaways}</ul>
      ${secs}
    </article>
    ${renderNavLinksHtml()}
  </main>`;
}

function renderBlogIndexBodyHtml() {
  const cards = blogPosts
    .map(
      (p) =>
        `<article><h2><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></h2><p>${esc(
          p.excerpt
        )}</p></article>`
    )
    .join('');
  return `<main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;line-height:1.65;">
    <h1>NexaCopier Engineering &amp; Cloud Trade Copying Guides</h1>
    <p>Technical playbooks on MT5 to MT5, MT5 to MT4, multi-account prop firm risk scaling, and automatic cross-broker symbol mapping.</p>
    ${cards}
    ${renderNavLinksHtml()}
  </main>`;
}

function writeRouteFile(routePath, htmlContent) {
  const clean = routePath.replace(/^\/+|\/+$/g, '');
  const outPath = clean ? path.join(DIST_DIR, clean, 'index.html') : path.join(DIST_DIR, 'index.html');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, htmlContent, 'utf8');
}

function writeBothVariants(cleanTemplate, routePath, pageOpts) {
  // 1. Human & Googlebot Chromium HTML: empty <div id="root"></div> (zero text flash!) + full <head> SEO/JSON-LD + <noscript>
  const browserHtml = buildPageHtml(cleanTemplate, { ...pageOpts, injectIntoRoot: false });
  writeRouteFile(routePath, browserHtml);

  // 2. Non-JS AI Crawler HTML (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot): pre-rendered body in _bot/
  const clean = routePath.replace(/^\/+|\/+$/g, '');
  const botRoute = clean ? `/_bot/${clean}` : '/_bot';
  const botHtml = buildPageHtml(cleanTemplate, { ...pageOpts, injectIntoRoot: true });
  writeRouteFile(botRoute, botHtml);
}

function main() {
  const baseIndexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(baseIndexPath)) {
    console.error('[Prerender] dist/index.html not found — run vite build first.');
    process.exit(1);
  }

  // Keep clean template before injecting homepage body (also persisted as _spa_template.html for live Blog CMS publishes!)
  const cleanTemplate = fs.readFileSync(baseIndexPath, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, '_spa_template.html'), cleanTemplate, 'utf8');
  let generatedCount = 0;

const INSTANT_HOME_HERO_SHELL = `<section style="position:relative;min-height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:112px 16px 80px;background:#080d0f url('data:image/webp;base64,UklGRrwAAABXRUJQVlA4ILAAAADQBgCdASowABsAPsFSoUsnpKMhqrgN+PAYCUAYoW1/e6MNBuSM5WWI5LostnPnz88zR9GUw+zis/h4mHzW5AAA/v7ht2v5fqwLQWKpt6RM/+Qqp1OmvPWxjMx8g4KcylpBuaIGkkSPpFD83SSUkLUav3WTNDPAPx0YJWNeSKLceDU3eFcuf1gh86p7sYv01DHTwr00Gzp/1bc70h3SzNBf0gh7ZIgeDAXLCQSMKAAAAA==') center/cover no-repeat;color:#ffffff;font-family:'Mona Sans',Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;overflow:hidden;text-align:center;">
  <div style="position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,0.50),rgba(0,0,0,0.20),rgba(7,10,15,0.82));pointer-events:none;"></div>
  <div style="position:relative;z-index:10;max-width:960px;margin:0 auto;display:flex;flex-direction:column;align-items:center;">
    <h1 style="margin:0;font-size:clamp(2.25rem,5.4vw,4.625rem);font-weight:800;letter-spacing:-0.035em;line-height:1.06;color:#ffffff;text-shadow:0 6px 32px rgba(0,0,0,0.72);">
      One Trade. Every Account.<span style="display:block;margin-top:8px;">Connected <span style="color:#10B981;">Instantly.</span></span>
    </h1>
    <p style="margin:24px auto 0;max-width:760px;font-size:clamp(1rem,1.5vw,1.1875rem);line-height:1.62;color:rgba(241,245,249,0.95);text-shadow:0 2px 18px rgba(0,0,0,0.8);">
      NexaCopier is the best Trade Copier for <strong style="color:#fff;font-weight:500;">MT4, MT5, cTrader, DXtrade, Tradovate, NinjaTrader, Fortex, TradingView</strong> &amp; more. <span style="color:#6EE7B7;font-weight:600;">Quite Possible.</span>
    </p>
    <div style="margin-top:36px;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:14px;">
      <span style="display:inline-flex;align-items:center;gap:8px;padding:14px 30px;border-radius:9999px;background:#ffffff;color:#020617;font-weight:700;font-size:15px;box-shadow:0 0 40px rgba(16,185,129,0.38);">Start Free Trial →</span>
      <span style="display:inline-flex;align-items:center;gap:8px;padding:14px 30px;border-radius:9999px;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.42);color:#ffffff;font-weight:600;font-size:15px;">Explore Features</span>
    </div>
  </div>
</section>`;

  // 1. Pre-render Homepage (/) with 0ms Instant Inline-Styled Hero Shell
  writeBothVariants(cleanTemplate, '/', {
    title: 'NexaCopier – Cloud Trade Copier for MT4 & MT5',
    description:
      'One Trade. Every Account. Connected Instantly. Cloud Trade Copier for MT4, MT5, cTrader, DXtrade, Tradovate, NinjaTrader, Fortex, TradingView & more.',
    canonical: `${BASE_URL}/`,
    ogImage: `${BASE_URL}/og-image.jpg?v=2`,
    extraJsonLd: null,
    instantShellHtml: INSTANT_HOME_HERO_SHELL,
    bodyHtml: renderHomeBodyHtml(),
  });
  generatedCount++;

  // 2. Pre-render 6 High-Intent USA & Global Solution Pillar Pages
  for (const sol of solutions) {
    const canonical = `${BASE_URL}/${sol.slug}`;
    const ld = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'TechArticle',
          headline: sol.title,
          description: sol.metaDescription,
          image: `${BASE_URL}/og-image.jpg?v=2`,
          datePublished: '2026-12-20',
          dateModified: sol.updatedDate,
          inLanguage: 'en-US',
          author: { '@id': `${BASE_URL}/#organization` },
          publisher: { '@id': `${BASE_URL}/#organization` },
          about: { '@id': `${BASE_URL}/#software` },
          speakable: {
            '@type': 'SpeakableSpecification',
            cssSelector: ['.geo-direct-answer', '.geo-faq-item'],
          },
          mainEntityOfPage: canonical,
        },
        {
          '@type': 'FAQPage',
          mainEntity: sol.faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
            { '@type': 'ListItem', position: 2, name: sol.navLabel, item: canonical },
          ],
        },
      ],
    };

    writeBothVariants(cleanTemplate, `/${sol.slug}`, {
      title: `${sol.title} | NexaCopier`,
      description: sol.metaDescription,
      canonical,
      ogImage: `${BASE_URL}/og-image.jpg?v=2`,
      extraJsonLd: ld,
      bodyHtml: renderSolutionBodyHtml(sol),
    });
    generatedCount++;
  }

  // 2B. Pre-render /supported-platforms Hub + All 11 Individual /supported-platforms/:slug SEO+GEO Pages
  const hubCanonical = `${BASE_URL}/supported-platforms`;
  const hubLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Supported Trading Platforms & Brokers — NexaCopier Cloud Trade Copier',
        description:
          'Copy trades across 11+ trading platforms and 2,500+ brokers in 9–18ms: MetaTrader 4, MetaTrader 5, cTrader, DXtrade, TradeLocker, Tradovate, NinjaTrader, TradingView, Fortex, FXCM & LMAX.',
        url: hubCanonical,
        inLanguage: 'en-US',
        isPartOf: { '@id': `${BASE_URL}/#website` },
        about: { '@id': `${BASE_URL}/#software` },
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['.geo-direct-answer', '.geo-faq-item'],
        },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: supportedPlatforms.length,
          itemListElement: supportedPlatforms.map((plat, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: plat.cardHeading,
            url: `${BASE_URL}/supported-platforms/${plat.slug}`,
          })),
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: HUB_FAQS.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Supported Trading Platforms',
            item: hubCanonical,
          },
        ],
      },
    ],
  };

  writeBothVariants(cleanTemplate, '/supported-platforms', {
    title:
      'Supported Trading Platforms & Brokers — Copy Trades Across MT4, MT5, cTrader, DXtrade, Tradovate & More | NexaCopier',
    description:
      'Copy trades across 11+ trading platforms and 2,500+ brokers in 9–18ms: MetaTrader 4, MetaTrader 5, cTrader, DXtrade, TradeLocker, Tradovate, NinjaTrader, TradingView, Fortex, FXCM & LMAX.',
    canonical: hubCanonical,
    ogImage: `${BASE_URL}/og-image.jpg?v=2`,
    extraJsonLd: hubLd,
    bodyHtml: renderSupportedPlatformsHubHtml(),
  });
  generatedCount++;

  for (const plat of supportedPlatforms) {
    const platCanonical = `${BASE_URL}/supported-platforms/${plat.slug}`;
    const platLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'TechArticle',
          headline: plat.seoTitle,
          description: plat.metaDescription,
          image: `${BASE_URL}/og-image.jpg?v=2`,
          datePublished: '2026-12-28',
          dateModified: '2027-01-02',
          inLanguage: 'en-US',
          author: { '@id': `${BASE_URL}/#organization` },
          publisher: { '@id': `${BASE_URL}/#organization` },
          about: { '@id': `${BASE_URL}/#software` },
          speakable: {
            '@type': 'SpeakableSpecification',
            cssSelector: ['.geo-direct-answer', '.geo-faq-item'],
          },
          mainEntityOfPage: platCanonical,
        },
        {
          '@type': 'FAQPage',
          mainEntity: (plat.faqs || []).map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Supported Trading Platforms',
              item: hubCanonical,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: plat.copierTitle,
              item: platCanonical,
            },
          ],
        },
      ],
    };

    writeBothVariants(cleanTemplate, `/supported-platforms/${plat.slug}`, {
      title: `${plat.seoTitle} | NexaCopier`,
      description: plat.metaDescription,
      canonical: platCanonical,
      ogImage: `${BASE_URL}/og-image.jpg?v=2`,
      extraJsonLd: platLd,
      bodyHtml: renderSupportedPlatformDetailHtml(plat),
    });
    generatedCount++;
  }

  // 3. Pre-render /blog Index
  writeBothVariants(cleanTemplate, '/blog', {
    title: 'Blog & Cloud Trade Copying Guides — NexaCopier.com',
    description:
      'Playbooks, MT4 & MT5 setup guides, cross-broker symbol mapping tutorials, and prop firm risk management strategies from NexaCopier.',
    canonical: `${BASE_URL}/blog`,
    ogImage: `${BASE_URL}/og-image.jpg?v=2`,
    extraJsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${BASE_URL}/blog` },
      ],
    },
    bodyHtml: renderBlogIndexBodyHtml(),
  });
  generatedCount++;

  // 4. Pre-render all Published /blog/:slug Articles
  for (const post of blogPosts) {
    const canonical = `${BASE_URL}/blog/${post.slug}`;
    const ogImage = post.bannerImage
      ? post.bannerImage.startsWith('http')
        ? post.bannerImage
        : `${BASE_URL}${post.bannerImage}`
      : `${BASE_URL}/og-image.jpg?v=2`;

    const ld = buildBlogPostJsonLd(post, '2026-12-28');

    writeBothVariants(cleanTemplate, `/blog/${post.slug}`, {
      title: post.seoTitle || `${post.title} | NexaCopier Blog`,
      description: post.metaDescription,
      canonical,
      ogImage,
      extraJsonLd: ld,
      bodyHtml: renderBlogArticleStaticBody(post),
    });
    generatedCount++;
  }

  // 5. Pre-render Legal & Trust Pages with clean individual canonicals
  const legalPages = [
    {
      slug: 'privacy-policy',
      title: 'Privacy Policy — NexaCopier.com',
      desc: 'Learn how NexaCopier protects your personal data and encrypts trading credentials using AES-256-GCM and TLS 1.3.',
    },
    {
      slug: 'terms-of-service',
      title: 'Terms of Service — NexaCopier.com',
      desc: 'Terms of Service governing NexaCopier cloud trade synchronization software, 7-day free trial, and subscription plans.',
    },
    {
      slug: 'trademarks-disclaimer',
      title: 'Trademarks Disclaimer — NexaCopier.com',
      desc: 'Third-party platform trademark notices for MetaTrader 4, MetaTrader 5, cTrader, DXtrade, Tradovate, NinjaTrader, Fortex, and TradingView.',
    },
    {
      slug: 'risk-disclosure',
      title: 'Risk Disclosure — NexaCopier.com',
      desc: 'Important financial risk disclosures for trading leveraged Forex, Futures, Indices, and CFDs with automated trade copying software.',
    },
    {
      slug: 'refund-policy',
      title: 'Refund Policy — NexaCopier.com',
      desc: 'Subscription cancellation and refund policy details for NexaCopier monthly and annual cloud plans.',
    },
  ];

  for (const lp of legalPages) {
    const canonical = `${BASE_URL}/${lp.slug}`;
    writeBothVariants(cleanTemplate, `/${lp.slug}`, {
      title: lp.title,
      description: lp.desc,
      canonical,
      ogImage: `${BASE_URL}/og-image.jpg?v=2`,
      extraJsonLd: null,
      bodyHtml: `<main style="max-width:860px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;"><h1>${esc(
        lp.title
      )}</h1><p>${esc(lp.desc)}</p>${renderNavLinksHtml()}</main>`,
    });
    generatedCount++;
  }

  // 6. Pre-compress static text assets (.gz) for zero-CPU Nginx gzip_static serving
  function precompressDir(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        precompressDir(full);
      } else if (/\.(js|css|html|svg|xml|txt)$/i.test(ent.name)) {
        const buf = fs.readFileSync(full);
        if (buf.length > 256) {
          fs.writeFileSync(`${full}.gz`, zlib.gzipSync(buf, { level: 9 }));
        }
      }
    }
  }
  precompressDir(DIST_DIR);

  // 7. Production Linux VPS Only: upgrade nexacopier Nginx vhost for Cloudflare Edge HTML & AVIF HITs (validated via nginx -t)
  if (process.platform === 'linux') {
    const candidates = [
      '/etc/nginx/sites-available/nexacopier',
      '/etc/nginx/sites-available/nexacopier.com',
      '/etc/nginx/conf.d/nexacopier.conf',
    ];
    for (const confPath of candidates) {
      try {
        if (!fs.existsSync(confPath)) continue;
        const orig = fs.readFileSync(confPath, 'utf8');
        let next = orig
          .replace(
            /add_header\s+Cache-Control\s+["']no-cache[^"']*["']/g,
            'add_header Cache-Control "public, max-age=0, s-maxage=300, stale-while-revalidate=86400"'
          )
          .replace(/webp(?!\|avif)/g, 'webp|avif');
        if (next !== orig) {
          fs.writeFileSync(confPath, next, 'utf8');
          try {
            execSync('nginx -t', { stdio: 'ignore' });
            execSync('systemctl reload nginx || nginx -s reload', { stdio: 'ignore' });
            console.log('[NexaCopier Edge Cache] Upgraded Nginx HTML s-maxage & AVIF rules:', confPath);
          } catch {
            fs.writeFileSync(confPath, orig, 'utf8');
          }
        }
      } catch {
        // Non-fatal if non-root build context
      }
    }
  }

  console.log(`[NexaCopier SEO+GEO Prerender] Generated ${generatedCount} static crawlable HTML routes + .gz bundles in dist/.`);
}

main();
