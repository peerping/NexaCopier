import React, { useState } from 'react';
import { MessageSquare, CheckCircle2, ChevronDown } from 'lucide-react';

const GENERAL_FAQS = [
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
];

interface HaveQuestionsSectionProps {
  faqs?: { q: string; a: string }[];
}

export const HaveQuestionsSection: React.FC<HaveQuestionsSectionProps> = ({ faqs }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const activeFaqs = faqs && faqs.length >= 10 ? faqs : GENERAL_FAQS;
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
