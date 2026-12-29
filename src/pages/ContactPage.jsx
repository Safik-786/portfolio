import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Clock,
  Copy,
  Globe,
  Mail,
  MapPin,
  Paperclip,
  Send,
  Sparkles,
} from 'lucide-react';
import { FaFacebook, FaGithub, FaInstagram, FaLinkedin } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { contactFaqs } from '../constants/portfolioData';
import EditorialHero from '../components/EditorialHero';
import contactHero from '../assets/contact-hero-cutout.webp';

const projectTypes = [
  'Full-Stack Web App',
  'AI / LLM Integration',
  'SaaS MVP',
  'UI/UX & Frontend',
  'Full-Time SDE Role',
];

const timelines = ['ASAP', '1–2 Months', '3+ Months', 'Ongoing / Full-Time'];

const socialChannels = [
  {
    name: 'LinkedIn',
    handle: '/in/mdsafik28',
    href: 'https://www.linkedin.com/in/mdsafik28/',
    icon: FaLinkedin,
  },
  {
    name: 'GitHub',
    handle: '@safik-786',
    href: 'https://github.com/safik-786',
    icon: FaGithub,
  },
  {
    name: 'Instagram',
    handle: '@saffix_28',
    href: 'https://www.instagram.com/saffix_28/',
    icon: FaInstagram,
  },
  {
    name: 'Facebook',
    handle: 'MD Safik',
    href: 'https://www.facebook.com/safikmahammad.mahammad.3/',
    icon: FaFacebook,
  },
];

function useIstTime() {
  const formatIst = () =>
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());

  const [istTime, setIstTime] = useState(formatIst);

  useEffect(() => {
    const id = setInterval(() => setIstTime(formatIst()), 30000);
    return () => clearInterval(id);
  }, []);

  return istTime;
}

