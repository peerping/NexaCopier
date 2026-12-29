import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Zap,
  ShieldCheck,
  Clock,
  Calendar,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { SEO_SOLUTIONS, getSolutionBySlug } from '../data/seoSolutions';
import { BLOG_POSTS } from '../data/blogPosts';

interface SolutionLandingViewProps {
  solutionSlug: string;
  onNavigatePath: (path: string) => void;
  onStartTrial: () => void;
}

export const SolutionLandingView: React.FC<SolutionLandingViewProps> = ({
  solutionSlug,
  onNavigatePath,
  onStartTrial,
}) => {
  const solution = getSolutionBySlug(solutionSlug) || SEO_SOLUTIONS[0];
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigatePath(path);
  };

  const otherSolutions = SEO_SOLUTIONS.filter((s) => s.slug !== solution.slug);

  return (
    <div className="min-h-screen pt-28 pb-24 bg-slate-50 dark:bg-[#070A0F] text-slate-900 dark:text-white transition-colors">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* SEO Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-6"
        >
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="hover:text-emerald-600 dark:hover:text-emerald-400 transition"
          >
            Home
          </a>
          <span>/</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">
            {solution.navLabel}
          </span>
        </nav>

        {/* Hero / Direct Answer Header Card */}
        <article className="space-y-10">
          <header className="rounded-3xl bg-gradient-to-br from-[#0B1217] via-[#091015] to-[#070B0E] border border-emerald-500/30 p-6 sm:p-10 text-white shadow-[0_24px_80px_rgba(15,23,42,0.18)] relative overflow-hidden">
            <div className="pointer-events-none absolute top-0 right-0 w-96 h-96 rounded-full bg-emerald-500/12 blur-[110px]" />

            <div className="relative z-10">
              <div className="flex flex-wrap items-center gap-3 text-xs mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  <Zap className="w-3.5 h-3.5" />
                  {solution.badge}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                  {solution.readTime}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Calendar className="w-3.5 h-3.5" />
                  Updated {solution.updatedDate}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
                {solution.h1}
                <span className="block mt-1.5 font-serif-accent font-normal text-emerald-400 text-2xl sm:text-4xl">
                  {solution.h1Accent}
                </span>
              </h1>

              {/* GEO High-Citability Direct Definition & Answer Block */}
              <div className="geo-direct-answer mt-6 rounded-2xl bg-white/[0.05] border border-emerald-400/25 p-5 sm:p-6">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 mb-2">
                  Quick Technical Summary
                </div>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {solution.directAnswer}
                </p>
              </div>

              {/* 4 Key Benchmark Metrics */}
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {solution.heroStats.map((st) => (
                  <div
                    key={st.label}
                    className="rounded-2xl bg-white/[0.04] border border-white/10 px-4 py-3"
                  >
                    <div className="text-lg sm:text-xl font-extrabold font-mono text-emerald-300">
                      {st.value}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{st.label}</div>
                  </div>
                ))}
              </div>

              {/* Primary CTAs */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onStartTrial}
                  className="cursor-pointer inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#34D399] to-[#10B981] hover:from-[#6EE7B7] hover:to-[#10B981] text-slate-950 font-extrabold text-sm shadow-[0_0_28px_rgba(16,185,129,0.38)] transition"
                >
                  <span>Start Free 7-Day Trial ($0 Card)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="/#pricing"
                  onClick={(e) => handleLink(e, '/#pricing')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 text-white font-bold text-sm transition"
                >
                  <span>View Plans ($19 – $99/mo)</span>
                </a>
              </div>
            </div>
          </header>

          {/* Structured HTML Comparison Matrix (High AI Overview / ChatGPT / Perplexity Citability) */}
          <section className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mb-5">
              {solution.comparisonTitle}
            </h2>
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[600px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10">
                    {solution.comparisonColumns.map((col, i) => (
                      <th
                        key={col}
                        className={`py-3.5 px-3 font-extrabold ${
                          i === 1
                            ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/[0.06] rounded-t-xl'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
                  {solution.comparisonRows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`py-3.5 px-3 leading-snug ${
                            cIdx === 0
                              ? 'font-bold text-slate-900 dark:text-white'
                              : cIdx === 1
                              ? 'font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/[0.04]'
                              : 'text-slate-600 dark:text-slate-400'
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
          </section>

          {/* In-Depth Technical Sections */}
          <div className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-6 sm:p-10 shadow-sm space-y-8">
            {solution.sections.map((sec) => (
              <section key={sec.heading} className="space-y-3.5">
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {sec.heading}
                </h2>
                {sec.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed"
                  >
                    {p}
                  </p>
                ))}
              </section>
            ))}

            {/* Step-by-Step Ordered Setup Guide */}
            <section className="pt-4 border-t border-slate-200 dark:border-white/10">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mb-4">
                {solution.stepsTitle}
              </h2>
              <ol className="space-y-3">
                {solution.steps.map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/8 p-4"
                  >
                    <span className="w-7 h-7 rounded-full bg-emerald-500 text-slate-950 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* Dedicated FAQ Section (Question Headings + Direct Standalone Answers) */}
          <section className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-6 sm:p-10 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2">
              <HelpCircle className="w-4 h-4" />
              Frequently Asked Questions
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-6">
              {solution.navLabel} — Common Questions Answered
            </h2>
            <div className="space-y-5">
              {solution.faqs.map((faq) => (
                <div
                  key={faq.q}
                  className="geo-faq-item rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/8 p-5"
                >
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {faq.q}
                  </h3>
                  <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom Conversion Banner */}
          <section className="rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-600 p-6 sm:p-9 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-lg">
            <div className="space-y-1.5 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-100">
                <ShieldCheck className="w-4 h-4" />
                7-Day Free Trial • No Credit Card Required
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight">
                Ready to Connect Your Accounts in Under 60 Seconds?
              </h2>
              <p className="text-sm text-emerald-50/90">
                Test 1 Master + 1 Slave free for 7 days, then scale up to 10 or 30 simultaneous
                cloud accounts anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartTrial}
              className="cursor-pointer inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-extrabold text-sm whitespace-nowrap shadow-xl transition"
            >
              <span>Launch Free Trial</span>
              <ArrowRight className="w-4 h-4 text-emerald-400" />
            </button>
          </section>
        </article>

        {/* Cross-Linking Hub: Other Cloud Copier Solutions + Related Engineering Blog Guides */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-6">
            <h3 className="text-base font-extrabold mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Explore More Cloud Trade Copier Solutions
            </h3>
            <ul className="space-y-2.5 text-sm">
              {otherSolutions.map((item) => (
                <li key={item.slug}>
                  <a
                    href={`/${item.slug}`}
                    onClick={(e) => handleLink(e, `/${item.slug}`)}
                    className="group flex items-center justify-between py-1.5 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium transition"
                  >
                    <span>{item.title.split('—')[0].trim()}</span>
                    <ArrowRight className="w-4 h-4 shrink-0 opacity-60 group-hover:translate-x-1 transition-transform" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#0D1118] border border-slate-200 dark:border-white/10 p-6">
            <h3 className="text-base font-extrabold mb-4 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-500" />
              Related Trade Copying Guides
            </h3>
            <ul className="space-y-2.5 text-sm">
              {BLOG_POSTS.slice(0, 4).map((post) => (
                <li key={post.slug}>
                  <a
                    href={`/blog/${post.slug}`}
                    onClick={(e) => handleLink(e, `/blog/${post.slug}`)}
                    className="group flex items-center justify-between py-1.5 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium transition"
                  >
                    <span className="line-clamp-1 pr-2">{post.title}</span>
                    <ArrowRight className="w-4 h-4 shrink-0 opacity-60 group-hover:translate-x-1 transition-transform" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8">
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to NexaCopier Homepage
          </a>
        </div>
      </div>
    </div>
  );
};
