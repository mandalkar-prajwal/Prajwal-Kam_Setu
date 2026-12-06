import React from 'react';

export const PrivacyPolicyPage: React.FC = () => (
  <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
    <h1 className="text-3xl font-extrabold text-navy-900">Privacy Policy</h1>
    <p className="text-xs text-slate-500">Last updated: December 2026</p>
    <div className="card-surface space-y-4 p-6 text-sm leading-relaxed text-slate-700">
      <h2 className="text-base font-bold text-navy-900">1. Information We Collect</h2>
      <p>
        KAAM-SETU AI collects profile details voluntarily provided by workers and customers—such as name, trade
        skills, city, work portfolio images, and job requirements—to build worker identities and enable job matching.
      </p>
      <h2 className="text-base font-bold text-navy-900">2. Voice &amp; AI Processing</h2>
      <p>
        Voice onboarding transcripts are processed only when initiated by the user. Extracted fields are always
        presented in an editable review screen and are never saved without explicit user confirmation.
      </p>
      <h2 className="text-base font-bold text-navy-900">3. Document Verification Security</h2>
      <p>
        Identity verification documents are stored in restricted private storage buckets accessible only to the
        submitting worker and authorized administrators for manual review.
      </p>
      <h2 className="text-base font-bold text-navy-900">4. Public Profile Visibility</h2>
      <p>
        Worker portfolio projects, skills, verification badge status, and city/locality are visible on public QR
        profile pages so customers can evaluate suitability. Sensitive private documents are never exposed publicly.
      </p>
    </div>
  </div>
);