export default function ContactPage() {
  const istTime = useIstTime();
  const [selectedType, setSelectedType] = useState(projectTypes[0]);
  const [selectedTimeline, setSelectedTimeline] = useState(timelines[1]);
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    message: '',
  });

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText('ytsafik2@gmail.com');
      setCopied(true);
      toast.success('Email copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info('Email: ytsafik2@gmail.com');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success(`Thank you ${formData.name.toUpperCase()} — inquiry received!`);
    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
    setFormData({ name: '', email: '', company: '', message: '' });
  };

  return (
    <div className="min-h-screen pt-20 pb-24 px-4 sm:px-6 lg:px-8 lg:pt-28">
      <div className="max-w-7xl mx-auto space-y-12">
        <EditorialHero eyebrow="Have something in mind?" lead="Let’s build" accent="something real."
          description="Great products start with a conversation. Tell me what you're imagining, and let's find the right way to bring it to life."
          image={contactHero} alt="Safik at his studio on a phone call, ready to discuss a project">
          <button type="button" onClick={()=>document.getElementById('contact-form')?.scrollIntoView({behavior:'smooth'})}
            className="inline-flex items-center gap-2 rounded-full bg-[#0a3d2e] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#F8E7C9] shadow-md transition-colors hover:bg-[#06261d]">
            Start a conversation <Send className="h-4 w-4"/>
          </button>
          <a href="mailto:ytsafik2@gmail.com" className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#132a22] shadow-sm transition-colors hover:bg-amber-300">
            Email me <Mail className="h-4 w-4"/>
          </a>
        </EditorialHero>
        {/* ── 50/50 Split Studio Card ── */}
        <section id="contact-form" className="scroll-mt-24 rounded-3xl overflow-hidden border border-[#0a3d2e]/20 shadow-xl grid grid-cols-1 lg:grid-cols-12">
          {/* Left Concierge Panel (Dark Forest) */}
          <div className="lg:col-span-5 bg-[#0a3d2e] text-[#F8E7C9] p-7 sm:p-10 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-semibold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5" />
                Available for collaborations
              </div>

              <h2 className="font-cursive-lead text-3xl sm:text-4xl font-normal text-white leading-tight">Get in touch.</h2>

              {/* Live IST Status Pill */}
              <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <div>
                    <div className="text-xs font-semibold text-white">Local Time · IST</div>
                    <div className="text-[11px] text-[#F8E7C9]/75">Bhubaneswar, India</div>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 text-sm font-mono font-semibold text-amber-300">
                  <Clock className="w-4 h-4" />
                  <span>{istTime}</span>
                </div>
              </div>
            </div>

            {/* Direct Email + Socials */}
            <div className="space-y-5 pt-4 border-t border-white/15">
              <div>
                <div className="text-[11px] uppercase tracking-widest text-[#F8E7C9]/65 mb-1">
                  Direct Email (&lt;24h reply)
                </div>
                <div className="text-lg font-medium text-white break-all">ytsafik2@gmail.com</div>
                <div className="flex flex-wrap gap-2.5 mt-3">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-[#132a22] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied!' : 'Copy Email'}</span>
                  </button>
                  <a
                    href="mailto:ytsafik2@gmail.com"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Mail App</span>
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {socialChannels.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.name}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 p-3 flex items-center gap-2.5 transition-colors"
                    >
                      <Icon className="w-4 h-4 text-amber-300 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white">{item.name}</div>
                        <div className="text-[10px] text-[#F8E7C9]/70 truncate">{item.handle}</div>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Paper Intake Canvas */}
          <div className="lg:col-span-7 bg-[#fffdf8] p-7 sm:p-10">
            {submitted ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="h-full flex flex-col items-center justify-center py-14 text-center space-y-5"
              >
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-600/30 text-emerald-700 flex items-center justify-center">
                  <Check className="w-8 h-8" />
                </div>
                <div className="space-y-2 max-w-md">
                  <h2 className="text-2xl font-medium text-[#132a22]">
                    Inquiry Sent Successfully
                  </h2>
                  <p className="text-sm text-[#3d5a50] leading-relaxed">
                    Thanks <strong className="text-[#0a3d2e]">{formData.name}</strong>! I received
                    your <strong className="text-[#0a3d2e]">{selectedType}</strong> inquiry (
                    {selectedTimeline}) and will respond to{' '}
                    <span className="underline">{formData.email}</span> shortly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-6 py-2.5 rounded-full bg-[#0a3d2e] text-[#F8E7C9] text-xs font-semibold uppercase tracking-wider cursor-pointer hover:bg-[#06261d]"
                >
                  Send Another Inquiry
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-widest text-[#0a3d2e]">
                    Project & Role Brief
                  </span>
                  <h2 className="text-2xl font-medium text-[#132a22] mt-1">
                    Tell me what you’re building
                  </h2>
                </div>

                {/* Inquiry Type Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#132a22]">
                    1. Select Engagement Type
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {projectTypes.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSelectedType(type)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          selectedType === type
                            ? 'bg-[#0a3d2e] text-[#F8E7C9] border-[#0a3d2e]'
                            : 'bg-[#F8E7C9]/45 text-[#1c3a30] border-[#0a3d2e]/15 hover:bg-[#F8E7C9]'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Timeline Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#132a22]">
                    2. Target Timeline
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {timelines.map((tl) => (
                      <button
                        key={tl}
                        type="button"
                        onClick={() => setSelectedTimeline(tl)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          selectedTimeline === tl
                            ? 'bg-amber-400 text-[#132a22] border-amber-500'
                            : 'bg-[#F8E7C9]/45 text-[#1c3a30] border-[#0a3d2e]/15 hover:bg-[#F8E7C9]'
                        }`}
                      >
                        {tl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Form Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-[#132a22]">
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Alex Morgan"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#F8E7C9]/30 border border-[#0a3d2e]/20 text-sm text-[#132a22] focus:outline-none focus:border-[#0a3d2e]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="contact-email" className="block text-xs font-semibold text-[#132a22]">
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="alex@company.com"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#F8E7C9]/30 border border-[#0a3d2e]/20 text-sm text-[#132a22] focus:outline-none focus:border-[#0a3d2e]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-company" className="block text-xs font-semibold text-[#132a22]">
                    Company / Team (Optional)
                  </label>
                  <input
                    id="contact-company"
                    type="text"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    placeholder="Startup Inc. or Hiring Team"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#F8E7C9]/30 border border-[#0a3d2e]/20 text-sm text-[#132a22] focus:outline-none focus:border-[#0a3d2e]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-message" className="block text-xs font-semibold text-[#132a22]">
                    Project Brief / Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Share your product goals, key features, or role details..."
                    className="w-full px-4 py-3 rounded-xl bg-[#F8E7C9]/30 border border-[#0a3d2e]/20 text-sm text-[#132a22] focus:outline-none focus:border-[#0a3d2e] resize-none"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#3d5a50]">
                    <Paperclip className="w-3.5 h-3.5" />
                    Topic: <strong className="text-[#0a3d2e]">{selectedType}</strong>
                  </span>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#0a3d2e] hover:bg-[#06261d] text-[#F8E7C9] text-xs font-semibold uppercase tracking-wider shadow-md transition-all cursor-pointer"
                  >
                    <span>Send Inquiry</span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* ── Bottom Row: Location Map + FAQ Accordion ── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 rounded-3xl bg-[#fffdf8] border-2 border-[#0a3d2e]/15 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-[#0a3d2e]/15 flex items-center justify-between text-xs bg-[#F8E7C9]/45">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0a3d2e]">
                <MapPin className="w-3.5 h-3.5" />
                Bhubaneswar, Odisha, India
              </span>
              <span className="inline-flex items-center gap-1 text-[#3d5a50]">
                <Globe className="w-3.5 h-3.5" />
                Remote Worldwide
              </span>
            </div>
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2689.3489471800904!2d85.81161057339955!3d20.02975622134336!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a19bbab51d6ffd5%3A0xadc298b04863a15b!2zTUFTSklELUFMLVFBU0lNIC8g2YXYs9is2K8g2KfZhNmC2KfYs9mF24w!5e1!3m2!1sen!2sin!4v1740899022821!5m2!1sen!2sin"
              width="100%"
              height="270"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Bhubaneswar Location"
            />
          </div>

          <div className="lg:col-span-7 rounded-3xl bg-[#fffdf8] border-2 border-[#0a3d2e]/15 p-6 sm:p-8 space-y-5 shadow-sm">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#0a3d2e]">
                FAQ
              </span>
              <h2 className="text-2xl font-medium text-[#132a22] mt-0.5">
                Common Questions Before Reaching Out
              </h2>
            </div>

            <div className="space-y-3">
              {contactFaqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className="rounded-2xl bg-[#F8E7C9]/35 border border-[#0a3d2e]/15 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-[#132a22]">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#0a3d2e] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs sm:text-sm text-[#2a453c] leading-relaxed border-t border-[#0a3d2e]/10 pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
