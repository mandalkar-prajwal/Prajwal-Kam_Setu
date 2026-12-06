import React from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, ShieldCheck, Users } from 'lucide-react';

export const AboutPage: React.FC = () => (
  <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
    <section className="space-y-4">
      <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
        ABOUT KAAM-SETU AI
      </span>
      <h1 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">
        Building Digital Dignity for India’s Skilled Workforce
      </h1>
      <p className="max-w-3xl text-base leading-relaxed text-slate-600">
        Millions of skilled electricians, plumbers, carpenters, masons, painters, and welders power India’s homes and
        infrastructure every day, yet remain invisible online without verifiable work histories or professional
        portfolios. KAAM-SETU AI bridges this gap with voice-first onboarding, visual portfolios, QR identity cards,
        and transparent AI-assisted matching.
      </p>
    </section>

    <section className="grid gap-6 md:grid-cols-3">
      {[
        {
          icon: Users,
          title: 'Worker-First Identity',
          desc: 'Every worker receives a unique Worker ID and downloadable QR card linking directly to their real projects and skills.',
        },
        {
          icon: ShieldCheck,
          title: 'Honest Trust Signals',
          desc: 'Verification badges are granted only after administrator review, and reviews are strictly linked to completed jobs.',
        },
        {
          icon: Award,
          title: 'Fair & Inclusive AI',
          desc: 'Voice onboarding supports Marathi, Hindi, and English, while smart matching evaluates skills and availability without bias.',
        },
      ].map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.title} className="card-surface p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-navy-900">{card.title}</h3>
            <p className="mt-2 text-sm text-slate-600">{card.desc}</p>
          </div>
        );
      })}
    </section>

    <section className="rounded-3xl bg-navy-900 p-8 text-white">
      <h2 className="text-2xl font-bold">Core Principles</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 text-sm text-slate-200">
        {[
          'Zero auto-verified claims — admin review required',
          'Worker confirmation mandatory before saving AI voice profiles',
          'Anti-discriminatory AI matching criteria',
          'Clear separation between sample demo profiles and live users',
        ].map((point) => (
          <li key={point} className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/register/worker" className="btn-primary">
          Join as a Worker
        </Link>
        <Link to="/workers" className="btn-outline border-white/25 bg-white/10 text-white hover:bg-white/20">
          Find Skilled Workers
        </Link>
      </div>
    </section>
  </div>
);
