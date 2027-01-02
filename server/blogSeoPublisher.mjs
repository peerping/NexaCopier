/**
 * Dynamic SEO + GEO Static Prerender, Sitemap & IndexNow Publisher for Blog CMS
 * - Seeds the 5 Top Priority SEO Draft Blog Posts once into SQLite db.blog (as status: 'draft')
 * - Keeps status: 'draft' posts private (excluded from /api/public/content, dist/blog/*, and sitemap.xml)
 * - Immediately generates crawlable HTML + FAQPage JSON-LD + .gz + sitemap.xml + IndexNow ping
 *   the moment Super Admin clicks "Publish Now" on any Draft post day-by-day!
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { SEO_BLOG_DRAFTS } from './seoBlogDrafts.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const BASE_URL = 'https://nexacopier.com';
const INDEXNOW_KEY = '7c4e9a2b5d8f1e3a6c9b0d4f7a2e5c81';

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderInlineRichHtml(text) {
  // Escape HTML first, then convert [label](href), **bold**, and `code` into clean semantic HTML
  let safe = esc(text);
  safe = safe.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_, label, href) => `<a href="${href}">${label}</a>`
  );
  safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  safe = safe.replace(/`([^`]+)`/g, '<code>$1</code>');
  return safe;
}

export function ensureSeoDraftsSeeded(db, saveDbFn) {
  if (!db) return false;
  if (!Array.isArray(db.blog)) db.blog = [];
  if (!db.settings || typeof db.settings !== 'object') db.settings = {};

  const seededList = Array.isArray(db.settings.seededSeoDraftSlugs)
    ? db.settings.seededSeoDraftSlugs
    : [];
  const seededSet = new Set(seededList);
  const existingSlugs = new Set(db.blog.map((p) => p.slug));

  let mutated = false;

  // Backfill explicit status: 'published' on pre-existing posts that lacked a status field
  for (const post of db.blog) {
    if (!post.status) {
      post.status = 'published';
      mutated = true;
    }
  }

  // Insert each of the 5 SEO drafts once (in priority order 5 -> 1 so Priority 1 sits on top of Drafts)
  for (const draft of [...SEO_BLOG_DRAFTS].reverse()) {
    if (!seededSet.has(draft.slug)) {
      if (!existingSlugs.has(draft.slug)) {
        db.blog.unshift(structuredClone(draft));
      }
      seededSet.add(draft.slug);
      mutated = true;
    }
  }

  if (mutated) {
    db.settings.seededSeoDraftSlugs = Array.from(seededSet);
    saveDbFn(db);
  }
  return mutated;
}

export function renderBlogArticleStaticBody(post) {
  const takeaways = (post.takeaways || [])
    .map((t) => `<li>${renderInlineRichHtml(t)}</li>`)
    .join('');

  const secs = (post.sections || [])
    .map((sec) => {
      const paras = (sec.paragraphs || [])
        .map((p) => `<p>${renderInlineRichHtml(p)}</p>`)
        .join('');
      let tableHtml = '';
      if (sec.table && Array.isArray(sec.table.columns) && Array.isArray(sec.table.rows)) {
        const cap = sec.table.caption ? `<caption>${esc(sec.table.caption)}</caption>` : '';
        const ths = sec.table.columns.map((c) => `<th>${esc(c)}</th>`).join('');
        const trs = sec.table.rows
          .map((r) => `<tr>${r.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`)
          .join('');
        tableHtml = `<table>${cap}<thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
      }
      const subs = (sec.subsections || [])
        .map(
          (sub) =>
            `<div><h3>${esc(sub.heading)}</h3>${(sub.paragraphs || [])
              .map((sp) => `<p>${renderInlineRichHtml(sp)}</p>`)
              .join('')}</div>`
        )
        .join('');
      return `<section><h2>${esc(sec.heading)}</h2>${paras}${tableHtml}${subs}</section>`;
    })
    .join('');

  const faqsHtml =
    Array.isArray(post.faqs) && post.faqs.length > 0
      ? `<section><h2>Frequently Asked Questions</h2>${post.faqs
          .map(
            (f) =>
              `<div class="geo-faq-item"><h3>${esc(f.q)}</h3><p>${renderInlineRichHtml(
                f.a
              )}</p></div>`
          )
          .join('')}</section>`
      : '';

  const ctaHeading = post.cta?.heading || 'Ready to simplify your multi-account trading?';
  const ctaSubtext =
    post.cta?.subtext ||
    'Connect your MT4 & MT5 accounts with NexaCopier in under 3 minutes with a 7-Day Free Trial.';
  const ctaHref = post.cta?.primaryHref || '/cockpit';
  const ctaLabel = post.cta?.primaryLabel || 'Start with NexaCopier →';

  return `<main style="max-width:900px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;line-height:1.65;">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog">Blog</a> / <span>${esc(
      post.title
    )}</span></nav>
    <article>
      <h1>${esc(post.title)}</h1>
      <p><em>Published ${esc(post.date)} by ${esc(post.author)} • ${esc(post.readTime)}</em></p>
      <p class="geo-direct-answer">${renderInlineRichHtml(post.excerpt)}</p>
      ${takeaways ? `<h2>Key Takeaways</h2><ul>${takeaways}</ul>` : ''}
      ${secs}
      ${faqsHtml}
      <section>
        <h2>${esc(ctaHeading)}</h2>
        <p>${esc(ctaSubtext)}</p>
        <p><a href="${esc(ctaHref)}">${esc(ctaLabel)}</a> | <a href="/#pricing">Compare NexaCopier Plans &amp; Pricing</a> | <a href="/#how-to">How to Use NexaCopier</a></p>
      </section>
    </article>
  </main>`;
}

export function buildBlogPostJsonLd(post, isoDate = '2026-12-30') {
  const canonical = `${BASE_URL}/blog/${post.slug}`;
  const ogImage = post.bannerImage
    ? post.bannerImage.startsWith('http')
      ? post.bannerImage
      : `${BASE_URL}${post.bannerImage}`
    : `${BASE_URL}/og-image.jpg?v=2`;

  const graph = [
    {
      '@type': 'BlogPosting',
      headline: post.seoTitle || post.title,
      description: post.metaDescription,
      image: ogImage,
      datePublished: isoDate,
      dateModified: isoDate,
      inLanguage: 'en-US',
      keywords: [post.focusKeyword, ...(post.secondaryKeywords || [])].filter(Boolean).join(', '),
      author: {
        '@type': 'Organization',
        name: post.author || 'NexaCopier Team',
        url: `${BASE_URL}/`,
      },
      publisher: { '@id': `${BASE_URL}/#organization` },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['.geo-direct-answer', '.geo-faq-item', 'article h1', 'article h2'],
      },
      mainEntityOfPage: canonical,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${BASE_URL}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: canonical },
      ],
    },
  ];

  if (Array.isArray(post.faqs) && post.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: post.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

function injectHtmlMeta(
  template,
  { title, description, canonical, ogImage, extraJsonLd, bodyHtml, injectIntoRoot }
) {
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${esc(title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="description" content="${esc(description)}" />`
  );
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
  if (extraJsonLd) {
    const ldTag = `    <script type="application/ld+json">\n${JSON.stringify(extraJsonLd, null, 2)}\n    </script>\n  </head>`;
    html = html.replace(/<\/head>/i, () => ldTag);
  }
  if (bodyHtml) {
    if (injectIntoRoot) {
      html = html.replace(/<div id="root"><\/div>/i, () => `<div id="root">${bodyHtml}</div>`);
    } else {
      html = html.replace(
        /<div id="root"><\/div>\s*<noscript>[\s\S]*?<\/noscript>/i,
        () => `<div id="root"></div>\n    <noscript>${bodyHtml}</noscript>`
      );
    }
  }
  return html;
}

function writeWithGzip(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  const buf = Buffer.from(content, 'utf8');
  if (buf.length > 256) {
    fs.writeFileSync(`${filePath}.gz`, zlib.gzipSync(buf, { level: 9 }));
  }
}

export function rebuildPublishedBlogSeoArtifacts(allBlogPosts) {
  try {
    const published = (allBlogPosts || []).filter((p) => p.status !== 'draft');
    const todayIso = new Date().toISOString().slice(0, 10);

    // 1. Rebuild sitemap.xml dynamically with ONLY published blog posts + all Solution & Supported Platform pages
    const solutionsPath = path.join(ROOT_DIR, 'src', 'data', 'seoSolutions.json');
    const solutions = fs.existsSync(solutionsPath)
      ? JSON.parse(fs.readFileSync(solutionsPath, 'utf8'))
      : [];
    const platformsPath = path.join(ROOT_DIR, 'src', 'data', 'supportedPlatformsSeo.json');
    const supportedPlatforms = fs.existsSync(platformsPath)
      ? JSON.parse(fs.readFileSync(platformsPath, 'utf8'))
      : [];

    const solEntries = solutions
      .map(
        (s) => `  <url>
    <loc>${BASE_URL}/${esc(s.slug)}</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>`
      )
      .join('\n');

    const platEntries = supportedPlatforms
      .map(
        (p) => `  <url>
    <loc>${BASE_URL}/supported-platforms/${esc(p.slug)}</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`
      )
      .join('\n');

    const blogEntries = published
      .map((p) => {
        const imgUrl = p.bannerImage
          ? p.bannerImage.startsWith('http')
            ? p.bannerImage
            : `${BASE_URL}${p.bannerImage}`
          : '';
        const imgTag = imgUrl
          ? `\n    <image:image>\n      <image:loc>${esc(imgUrl)}</image:loc>\n      <image:title>${esc(
              p.title
            )}</image:title>\n    </image:image>`
          : '';
        return `  <url>
    <loc>${BASE_URL}/blog/${esc(p.slug)}</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>${imgTag}
  </url>`;
      })
      .join('\n');

    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${BASE_URL}/</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${BASE_URL}/og-image.jpg</image:loc>
      <image:title>NexaCopier – Cloud Trade Copier for MT4 &amp; MT5</image:title>
    </image:image>
  </url>

  <!-- High-Intent USA & Global Cloud Trade Copier Solution Pillar Pages -->
${solEntries}

  <!-- Supported Trading Platforms Hub & 11 Individual Platform SEO/GEO Pages -->
  <url>
    <loc>${BASE_URL}/supported-platforms</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>
${platEntries}

  <!-- Published Engineering & Trade Copying Blog Guides -->
  <url>
    <loc>${BASE_URL}/blog</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
${blogEntries}

  <!-- Legal & Trust Pages -->
  <url><loc>${BASE_URL}/privacy-policy</loc><lastmod>2026-12-28</lastmod><changefreq>yearly</changefreq><priority>0.4</priority></url>
  <url><loc>${BASE_URL}/terms-of-service</loc><lastmod>2026-12-28</lastmod><changefreq>yearly</changefreq><priority>0.4</priority></url>
  <url><loc>${BASE_URL}/trademarks-disclaimer</loc><lastmod>2026-12-28</lastmod><changefreq>yearly</changefreq><priority>0.3</priority></url>
  <url><loc>${BASE_URL}/risk-disclosure</loc><lastmod>2026-12-28</lastmod><changefreq>yearly</changefreq><priority>0.4</priority></url>
  <url><loc>${BASE_URL}/refund-policy</loc><lastmod>2026-12-28</lastmod><changefreq>yearly</changefreq><priority>0.4</priority></url>
</urlset>
`;

    if (fs.existsSync(PUBLIC_DIR)) {
      fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
    }
    if (fs.existsSync(DIST_DIR)) {
      writeWithGzip(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml);
    }

    // 2. Rebuild dist/blog/* and dist/_bot/blog/* static HTML routes from dist/_spa_template.html
    const spaTemplatePath = path.join(DIST_DIR, '_spa_template.html');
    if (!fs.existsSync(spaTemplatePath)) return;
    const cleanTemplate = fs.readFileSync(spaTemplatePath, 'utf8');

    // Clean any removed or moved-to-draft slugs from dist/blog and dist/_bot/blog
    const publishedSlugSet = new Set(published.map((p) => p.slug));
    for (const baseBlogDir of [path.join(DIST_DIR, 'blog'), path.join(DIST_DIR, '_bot', 'blog')]) {
      if (fs.existsSync(baseBlogDir)) {
        for (const entry of fs.readdirSync(baseBlogDir, { withFileTypes: true })) {
          if (entry.isDirectory() && !publishedSlugSet.has(entry.name)) {
            fs.rmSync(path.join(baseBlogDir, entry.name), { recursive: true, force: true });
          }
        }
      }
    }

    // Re-write /blog index
    const cardsHtml = published
      .map(
        (p) =>
          `<article><h2><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></h2><p>${esc(
            p.excerpt
          )}</p></article>`
      )
      .join('');
    const indexBody = `<main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;line-height:1.65;"><h1>NexaCopier Engineering &amp; Cloud Trade Copying Guides</h1>${cardsHtml}</main>`;
    const indexOpts = {
      title: 'Blog & Cloud Trade Copying Guides — NexaCopier.com',
      description:
        'Playbooks, MT4 & MT5 setup guides, cross-broker symbol mapping tutorials, and prop firm risk management strategies from NexaCopier.',
      canonical: `${BASE_URL}/blog`,
      ogImage: `${BASE_URL}/og-image.jpg?v=2`,
      extraJsonLd: null,
      bodyHtml: indexBody,
    };
    writeWithGzip(
      path.join(DIST_DIR, 'blog', 'index.html'),
      injectHtmlMeta(cleanTemplate, { ...indexOpts, injectIntoRoot: false })
    );
    writeWithGzip(
      path.join(DIST_DIR, '_bot', 'blog', 'index.html'),
      injectHtmlMeta(cleanTemplate, { ...indexOpts, injectIntoRoot: true })
    );

    // Write each published /blog/:slug static route
    for (const post of published) {
      const canonical = `${BASE_URL}/blog/${post.slug}`;
      const ogImage = post.bannerImage
        ? post.bannerImage.startsWith('http')
          ? post.bannerImage
          : `${BASE_URL}${post.bannerImage}`
        : `${BASE_URL}/og-image.jpg?v=2`;
      const pageOpts = {
        title: post.seoTitle || `${post.title} | NexaCopier Blog`,
        description: post.metaDescription || post.excerpt,
        canonical,
        ogImage,
        extraJsonLd: buildBlogPostJsonLd(post, todayIso),
        bodyHtml: renderBlogArticleStaticBody(post),
      };
      writeWithGzip(
        path.join(DIST_DIR, 'blog', post.slug, 'index.html'),
        injectHtmlMeta(cleanTemplate, { ...pageOpts, injectIntoRoot: false })
      );
      writeWithGzip(
        path.join(DIST_DIR, '_bot', 'blog', post.slug, 'index.html'),
        injectHtmlMeta(cleanTemplate, { ...pageOpts, injectIntoRoot: true })
      );
    }
  } catch (err) {
    console.warn('[Blog SEO Publisher] Static rebuild warning:', err?.message || err);
  }
}

export async function pingIndexNowForBlogSlug(slug) {
  if (!slug) return;
  try {
    await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: 'nexacopier.com',
        key: INDEXNOW_KEY,
        keyLocation: `${BASE_URL}/${INDEXNOW_KEY}.txt`,
        urlList: [`${BASE_URL}/blog/${slug}`, `${BASE_URL}/blog`],
      }),
    });
  } catch {
    // non-fatal
  }
}
