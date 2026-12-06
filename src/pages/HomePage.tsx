import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  ChevronDown,
  Cpu,
  Hammer,
  HardHat,
  MapPin,
  Mic,
  Paintbrush,
  QrCode,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { fetchWorkers } from '../services/dataService';
import type { WorkerProfile } from '../types/database';
import { AvailabilityBadge, VerificationBadge } from '../components/StatusPill';
import { formatINR } from '../utils/constants';

const CATEGORIES = [
  { name: 'Electrician', icon: Zap, desc: 'Wiring, MCB panels, inverter & solar' },
  { name: 'Plumber', icon: Wrench, desc: 'CPVC piping, bathroom & tank fittings' },
  { name: 'Carpenter', icon: Hammer, desc: 'Modular kitchens, doors & wardrobes' },
  { name: 'Painter', icon: Paintbrush, desc: 'Emulsion, putty & waterproofing' },
  { name: 'Mason', icon: HardHat, desc: 'Brickwork, plastering & tiling' },
  { name: 'Welder', icon: Cpu, desc: 'Safety grills, gates & fabrication' },
];

const FAQS = [
  {
    q: 'How does a worker get a Digital Identity & QR Card?',
    a: 'Sign up via standard form or AI Voice Onboarding in English, Hindi, or Marathi. KAAM-SETU AI immediately assigns a unique Worker ID (like KS-000101) and a downloadable QR code card linking to your public skill portfolio.',
  },
  {
    q: 'Are worker profiles automatically marked as verified?',
    a: 'No. Every profile starts as "Not Submitted" and must go through document submission and explicit administrator review before receiving a "Verified" badge.',
  },
  {
    q: 'How does AI Smart Matching choose workers?',
    a: 'Our Gemini-powered matching engine evaluates strictly job-relevant attributes: required profession, skills overlap, experience, city/location, availability, and budget compatibility. It never considers caste, religion, or gender.',
  },
  {
    q: 'Who can leave ratings and reviews?',
    a: 'Only customers whose job has been officially marked as completed on KAAM-SETU AI can submit one verified review for that completed job.',
  },
];

