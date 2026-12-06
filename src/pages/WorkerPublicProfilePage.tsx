import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  Eye,
  Flag,
  Languages,
  MapPin,
  Phone,
  Star,
} from 'lucide-react';
import { QRIdentityCard } from '../components/QRIdentityCard';
import { AvailabilityBadge, VerificationBadge } from '../components/StatusPill';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchWorkerByIdOrCode,
  incrementWorkerViews,
  submitContentReport,
} from '../services/dataService';
import type { CompletedJob, PortfolioProject, Review, WorkerProfile } from '../types/database';
import { formatINR } from '../utils/constants';

export const WorkerPublicProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [worker, setWorker] = useState<WorkerProfile | null>(null);
  const [portfolios, setPortfolios] = useState<PortfolioProject[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [completedJobs, setCompletedJobs] = useState<CompletedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchWorkerByIdOrCode(id)
      .then((res) => {
        setWorker(res.worker);
        setPortfolios(res.portfolios);
        setReviews(res.reviews);
        setCompletedJobs(res.completedJobs);
        if (res.worker) incrementWorkerViews(res.worker.id);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!worker) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-navy-900">Worker Profile Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">No worker matched ID or code "{id}".</p>
        <Link to="/workers" className="btn-primary mt-6">
          Browse All Workers
        </Link>
      </div>
    );
  }

  const categories = ['All', ...Array.from(new Set(portfolios.map((p) => p.category)))];
  const visiblePortfolios =
    categoryFilter === 'All' ? portfolios : portfolios.filter((p) => p.category === categoryFilter);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please login to submit a report.', 'info');
      return;
    }
    if (reportReason.trim().length < 5) {
      showToast('Please enter a brief reason.', 'error');
      return;
    }
    await submitContentReport({
      reporterId: user.id,
      targetType: 'worker',
      targetId: worker.id,
      targetLabel: `${worker.fullName} (${worker.workerCode})`,
      reason: reportReason,
    });
    setReportOpen(false);
    setReportReason('');
    showToast('Report submitted for administrator review.', 'success');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Sample Banner if Demo Profile */}
      {worker.isSample && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
          SAMPLE WORKER PROFILE: Displayed for demonstration. Verification &amp; reviews on sample records are
          illustrative.
        </div>
      )}

      {/* Profile Header */}
      <div className="card-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex flex-wrap items-center gap-5">
            <img
              src={
                worker.avatarUrl ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(worker.fullName)}&background=0D9468&color=fff`
              }
              alt={worker.fullName}
              className="h-24 w-24 rounded-3xl border-2 border-emerald-200 object-cover shadow-sm"
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-navy-900">{worker.fullName}</h1>
                <span className="rounded-lg bg-navy-900 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                  {worker.workerCode}
                </span>
              </div>
              <p className="text-base font-semibold text-emerald-700">
                {worker.profession} • {worker.experienceYears} Years Experience
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  {worker.locality ? `${worker.locality}, ` : ''}
                  {worker.city}, {worker.state}
                </span>
                <span className="flex items-center gap-1">
                  <Languages className="h-3.5 w-3.5 text-navy-700" />
                  {worker.languagesKnown.join(', ')}
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 text-slate-400" />
                  {worker.profileViews} views
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <VerificationBadge status={worker.verificationStatus} />
                <AvailabilityBadge availability={worker.availability} />
                {worker.reviewCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 border border-amber-200">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {worker.ratingAvg.toFixed(1)} ({worker.reviewCount})
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="text-right">
              <p className="text-xs font-semibold text-slate-500">Expected Daily Rate</p>
              <p className="text-2xl font-extrabold text-navy-900">{formatINR(worker.expectedDailyRate)}</p>
            </div>
            {user ? (
              <div className="flex items-center gap-2">
                <a
                  href={`tel:${worker.phone}`}
                  className="btn-primary text-xs"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {worker.phone || 'Contact Worker'}
                </a>
                <button
                  type="button"
                  onClick={() => setReportOpen((v) => !v)}
                  className="btn-outline px-2.5 py-2 text-xs text-slate-500"
                  title="Report profile"
                >
                  <Flag className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn-primary text-xs">
                Sign In to Contact / Hire
              </Link>
            )}
          </div>
        </div>

        {reportOpen && (
          <form onSubmit={handleReportSubmit} className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-xs font-bold text-rose-900">Report Profile for Moderation Review</p>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe issue (e.g. misleading claims, inappropriate content)..."
                className="input-field flex-1"
              />
              <button type="submit" className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white">
                Submit Report
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 grid gap-6 border-t border-slate-100 pt-6 md:grid-cols-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">About &amp; Work Ethic</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {worker.bio || 'No bio added yet.'}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              <strong>Preferred Work Areas:</strong> {worker.preferredWorkLocation || worker.city}
            </p>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Verified Skill Tags</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {worker.skills.map((s) => (
                <span
                  key={s}
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Work Portfolio Gallery */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-navy-900">Work Portfolio ({portfolios.length})</h2>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  categoryFilter === cat
                    ? 'bg-navy-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {visiblePortfolios.length === 0 ? (
          <div className="card-surface p-8 text-center text-sm text-slate-500">
            No portfolio projects uploaded yet.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {visiblePortfolios.map((proj) => (
              <div key={proj.id} className="card-surface overflow-hidden">
                {proj.beforeImageUrl && proj.afterImageUrl ? (
                  <div className="grid grid-cols-2 gap-1 bg-slate-100">
                    <div className="relative">
                      <img src={proj.beforeImageUrl} alt="Before" className="h-44 w-full object-cover" />
                      <span className="absolute left-2 top-2 rounded bg-navy-950/80 px-2 py-0.5 text-[10px] font-bold text-white">
                        BEFORE
                      </span>
                    </div>
                    <div className="relative">
                      <img src={proj.afterImageUrl} alt="After" className="h-44 w-full object-cover" />
                      <span className="absolute left-2 top-2 rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        AFTER
                      </span>
                    </div>
                  </div>
                ) : proj.imageUrls[0] ? (
                  <img src={proj.imageUrls[0]} alt={proj.title} className="h-48 w-full object-cover" />
                ) : null}

                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      {proj.category}
                    </span>
                    {proj.completionDate && (
                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        <Calendar className="h-3 w-3" />
                        {proj.completionDate}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-navy-900">{proj.title}</h3>
                  <p className="text-xs leading-relaxed text-slate-600">{proj.description}</p>
                  {proj.location && (
                    <p className="flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3 w-3" />
                      {proj.location}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {proj.skillsUsed.map((sk) => (
                      <span key={sk} className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-navy-800">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Completed Work History & Genuine Reviews */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
            <Briefcase className="h-5 w-5 text-emerald-600" />
            Verified Employment History ({completedJobs.length})
          </h2>
          <div className="mt-4 space-y-3">
            {completedJobs.length === 0 ? (
              <p className="text-sm text-slate-500">No completed platform jobs recorded yet.</p>
            ) : (
              completedJobs.map((cj) => (
                <div key={cj.id} className="rounded-xl border border-slate-100 bg-warm-50 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-navy-900">{cj.jobTitle}</p>
                    <span className="text-xs font-bold text-emerald-700">{formatINR(cj.agreedAmount)}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{cj.completionNotes}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Confirmed by {cj.customerName || 'Customer'} •{' '}
                    {new Date(cj.completedAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card-surface p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
            <Star className="h-5 w-5 text-amber-500" />
            Customer Reviews ({reviews.length})
          </h2>
          <div className="mt-4 space-y-3">
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews yet. Reviews can only be added after job completion.</p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="rounded-xl border border-slate-100 bg-warm-50 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy-900">{rev.reviewerName}</span>
                    <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {rev.rating}/5
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* QR Digital Identity Card */}
      <section className="card-surface p-6">
        <h2 className="mb-4 text-lg font-bold text-navy-900">QR Digital Worker Identity Card</h2>
        <QRIdentityCard worker={worker} />
      </section>
    </div>
  );
};
