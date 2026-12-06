import React from 'react';

export const TermsPage: React.FC = () => (
  <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
    <h1 className="text-3xl font-extrabold text-navy-900">Terms &amp; Conditions</h1>
    <p className="text-xs text-slate-500">Last updated: December 2026</p>
    <div className="card-surface space-y-4 p-6 text-sm leading-relaxed text-slate-700">
      <h2 className="text-base font-bold text-navy-900">1. Platform Role</h2>
      <p>
        KAAM-SETU AI provides digital worker identity profiles, portfolio hosting, QR cards, and AI-assisted discovery
        connecting independent skilled workers and customers.
      </p>
      <h2 className="text-base font-bold text-navy-900">2. Verification &amp; AI Disclaimers</h2>
      <p>
        Profile verification reflects review of submitted documents by platform moderators and does not constitute a
        warranty of future workmanship. AI Smart Matching scores and Fair Price Estimator figures are informational aids
        and not fixed market quotes or guarantees.
      </p>
      <h2 className="text-base font-bold text-navy-900">3. Fair Conduct &amp; Authentic Reviews</h2>
      <p>
        Users must provide accurate information and refrain from discriminatory hiring criteria, fake reviews, or
        duplicate spam applications. Violations may result in account suspension by administrators.
      </p>
    </div>
  </div>
);
