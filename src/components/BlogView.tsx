import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  ArrowRight,
  CheckCircle2,
  Calendar,
  User,
  HelpCircle,
  Zap,
  ShieldCheck,
  Eye,
} from 'lucide-react';
import { BLOG_POSTS, BlogPost } from '../data/blogPosts';

interface BlogViewProps {
  posts?: BlogPost[];
  articleSlug?: string | null;
  onNavigatePath: (path: string) => void;
}

/**
 * Renders inline Markdown links [text](/href), **bold**, and `code` cleanly
 * with internal SPA navigation for NexaCopier links.
 */
function renderRichText(
  text: string,
  onInternalClick: (e: React.MouseEvent<HTMLAnchorElement>, href: string) => void
): React.ReactNode {
  const tokenRegex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts = String(text || '').split(tokenRegex);

  return parts.map((part, i) => {
    if (!part) return null;

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      const isInternal = href.startsWith('/') || href.startsWith('#');
      if (isInternal) {
        const targetPath = href.startsWith('#') ? `/${href}` : href;
        return (
          <a
            key={i}
            href={targetPath}
            onClick={(e) => onInternalClick(e, targetPath)}
            className="font-semibold text-emerald-600 dark:text-emerald-400 underline decoration-emerald-500/40 underline-offset-4 hover:decoration-emerald-400 transition"
          >
            {label}
          </a>
        );
      }
      return (
        <a
          key={i}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-emerald-600 dark:text-emerald-400 underline underline-offset-4"
        >
          {label}
        </a>
      );
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-white/8 border border-slate-200/80 dark:border-white/10 font-mono text-[0.88em] text-emerald-700 dark:text-emerald-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export const BlogView: React.FC<BlogViewProps> = ({
  posts,
  articleSlug,
  onNavigatePath,
}) => {
  const [adminDraftPosts, setAdminDraftPosts] = useState<BlogPost[] | null>(null);

  // Allow Super Admin logged into /admin to preview Draft articles seamlessly on /blog/:slug
  useEffect(() => {
    if (!articleSlug) return;
    const adminTok =
      typeof window !== 'undefined' ? localStorage.getItem('nexa_admin_token') : null;
    if (!adminTok) return;
    let cancelled = false;
    fetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${adminTok}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && Array.isArray(json?.blog)) {
          setAdminDraftPosts(json.blog);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [articleSlug]);

  const publishedPosts = (posts && posts.length > 0 ? posts : BLOG_POSTS).filter(
    (p) => p.status !== 'draft'
  );

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigatePath(path);
  };

  // Dedicated SEO-friendly Article Page (/blog/:slug)
  const activePost = articleSlug
    ? publishedPosts.find((p) => p.slug === articleSlug) ||
      adminDraftPosts?.find((p) => p.slug === articleSlug) ||
      null
    : null;

  // Inject dynamic Article + FAQPage Schema.org JSON-LD into <head> when viewing an article
  useEffect(() => {
    if (!activePost || activePost.status === 'draft') return;
    const baseUrl = 'https://nexacopier.com';
    const canonical = `${baseUrl}/blog/${activePost.slug}`;
    const ogImg = activePost.bannerImage
      ? activePost.bannerImage.startsWith('http')
        ? activePost.bannerImage
        : `${baseUrl}${activePost.bannerImage}`
      : `${baseUrl}/og-image.jpg?v=2`;

    const graph: Record<string, unknown>[] = [
      {
        '@type': 'BlogPosting',
        headline: activePost.seoTitle || activePost.title,
        description: activePost.metaDescription,
        image: ogImg,
        inLanguage: 'en-US',
        author: {
          '@type': 'Organization',
          name: activePost.author || 'NexaCopier Team',
          url: `${baseUrl}/`,
        },
        publisher: { '@id': `${baseUrl}/#organization` },
        mainEntityOfPage: canonical,
      },
    ];

    if (Array.isArray(activePost.faqs) && activePost.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: activePost.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      });
    }

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'nexa-dynamic-blog-ld';
    script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
    document.getElementById('nexa-dynamic-blog-ld')?.remove();
    document.head.appendChild(script);
    return () => {
      document.getElementById('nexa-dynamic-blog-ld')?.remove();
    };
  }, [activePost]);

  if (activePost) {
    const relatedPosts = publishedPosts
      .filter((p) => p.slug !== activePost.slug)
      .slice(0, 4);
    const isDraftPreview = activePost.status === 'draft';
    const bannerWebp = activePost.bannerImage
      ? activePost.bannerImage.replace(/\.(jpg|jpeg|png)$/i, '.webp')
      : '';

    return (
      <div className="min-h-screen pt-28 pb-24 bg-slate-50 dark:bg-[#070A0F] text-slate-900 dark:text-white transition-colors">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10">
          {isDraftPreview && (
            <div className="mb-5 rounded-2xl bg-amber-500/12 border border-amber-500/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2 font-bold text-amber-700 dark:text-amber-300">
                <Eye className="w-4 h-4 shrink-0" />
                <span>
                  ADMIN DRAFT PREVIEW — Not public yet. Click &ldquo;Publish Now&rdquo; in Admin Panel when ready.
                </span>
              </div>
              <a
                href="/admin"
                onClick={(e) => handleLink(e, '/admin')}
                className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs"
              >
                ← Back to Admin Blog CMS
              </a>
            </div>
          )}

          {/* SEO Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-6"
          >
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className="hover:text-emerald-500 transition"
            >
              Home
            </a>
            <span>/</span>
            <a
              href="/blog"
              onClick={(e) => handleLink(e, '/blog')}
              className="hover:text-emerald-500 transition"
            >
              Blog
            </a>
            <span>/</span>
            <span className="text-slate-700 dark:text-slate-200 font-medium truncate max-w-[260px] sm:max-w-md">
              {activePost.title}
            </span>
          </nav>

          {/* Main Article */}
          <article className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 overflow-hidden shadow-sm">
            {activePost.bannerImage && (
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
                <picture>
                  {bannerWebp !== activePost.bannerImage && (
                    <source type="image/webp" srcSet={bannerWebp} />
                  )}
                  <img
                    src={activePost.bannerImage}
                    alt={activePost.bannerAlt || activePost.title}
                    width={1200}
                    height={675}
                    fetchPriority="high"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </picture>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                <span className="absolute bottom-4 left-6 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500 text-slate-950 shadow-lg">
                  {activePost.tag}
                </span>
              </div>
            )}

            <div className="p-6 sm:p-10">
              <div className="flex flex-wrap items-center gap-3 text-xs mb-4">
                {!activePost.bannerImage && (
                  <span className="px-3 py-1 rounded-full font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    {activePost.tag}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                  {activePost.readTime}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Calendar className="w-3.5 h-3.5" />
                  {activePost.date}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <User className="w-3.5 h-3.5" />
                  {activePost.author}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                {activePost.title}
              </h1>

              {/* GEO Direct-Answer Summary Lead */}
              <p className="geo-direct-answer mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed pb-6 border-b border-slate-200 dark:border-white/10">
                {renderRichText(activePost.excerpt, handleLink)}
              </p>

              {/* Key Takeaways Box */}
              {Array.isArray(activePost.takeaways) && activePost.takeaways.length > 0 && (
                <div className="my-7 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/[0.07] border border-emerald-500/25 p-5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-3">
                    Key Takeaways
                  </div>
                  <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
                    {activePost.takeaways.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{renderRichText(point, handleLink)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Authentic NexaCopier Cloud Cockpit Live Execution Showcase */}
              {activePost.cockpitPreview && (
                <figure className="my-8 rounded-2xl bg-[#080D0F] border border-emerald-500/25 p-5 text-white shadow-[0_16px_44px_rgba(16,185,129,0.12)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                        NexaCopier Cloud Cockpit • Live Replication Snapshot
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 font-mono text-xs font-bold text-emerald-300">
                      {activePost.cockpitPreview.tradeBadge}
                    </span>
                  </div>

                  <div className="mt-3.5 text-xs text-slate-400">
                    Master Signal Source:{' '}
                    <strong className="text-white font-mono">
                      {activePost.cockpitPreview.masterLabel}
                    </strong>
                  </div>

                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {activePost.cockpitPreview.slaves.map((sl) => (
                      <div
                        key={sl.name}
                        className="rounded-xl bg-white/[0.04] border border-white/10 p-3 space-y-1"
                      >
                        <div className="text-xs font-bold text-white truncate">{sl.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{sl.rule}</div>
                        <div className="text-xs font-mono font-bold text-emerald-400 pt-0.5">
                          ✓ {sl.result}
                        </div>
                      </div>
                    ))}
                  </div>
                  <figcaption className="mt-3 text-[11px] text-slate-400 text-center">
                    {activePost.cockpitPreview.caption}
                  </figcaption>
                </figure>
              )}

              {/* Article Sections (H2 > Paragraphs > Comparison Table > H3 Subsections) */}
              <div className="space-y-9">
                {activePost.sections.map((section) => (
                  <section key={section.heading} className="space-y-4">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                      {section.heading}
                    </h2>

                    <div className="space-y-3.5 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      {section.paragraphs.map((p, idx) => (
                        <p key={idx}>{renderRichText(p, handleLink)}</p>
                      ))}
                    </div>

                    {section.table && (
                      <div className="my-5 overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/12">
                        <table className="w-full text-left text-xs sm:text-sm">
                          {section.table.caption && (
                            <caption className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider bg-slate-100/80 dark:bg-white/[0.04] text-emerald-700 dark:text-emerald-400 border-b border-slate-200 dark:border-white/10">
                              {section.table.caption}
                            </caption>
                          )}
                          <thead className="bg-slate-50 dark:bg-white/[0.03] text-slate-700 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-white/10">
                            <tr>
                              {section.table.columns.map((col) => (
                                <th key={col} className="py-3 px-4 whitespace-nowrap">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-white/8">
                            {section.table.rows.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
                              >
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`py-3 px-4 ${
                                      cIdx === 0
                                        ? 'font-bold text-slate-900 dark:text-white'
                                        : cIdx === 1
                                        ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                                        : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {Array.isArray(section.subsections) && section.subsections.length > 0 && (
                      <div className="space-y-5 pt-2 pl-0 sm:pl-3 border-l-0 sm:border-l-2 sm:border-emerald-500/25">
                        {section.subsections.map((sub) => (
                          <div key={sub.heading} className="space-y-2.5">
                            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                              {sub.heading}
                            </h3>
                            <div className="space-y-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                              {sub.paragraphs.map((sp, sIdx) => (
                                <p key={sIdx}>{renderRichText(sp, handleLink)}</p>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                ))}
              </div>

              {/* Frequently Asked Questions (FAQs + Schema.org FAQPage) */}
              {Array.isArray(activePost.faqs) && activePost.faqs.length > 0 && (
                <section className="mt-11 pt-8 border-t border-slate-200 dark:border-white/10">
                  <div className="flex items-center gap-2 mb-5">
                    <HelpCircle className="w-5 h-5 text-emerald-500" />
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                      Frequently Asked Questions
                    </h2>
                  </div>
                  <div className="space-y-3.5">
                    {activePost.faqs.map((faq) => (
                      <div
                        key={faq.q}
                        className="geo-faq-item rounded-2xl bg-slate-50 dark:bg-[#090D13] border border-slate-200/80 dark:border-white/10 p-5"
                      >
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                          {faq.q}
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {renderRichText(faq.a, handleLink)}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* High-Conversion NexaCopier Subscription CTA Card */}
              <section className="mt-10 rounded-3xl bg-gradient-to-br from-[#081214] via-[#0B191C] to-[#070E10] border border-emerald-500/35 p-6 sm:p-8 text-white shadow-[0_18px_50px_rgba(16,185,129,0.16)]">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-3">
                  <Zap className="w-3.5 h-3.5" />
                  <span>7-Day Free Trial • Zero Windows VPS Required</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {activePost.cta?.heading || 'Ready to simplify your multi-account trading?'}
                </h2>
                <p className="mt-2.5 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                  {activePost.cta?.subtext ||
                    'Connect your MT4 & MT5 accounts with NexaCopier in under 3 minutes. Test live execution speed free for 7 days with $0.00 due today.'}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={activePost.cta?.primaryHref || '/cockpit'}
                    onClick={(e) => handleLink(e, activePost.cta?.primaryHref || '/cockpit')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-extrabold text-sm shadow-[0_0_28px_rgba(16,185,129,0.38)] hover:opacity-95 transition"
                  >
                    <span>{activePost.cta?.primaryLabel || 'Start with NexaCopier →'}</span>
                  </a>
                  <a
                    href={activePost.cta?.secondaryHref || '/#pricing'}
                    onClick={(e) => handleLink(e, activePost.cta?.secondaryHref || '/#pricing')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 text-white font-bold text-sm transition"
                  >
                    <span>{activePost.cta?.secondaryLabel || 'View Plans & Pricing'}</span>
                  </a>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    AES-256 Encrypted Credentials
                  </span>
                  <span>• Starter $19/mo (2 Accts)</span>
                  <span>• Pro Trader $49/mo (10 Accts)</span>
                  <span>• Prop Firm Scale $99/mo (30 Accts)</span>
                </div>
              </section>

              {/* Back link */}
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
                <a
                  href="/blog"
                  onClick={(e) => handleLink(e, '/blog')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  <ArrowLeft className="w-4 h-4" />
                  All Blog Articles
                </a>
                <a
                  href="/#how-to"
                  onClick={(e) => handleLink(e, '/#how-to')}
                  className="text-xs sm:text-sm font-semibold text-slate-500 hover:text-emerald-500 transition"
                >
                  How NexaCopier Works →
                </a>
              </div>
            </div>
          </article>

          {/* Related Articles */}
          {relatedPosts.length > 0 && (
            <div className="mt-12">
              <h3 className="text-lg font-bold mb-4">Related Guides</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {relatedPosts.map((rel) => (
                  <a
                    key={rel.slug}
                    href={`/blog/${rel.slug}`}
                    onClick={(e) => handleLink(e, `/blog/${rel.slug}`)}
                    className="group rounded-2xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 hover:border-emerald-500/45 p-5 transition"
                  >
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      {rel.tag} • {rel.readTime}
                    </span>
                    <h4 className="mt-1.5 text-base font-bold group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {rel.title}
                    </h4>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Blog Index Page (/blog) — Shows Only Published Posts
  return (
    <div className="min-h-screen pt-28 pb-24 bg-slate-50 dark:bg-[#070A0F] text-slate-900 dark:text-white transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10">
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to NexaCopier.com
        </a>

        <div className="max-w-3xl mb-12">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 mb-3">
            📝 NexaCopier Engineering &amp; Trading Blog
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            Guides for Cloud Trade Copying
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Playbooks, cross-broker setup tutorials, and multi-account risk management guides written
            by the NexaCopier team.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {publishedPosts.map((article) => {
            const cardWebp = article.bannerImage
              ? article.bannerImage.replace(/\.(jpg|jpeg|png)$/i, '.webp')
              : '';
            return (
              <a
                key={article.slug}
                href={`/blog/${article.slug}`}
                onClick={(e) => handleLink(e, `/blog/${article.slug}`)}
                className="group flex flex-col rounded-2xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 hover:border-emerald-500/45 overflow-hidden shadow-sm hover:shadow-[0_14px_36px_rgba(16,185,129,0.14)] transition-all"
              >
                {article.bannerImage && (
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
                    <picture>
                      {cardWebp !== article.bannerImage && (
                        <source type="image/webp" srcSet={cardWebp} />
                      )}
                      <img
                        src={article.bannerImage}
                        alt={article.bannerAlt || article.title}
                        width={1200}
                        height={675}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </picture>
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500 text-slate-950 shadow">
                      {article.tag}
                    </span>
                  </div>
                )}
                <div className="flex flex-col flex-1 p-6">
                  <div className="flex items-center justify-between text-xs mb-3">
                    {!article.bannerImage ? (
                      <span className="px-2.5 py-1 rounded-full font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        {article.tag}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <Calendar className="w-3.5 h-3.5" />
                        {article.date}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      {article.readTime}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {article.title}
                  </h2>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed flex-1 line-clamp-4">
                    {article.excerpt.replace(/\*\*/g, '').replace(/`([^`]+)`/g, '$1')}
                  </p>
                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-white/8 flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <span>Read full guide</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
};