export const HomePage: React.FC = () => {
  const { t } = useLanguage();
  const [featuredWorkers, setFeaturedWorkers] = useState<WorkerProfile[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    fetchWorkers().then((list) => setFeaturedWorkers(list.slice(0, 3)));
  }, []);

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white">
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              {t('hero.badge')}
            </span>

            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
              {t('hero.title')}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {t('hero.subtitle')}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/workers" className="btn-primary px-6 py-3 text-base">
                {t('hero.ctaPrimary')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register/worker"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20"
              >
                {t('hero.ctaSecondary')}
              </Link>
              <Link
                to="/register/worker?voice=1"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-200 transition-all hover:bg-emerald-500/25"
              >
                <Mic className="h-4 w-4" />
                {t('hero.voiceCta')}
              </Link>
            </div>

            <p className="text-xs font-medium text-slate-400">
              {t('brand.slogan')} • {t('brand.tagline')}
            </p>
          </div>

          {/* Hero Visual: Interactive Digital Worker Identity Preview */}
          <div className="relative">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 font-bold text-white shadow-md">
                    RK
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-white">Ramesh Kulkarni</h3>
                      <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                        SAMPLE
                      </span>
                    </div>
                    <p className="text-xs text-emerald-300">Senior Electrician • 8 Years Exp • Pune</p>
                  </div>
                </div>
                <span className="rounded-lg bg-navy-950/60 px-2.5 py-1 font-mono text-xs text-emerald-200">
                  KS-SAMPLE-101
                </span>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-navy-950/50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Verified Skill Portfolio
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {['3-Phase Wiring', 'MCB Panel', 'Solar Setup'].map((s) => (
                      <span key={s} className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-white">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center gap-2 text-xs text-emerald-300">
                    <BadgeCheck className="h-4 w-4" />
                    <span>QR Digital ID Ready</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-white p-4 text-navy-900">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700">AI Smart Match</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-extrabold text-emerald-800">
                      94% Fit
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    Matches 3 required skills, Pune locality, and immediate availability.
                  </p>
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-warm-50 p-2 text-[11px] font-semibold text-navy-800">
                    <QrCode className="h-4 w-4 text-navy-900" />
                    <span>Instant Scan-to-Verify Card</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DEMO / SAMPLE STATISTICS */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Platform Snapshot (Illustrative Sample Metrics for Demo)
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              {t('common.demoBadge')}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { label: 'Trades Supported', value: '10+', note: 'Sample categories' },
              { label: 'Voice Languages', value: 'EN / HI / MR', note: 'Live speech capture' },
              { label: 'Digital ID Format', value: 'QR + URL', note: 'Live profile routing' },
              { label: 'AI Matching Criteria', value: '6 Factors', note: 'Zero-bias scoring' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-slate-200/80 bg-warm-50 p-4">
                <p className="text-2xl font-extrabold text-navy-900">{stat.value}</p>
                <p className="mt-0.5 text-sm font-semibold text-navy-700">{stat.label}</p>
                <p className="text-xs text-slate-500">{stat.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* POPULAR CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">Popular Skilled Categories</h2>
            <p className="mt-1 text-sm text-slate-600">
              Discover trained tradespeople across residential, commercial, and industrial projects.
            </p>
          </div>
          <Link to="/workers" className="text-sm font-semibold text-emerald-700 hover:underline">
            Browse all workers →
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                to={`/workers?profession=${encodeURIComponent(cat.name)}`}
                className="card-surface group flex items-start gap-4 p-5 hover:border-emerald-300 hover:shadow-card-hover"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-bold text-navy-900">{cat.name}</h3>
                  <p className="mt-1 text-xs text-slate-600">{cat.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">How KAAM-SETU AI Works</h2>
            <p className="mt-2 text-sm text-slate-600">
              Built for simplicity on low-bandwidth mobile devices and clarity for homeowners &amp; contractors.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Voice or Form Registration',
                desc: 'Workers speak in Marathi, Hindi, or English (or type manually) to build a structured skill profile with a unique Worker ID.',
                icon: Mic,
              },
              {
                step: '02',
                title: 'Visual Portfolio & QR ID',
                desc: 'Upload before-and-after project photos with AI-polished descriptions and download a scannable QR digital identity card.',
                icon: QrCode,
              },
              {
                step: '03',
                title: 'AI Smart Matching & Hiring',
                desc: 'Customers post jobs and get explainable AI worker recommendations. Completed jobs build verified ratings & work history.',
                icon: Briefcase,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="rounded-2xl border border-slate-200 bg-warm-50 p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-emerald-700">STEP {item.step}</span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-navy-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED SAMPLE WORKER PROFILES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">Featured Worker Profiles</h2>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                SAMPLE PROFILES
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Preview how digital identities, portfolios, and verification status appear on the platform.
            </p>
          </div>
          <Link to="/workers" className="btn-outline text-xs">
            Explore Worker Directory
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {featuredWorkers.map((w) => (
            <div key={w.id} className="card-surface flex flex-col justify-between p-5 hover:shadow-card-hover">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={w.avatarUrl}
                      alt={w.fullName}
                      className="h-14 w-14 rounded-2xl border border-slate-200 object-cover"
                    />
                    <div>
                      <h3 className="font-bold text-navy-900">{w.fullName}</h3>
                      <p className="text-xs font-semibold text-emerald-700">
                        {w.profession} • {w.experienceYears} yrs
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3 w-3" />
                        {w.locality}, {w.city}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <VerificationBadge status={w.verificationStatus} />
                  <AvailabilityBadge availability={w.availability} />
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {w.skills.slice(0, 3).map((sk) => (
                    <span
                      key={sk}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-navy-800"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <div>
                  <span className="text-sm font-extrabold text-navy-900">{formatINR(w.expectedDailyRate)}</span>
                  <span className="text-xs text-slate-500">/day</span>
                </div>
                <Link to={`/workers/${w.workerCode}`} className="btn-primary px-3.5 py-2 text-xs">
                  {t('common.viewProfile')}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* AI FEATURES SHOWCASE */}
      <section className="bg-navy-900 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-300">
              AI Built With Responsibility
            </span>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              Practical Gemini AI Tools for Workers &amp; Hirers
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Mic,
                title: 'Voice-to-Profile Onboarding',
                desc: 'Speak in Marathi, Hindi, or English. AI extracts structured fields for mandatory review & user confirmation—never saved automatically.',
              },
              {
                icon: Sparkles,
                title: 'AI Portfolio Assistant',
                desc: 'Turn simple project notes like "I installed wiring in a 3BHK house" into crisp titles, skill tags, and categories.',
              },
              {
                icon: ShieldCheck,
                title: 'Explainable Fair Matching',
                desc: 'Transparent match percentages with skill, location, experience, and budget breakdowns—plus a deterministic fallback engine.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="rounded-2xl border border-white/15 bg-white/5 p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SAMPLE TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">Community Stories</h2>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            ILLUSTRATIVE SAMPLE TESTIMONIALS
          </span>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {[
            {
              quote:
                '"Sample Story: Carrying a laminated QR ID card with photos of my MCB panels helped me explain my wiring work clearly to apartment societies in Pune."',
              author: 'Ramesh K. (Sample Worker Persona)',
              role: 'Electrician • Pune',
            },
            {
              quote:
                '"Sample Story: Being able to inspect past before-and-after work photos and see why a worker matched our job requirements made hiring transparent."',
              author: 'Ananya D. (Sample Customer Persona)',
              role: 'Homeowner • Baner, Pune',
            },
          ].map((item) => (
            <div key={item.author} className="card-surface p-6">
              <div className="flex gap-1 text-amber-500">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">{item.quote}</p>
              <div className="mt-4 flex items-center gap-2 text-xs">
                <Users className="h-4 w-4 text-emerald-600" />
                <span className="font-bold text-navy-900">{item.author}</span>
                <span className="text-slate-500">• {item.role}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-extrabold text-navy-900 sm:text-3xl">Frequently Asked Questions</h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((faq, idx) => (
              <div key={faq.q} className="rounded-2xl border border-slate-200 bg-warm-50">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-bold text-navy-900"
                >
                  <span className="text-sm sm:text-base">{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      openFaq === idx ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && <p className="px-5 pb-4 text-sm leading-relaxed text-slate-600">{faq.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
