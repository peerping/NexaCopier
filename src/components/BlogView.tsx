import React from 'react';
import { ArrowLeft, Clock, ArrowRight, CheckCircle2, Calendar, User } from 'lucide-react';
import { BLOG_POSTS, BlogPost } from '../data/blogPosts';

interface BlogViewProps {
  posts?: BlogPost[];
  articleSlug?: string | null;
  onNavigatePath: (path: string) => void;
}

export const BlogView: React.FC<BlogViewProps> = ({
  posts,
  articleSlug,
  onNavigatePath,
}) => {
  const allPosts = posts && posts.length > 0 ? posts : BLOG_POSTS;
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigatePath(path);
  };

  // Dedicated SEO-friendly Article Page (/blog/:slug)
  const activePost = articleSlug
    ? allPosts.find((p) => p.slug === articleSlug) || null
    : null;

  if (activePost) {
    const relatedPosts = allPosts.filter((p) => p.slug !== activePost.slug);

    return (
      <div className="min-h-screen pt-28 pb-24 bg-slate-50 dark:bg-[#070A0F] text-slate-900 dark:text-white transition-colors">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10">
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
                  {activePost.bannerImage.endsWith('.jpg') && (
                    <source
                      type="image/webp"
                      srcSet={activePost.bannerImage.replace(/\.jpg$/i, '.webp')}
                    />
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
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent" />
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

            <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed pb-6 border-b border-slate-200 dark:border-white/10">
              {activePost.excerpt}
            </p>

            {/* Key Takeaways Box */}
            <div className="my-7 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/[0.07] border border-emerald-500/25 p-5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-3">
                Key Takeaways
              </div>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
                {activePost.takeaways.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Article Sections */}
            <div className="space-y-8">
              {activePost.sections.map((section) => (
                <section key={section.heading}>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-3">
                    {section.heading}
                  </h2>
                  <div className="space-y-3.5 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {section.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {/* Bottom CTA inside Article */}
            <div className="mt-10 pt-7 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <a
                href="/blog"
                onClick={(e) => handleLink(e, '/blog')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                <ArrowLeft className="w-4 h-4" />
                All Blog Articles
              </a>
              <a
                href="/cockpit"
                onClick={(e) => handleLink(e, '/cockpit')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] text-slate-950 font-bold text-sm shadow-[0_0_24px_rgba(16,185,129,0.3)] transition"
              >
                <span>Launch Cloud Cockpit</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            </div>
          </article>

          {/* Related Articles */}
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
        </div>
      </div>
    );
  }

  // Blog Index Page (/blog)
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
            Playbooks, webhook tutorials, and multi-account risk management guides written by the
            NexaCopier team.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {allPosts.map((article) => (
            <a
              key={article.slug}
              href={`/blog/${article.slug}`}
              onClick={(e) => handleLink(e, `/blog/${article.slug}`)}
              className="group flex flex-col rounded-2xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 hover:border-emerald-500/45 overflow-hidden shadow-sm hover:shadow-[0_14px_36px_rgba(16,185,129,0.14)] transition-all"
            >
              {article.bannerImage && (
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
                  <picture>
                    {article.bannerImage.endsWith('.jpg') && (
                      <source
                        type="image/webp"
                        srcSet={article.bannerImage.replace(/\.jpg$/i, '.webp')}
                      />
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
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed flex-1">
                {article.excerpt}
              </p>
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-white/8 flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <span>Read full guide</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
