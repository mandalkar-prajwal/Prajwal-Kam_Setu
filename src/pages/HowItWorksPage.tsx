import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Camera, CheckCircle2, Mic, QrCode, Search, Sparkles } from 'lucide-react';

export const HowItWorksPage: React.FC = () => (
  <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
    <div className="max-w-2xl">
      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">STEP-BY-STEP</span>
      <h1 className="mt-3 text-3xl font-extrabold text-navy-900 sm:text-4xl">How KAAM-SETU AI Works</h1>
      <p className="mt-2 text-sm text-slate-600">
        Designed for both skilled workers building their digital reputation and customers seeking dependable trades.
      </p>
    </div>

    <div className="grid gap-8 lg:grid-cols-2">
      <div className="card-surface p-6 space-y-5">
        <h2 className="text-xl font-bold text-navy-900">For Workers (कारीगर / कामगार)</h2>
        {[
          { icon: Mic, title: '1. Register by Voice or Form', desc: 'Speak in Marathi, Hindi, or English, review the extracted profile, and save.' },
          { icon: Camera, title: '2. Build Your Work Portfolio', desc: 'Upload before-and-after project photos and let AI polish your project descriptions.' },
          { icon: QrCode, title: '3. Share Your QR Identity Card', desc: 'Download your printable QR ID card so customers can scan and verify your work anywhere.' },
          { icon: Briefcase, title: '4. Apply & Grow Work History', desc: 'Apply to verified jobs, track status updates, and collect genuine reviews after completion.' },
        ].map((step) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="flex gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-navy-900">{step.title}</h3>
                <p className="text-xs text-slate-600">{step.desc}</p>
              </div>
            </div>
          );
        })}
        <Link to="/register/worker" className="btn-primary w-full">
          Start Worker Registration
        </Link>
      </div>

      <div className="card-surface p-6 space-y-5">
        <h2 className="text-xl font-bold text-navy-900">For Customers &amp; Contractors</h2>
        {[
          { icon: Briefcase, title: '1. Post a Clear Job Requirement', desc: 'Specify trade, skills, location, timeline, and estimated budget range.' },
          { icon: Sparkles, title: '2. Get AI Smart Match Rankings', desc: 'Review transparent skill, experience, and location match percentages.' },
          { icon: Search, title: '3. Inspect Portfolios & Shortlist', desc: 'Compare before-and-after project photos and shortlist candidates.' },
          { icon: CheckCircle2, title: '4. Confirm Completion & Review', desc: 'Mark jobs completed and leave an authentic rating tied to that real job.' },
        ].map((step) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="flex gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-navy-900">{step.title}</h3>
                <p className="text-xs text-slate-600">{step.desc}</p>
              </div>
            </div>
          );
        })}
        <Link to="/register/customer" className="btn-secondary w-full">
          Register as Customer
        </Link>
      </div>
    </div>
  </div>
);
