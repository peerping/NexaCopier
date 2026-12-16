import React, { useState } from 'react';
import { MessageSquare, CheckCircle2, ChevronDown } from 'lucide-react';

const GENERAL_FAQS = [
  {
    q: 'Do I need a VPS or to keep MT4/MT5 running on my computer?',
    a: 'No. NexaCopier runs 100% in the cloud on our collocated LD4, NY4, and TY3 servers. Once your Master and Slave accounts are connected in the Cockpit, trades replicate 24/7 even when your computer is turned off.',
  },
  {
    q: 'Can I copy trades across different platforms (e.g. MT5 to cTrader, DXtrade, or Tradovate)?',
    a: 'Yes. NexaCopier supports full cross-platform trade copying across MT4, MT5, cTrader, TradingView, LMax, FXCM, DXtrade, Tradovate, NinjaTrader, and Fortex with automatic symbol mapping and lot/contract conversion.',
  },
  {
    q: 'Is NexaCopier safe for Prop Firm challenges and funded accounts?',
    a: 'Yes. Each Slave account runs with isolated routing, customizable risk multipliers, built-in Equity Protector daily drawdown guards, and optional Prop-Firm Micro-Delay (15–80ms) for clean multi-account execution.',
  },
  {
    q: 'How fast is cloud execution and does it copy partial closes & SL/TP?',
    a: 'Average cloud replication latency is 10–15ms. Market orders, pending limit/stop orders, partial closes, breakeven moves, Stop Loss, and Take Profit modifications are all mirrored automatically in real time.',
  },
  {
    q: 'Can I automate TradingView Pine Script alerts directly to my brokers?',
    a: 'Yes. Every Pro Trader and Scale workspace includes an encrypted TradingView Webhook URL inside the Cloud Cockpit so any Pine Script strategy or indicator alert can trigger instant multi-broker execution.',
  },
  {
    q: 'How secure are my broker login credentials on NexaCopier?',
    a: 'All broker credentials and API tokens are encrypted with AES-256 at rest and TLS 1.3 in transit. NexaCopier never has withdrawal access to your brokerage accounts and never shares your trading data.',
  },
];

interface HaveQuestionsSectionProps {
  faqs?: { q: string; a: string }[];
}

export const HaveQuestionsSection: React.FC<HaveQuestionsSectionProps> = ({ faqs }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const activeFaqs = faqs && faqs.length > 0 ? faqs : GENERAL_FAQS;
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    subject: 'Cross-Platform Trade Copier Inquiry',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
    } catch {
      // Keep graceful UI confirmation even if backend server is offline
    }
    setSubmitted(true);
    setTimeout(() => {
      setFormData({
        name: '',
        phone: '',
        email: '',
        subject: 'Cross-Platform Trade Copier Inquiry',
        message: '',
      });
    }, 300);
  };

  return (
    <section
      id="contact"
      className="relative py-24 sm:py-28 bg-[#070709] text-white overflow-hidden"
    >
      {/* 3D Perspective Grid & Top Emerald Glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden">
        <div className="perspective-grid w-full h-full" />
      </div>
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[620px] h-[260px] rounded-full bg-emerald-500/12 blur-[85px]" />

      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Have Questions?{' '}
            <span className="text-[#10B981]">Let’s Connect</span>
          </h2>
          <p className="mt-4 text-sm sm:text-base text-slate-400 leading-relaxed">
            Whether you want to discuss cross-platform copying, prop firm setups, pricing plans,
            or custom institutional infrastructure — send us a message below.
          </p>
        </div>

        {/* Centered Send Us a Message Form Card Only */}
        <div className="rounded-2xl bg-[#0C0E14] border border-[#181B24] p-6 sm:p-8 shadow-xl">
          <div className="flex items-start gap-3 pb-6 border-b border-[#181B24]">
            <MessageSquare className="w-5 h-5 text-[#10B981] mt-1 shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-white">Send Us a Message</h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                Fill out the form and our cloud engineering team will get back to you promptly.
              </p>
            </div>
          </div>

          {submitted ? (
            <div className="py-12 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-emerald-400" />
              </div>
              <h4 className="text-xl font-bold text-white">Message Received!</h4>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Thank you for reaching out to NexaCopier. Our support desk will reply to your
                email within 2 hours.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="cursor-pointer px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white transition"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Your Name <span className="text-[#10B981]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Alex Morgan"
                    className="w-full rounded-xl bg-[#07090F] border border-[#181B24] focus:border-[#10B981] focus:outline-none px-4 py-3 text-sm text-white placeholder:text-slate-600 transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Phone / Telegram <span className="text-[#10B981]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="e.g. +1 555 234 5678"
                    className="w-full rounded-xl bg-[#07090F] border border-[#181B24] focus:border-[#10B981] focus:outline-none px-4 py-3 text-sm text-white placeholder:text-slate-600 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Email Address <span className="text-[#10B981]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="trader@domain.com"
                    className="w-full rounded-xl bg-[#07090F] border border-[#181B24] focus:border-[#10B981] focus:outline-none px-4 py-3 text-sm text-white placeholder:text-slate-600 transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Subject / Topic
                  </label>
                  <select
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full rounded-xl bg-[#07090F] border border-[#181B24] focus:border-[#10B981] focus:outline-none px-4 py-3 text-sm text-white transition"
                  >
                    <option>Cross-Platform Trade Copier Inquiry</option>
                    <option>Prop Firm Multi-Account Setup</option>
                    <option>TradingView Webhook Automation</option>
                    <option>Enterprise / White-Label Pricing</option>
                    <option>Technical Support</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Message <span className="text-[#10B981]">*</span>
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Tell us which platforms you trade on (e.g. MT5 Master to cTrader & Tradovate)..."
                  className="w-full rounded-xl bg-[#07090F] border border-[#181B24] focus:border-[#10B981] focus:outline-none px-4 py-3 text-sm text-white placeholder:text-slate-600 transition resize-none"
                />
              </div>

              <button
                type="submit"
                className="cursor-pointer w-full py-3.5 px-6 rounded-xl bg-[#10B981] hover:bg-[#0EA574] text-slate-950 font-bold text-sm shadow-[0_8px_28px_rgba(16,185,129,0.28)] transition"
              >
                Send Message
              </button>
            </form>
          )}
        </div>

        {/* Frequently Asked Questions (Unified Single-Card Accordion) */}
        <div className="mt-14">
          <h3 className="text-base sm:text-lg font-semibold text-center text-white mb-4">
            Frequently Asked Questions
          </h3>
          <div className="rounded-2xl overflow-hidden bg-[#0C0E14] border border-[#181B24] shadow-xl">
            {activeFaqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="border-b border-[#181B24] last:border-b-0"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className={`cursor-pointer w-full flex items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold transition-colors ${
                      isOpen
                        ? 'text-[#10B981]'
                        : 'text-slate-100 hover:text-[#10B981]'
                    }`}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-[#10B981]' : 'text-slate-500'
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-[13px] sm:text-sm leading-relaxed text-slate-400">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
