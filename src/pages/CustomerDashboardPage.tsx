import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import { ApplicationStatusBadge, VerificationBadge } from '../components/StatusPill';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { matchWorkersWithAI } from '../services/aiService';
import {
  confirmJobCompletion,
  createJob,
  fetchApplicationsForCustomer,
  fetchCompletedJobsForCustomer,
  fetchJobs,
  fetchReviews,
  fetchShortlistedForCustomer,
  fetchWorkers,
  submitReview,
  toggleShortlistWorker,
  updateApplicationStatus,
  updateJobStatus,
} from '../services/dataService';
import type {
  AIMatchResult,
  CompletedJob,
  Job,
  JobApplication,
  JobType,
  Review,
  ShortlistedWorker,
  WorkerProfile,
} from '../types/database';
import { PROFESSIONS, formatINR } from '../utils/constants';

type CustomerTab = 'jobs' | 'applications' | 'shortlisted' | 'history';

export const CustomerDashboardPage: React.FC = () => {
  const { user, notifications, refreshNotifications } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<CustomerTab>('jobs');
  const [loading, setLoading] = useState(true);
  const [myJobs, setMyJobs] = useState<Job[]>([]);
  const [allWorkers, setAllWorkers] = useState<WorkerProfile[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [shortlisted, setShortlisted] = useState<ShortlistedWorker[]>([]);
  const [completedJobs, setCompletedJobs] = useState<CompletedJob[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  // Post Job Modal State
  const [postOpen, setPostOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [requiredProfession, setRequiredProfession] = useState<string>(PROFESSIONS[0]);
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('MCB Distribution Panel, Fault Diagnostics');
  const [workLocation, setWorkLocation] = useState('');
  const [city, setCity] = useState('Pune');
  const [state, setState] = useState('Maharashtra');
  const [budgetMin, setBudgetMin] = useState(1500);
  const [budgetMax, setBudgetMax] = useState(3500);
  const [duration, setDuration] = useState('2 days');
  const [startDate, setStartDate] = useState('');
  const [workersRequired, setWorkersRequired] = useState(1);
  const [jobType, setJobType] = useState<JobType>('contract');
  const [posting, setPosting] = useState(false);

  // AI Smart Matching State
  const [matchingJob, setMatchingJob] = useState<Job | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiEngine, setAiEngine] = useState('');
  const [aiDisclaimer, setAiDisclaimer] = useState('');
  const [matches, setMatches] = useState<AIMatchResult[]>([]);

  // Review Modal State
  const [reviewTarget, setReviewTarget] = useState<CompletedJob | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [jobs, workers, apps, sl, comp, revs] = await Promise.all([
        fetchJobs(),
        fetchWorkers(),
        fetchApplicationsForCustomer(user.id),
        fetchShortlistedForCustomer(user.id),
        fetchCompletedJobsForCustomer(user.id),
        fetchReviews(),
      ]);
      setMyJobs(jobs.filter((j) => j.customerId === user.id));
      setAllWorkers(workers);
      setApplications(apps);
      setShortlisted(sl);
      setCompletedJobs(comp);
      setReviews(revs);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const runSmartMatch = async (job: Job) => {
    setMatchingJob(job);
    setAiLoading(true);
    try {
      const res = await matchWorkersWithAI(job, allWorkers);
      setAiEngine(res.engine);
      setAiDisclaimer(res.disclaimer);
      setMatches(res.matches);
    } finally {
      setAiLoading(false);
    }
  };

  const handlePostJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setPosting(true);
    try {
      const created = await createJob({
        customerId: user.id,
        customerName: user.fullName,
        title,
        requiredProfession,
        description,
        requiredSkills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        workLocation: workLocation || city,
        city,
        state,
        estimatedBudgetMin: budgetMin,
        estimatedBudgetMax: Math.max(budgetMin, budgetMax),
        duration,
        startDate,
        workersRequired,
        jobType,
      });
      setMyJobs((prev) => [created, ...prev]);
      setPostOpen(false);
      setTitle('');
      setDescription('');
      await refreshNotifications();
      showToast('Job posted! Running AI Smart Match recommendations...', 'success');
      await runSmartMatch(created);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleApplicationAction = async (
    app: JobApplication,
    status: 'shortlisted' | 'accepted' | 'rejected'
  ) => {
    await updateApplicationStatus(app.id, status);
    setApplications((prev) => prev.map((a) => (a.id === app.id ? { ...a, status } : a)));
    await refreshNotifications();
    showToast(`Application marked as ${status}.`, 'success');
  };

  const handleCompleteJob = async (app: JobApplication) => {
    if (!user) return;
    const job = myJobs.find((j) => j.id === app.jobId);
    const completed = await confirmJobCompletion({
      applicationId: app.id,
      jobId: app.jobId,
      workerId: app.workerId,
      customerId: user.id,
      customerName: user.fullName,
      jobTitle: job?.title ?? 'Completed Job',
      agreedAmount: app.expectedRate,
      completionNotes: 'Confirmed completed via Customer Dashboard.',
    });
    setCompletedJobs((prev) => [completed, ...prev]);
    setApplications((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: 'completed' } : a)));
    setMyJobs((prev) => prev.map((j) => (j.id === app.jobId ? { ...j, status: 'completed' } : j)));
    showToast('Job marked completed! You can now submit a verified review.', 'success');
    setTab('history');
  };

  const handleToggleShortlist = async (workerId: string, jobId?: string) => {
    if (!user) return;
    const added = await toggleShortlistWorker(user.id, workerId, jobId);
    const updated = await fetchShortlistedForCustomer(user.id);
    setShortlisted(updated);
    showToast(added ? 'Worker shortlisted!' : 'Removed from shortlist.', 'info');
  };

  const handleCloseJob = async (jobId: string) => {
    if (!user) return;
    await updateJobStatus(jobId, user.id, 'closed');
    setMyJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: 'closed' } : j)));
    showToast('Job post closed.', 'info');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reviewTarget) return;
    try {
      const rev = await submitReview({
        completedJobId: reviewTarget.id,
        workerId: reviewTarget.workerId,
        reviewerId: user.id,
        reviewerName: user.fullName,
        rating,
        comment,
      });
      setReviews((prev) => [rev, ...prev]);
      setReviewTarget(null);
      setComment('');
      showToast('Review submitted and linked to completed job!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const shortlistedSet = new Set(shortlisted.map((s) => s.workerId));
  const reviewedCompletedIds = new Set(reviews.filter((r) => r.reviewerId === user?.id).map((r) => r.completedJobId));

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Customer Dashboard</h1>
          <p className="text-sm text-slate-600">
            Welcome, {user?.fullName}. Post requirements, inspect AI worker matches, and manage hiring.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/workers" className="btn-outline text-xs">
            <Search className="h-4 w-4" />
            Discover Workers
          </Link>
          <button type="button" onClick={() => setPostOpen(true)} className="btn-primary text-xs">
            <Plus className="h-4 w-4" />
            Post a Job
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'My Posted Jobs', value: myJobs.length, icon: Briefcase },
          { label: 'Applications Received', value: applications.length, icon: Users },
          { label: 'Shortlisted Workers', value: shortlisted.length, icon: Bookmark },
          { label: 'Completed Jobs', value: completedJobs.length, icon: CheckCircle2 },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="card-surface flex items-center justify-between p-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                <p className="mt-1 text-2xl font-extrabold text-navy-900">{kpi.value}</p>
              </div>
              <Icon className="h-6 w-6 text-emerald-600" />
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'jobs' as const, label: `My Posted Jobs (${myJobs.length})` },
          { key: 'applications' as const, label: `Applications Received (${applications.length})` },
          { key: 'shortlisted' as const, label: `Shortlisted (${shortlisted.length})` },
          { key: 'history' as const, label: `Hiring History & Reviews (${completedJobs.length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              tab === item.key
                ? 'bg-navy-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* MY POSTED JOBS + AI SMART MATCH */}
      {tab === 'jobs' && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-3">
            {myJobs.length === 0 ? (
              <div className="card-surface p-10 text-center">
                <p className="text-base font-bold text-navy-900">You haven’t posted any jobs yet</p>
                <p className="mt-1 text-xs text-slate-600">
                  Post a job to receive worker applications and AI Smart Match recommendations.
                </p>
                <button type="button" onClick={() => setPostOpen(true)} className="btn-primary mt-4 text-xs">
                  Post Your First Job
                </button>
              </div>
            ) : (
              myJobs.map((job) => (
                <div key={job.id} className="card-surface p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          {job.requiredProfession}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                          {job.status}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-lg font-bold text-navy-900">{job.title}</h3>
                    </div>
                    <span className="text-sm font-extrabold text-navy-900">
                      {formatINR(job.estimatedBudgetMin)}–{formatINR(job.estimatedBudgetMax)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">{job.description}</p>
                  <p className="flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                    {job.workLocation} • {job.duration} • {job.workersRequired} worker(s)
                  </p>

                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => runSmartMatch(job)}
                      className="btn-primary px-3.5 py-2 text-xs"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      AI Smart Match Workers
                    </button>
                    {job.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => handleCloseJob(job.id)}
                        className="btn-outline px-3.5 py-2 text-xs"
                      >
                        Close Job Post
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* AI SMART MATCHING PANEL */}
          <div className="lg:col-span-2">
            <div className="card-surface sticky top-20 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-navy-900">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  AI Smart Worker Matching
                </span>
                {aiEngine && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    {aiEngine}
                  </span>
                )}
              </div>

              {!matchingJob ? (
                <p className="text-xs text-slate-500">
                  Click <strong>AI Smart Match Workers</strong> on any job post to analyze skills, experience,
                  location, availability, and budget compatibility.
                </p>
              ) : aiLoading ? (
                <div className="space-y-3">
                  <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
                  <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-navy-800">Matches for: {matchingJob.title}</p>
                  {matches.map((m) => {
                    const worker = allWorkers.find((w) => w.id === m.workerId);
                    if (!worker) return null;
                    const isShortlisted = shortlistedSet.has(worker.id);
                    return (
                      <div key={m.workerId} className="rounded-xl border border-slate-200 bg-warm-50 p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              to={`/workers/${worker.workerCode}`}
                              className="text-sm font-bold text-navy-900 hover:text-emerald-700 hover:underline"
                            >
                              {worker.fullName}
                            </Link>
                            <p className="text-[11px] font-semibold text-emerald-700">
                              {worker.profession} • {worker.city}
                            </p>
                          </div>
                          <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-extrabold text-white">
                            {m.matchPercentage}% Fit
                          </span>
                        </div>

                        <p className="text-xs text-slate-600">{m.explanation}</p>

                        <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-500">
                          <span>• {m.experienceCompatibility}</span>
                          <span>• {m.locationCompatibility}</span>
                          <span>• {m.availabilityCompatibility}</span>
                          <span>• Rate: {formatINR(worker.expectedDailyRate)}/day</span>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {m.matchingSkills.map((sk) => (
                            <span key={sk} className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-navy-800 border border-slate-200">
                              {sk}
                            </span>
                          ))}
                        </div>

                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleToggleShortlist(worker.id, matchingJob.id)}
                            className="btn-outline flex-1 py-1.5 text-[11px]"
                          >
                            {isShortlisted ? 'Shortlisted ✓' : 'Shortlist'}
                          </button>
                          <Link
                            to={`/workers/${worker.workerCode}`}
                            className="btn-secondary flex-1 py-1.5 text-[11px]"
                          >
                            Portfolio
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                  {aiDisclaimer && <p className="text-[11px] text-slate-500">{aiDisclaimer}</p>}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* APPLICATIONS RECEIVED TAB */}
      {tab === 'applications' && (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <div className="card-surface p-8 text-center text-sm text-slate-500">
              No applications received yet.
            </div>
          ) : (
            applications.map((app) => {
              const worker = allWorkers.find((w) => w.id === app.workerId);
              const job = myJobs.find((j) => j.id === app.jobId);
              return (
                <div key={app.id} className="card-surface flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/workers/${worker?.workerCode ?? app.workerId}`}
                        className="text-base font-bold text-navy-900 hover:text-emerald-700 hover:underline"
                      >
                        {worker?.fullName ?? 'Worker'}
                      </Link>
                      {worker && <VerificationBadge status={worker.verificationStatus} />}
                      <ApplicationStatusBadge status={app.status} />
                    </div>
                    <p className="text-xs font-semibold text-emerald-700">
                      Applied for: {job?.title ?? 'Job'} • Proposed Quote: {formatINR(app.expectedRate)}
                    </p>
                    <p className="text-xs text-slate-600">{app.proposalText}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {app.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleApplicationAction(app, 'shortlisted')}
                        className="btn-outline px-3 py-1.5 text-xs"
                      >
                        Shortlist
                      </button>
                    )}
                    {(app.status === 'pending' || app.status === 'shortlisted') && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleApplicationAction(app, 'accepted')}
                          className="btn-primary px-3 py-1.5 text-xs"
                        >
                          Accept &amp; Hire
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplicationAction(app, 'rejected')}
                          className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {app.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => handleCompleteJob(app)}
                        className="btn-secondary px-3.5 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm Job Completion
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SHORTLISTED TAB */}
      {tab === 'shortlisted' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {shortlisted.length === 0 ? (
            <div className="card-surface col-span-full p-8 text-center text-sm text-slate-500">
              No shortlisted workers yet. Use Find Workers or AI Smart Match to shortlist candidates.
            </div>
          ) : (
            shortlisted.map((sl) => {
              const w = allWorkers.find((item) => item.id === sl.workerId);
              if (!w) return null;
              return (
                <div key={sl.id} className="card-surface p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-navy-900">{w.fullName}</h3>
                      <p className="text-xs font-semibold text-emerald-700">
                        {w.profession} • {w.city}
                      </p>
                    </div>
                    <VerificationBadge status={w.verificationStatus} compact />
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/workers/${w.workerCode}`} className="btn-primary flex-1 py-2 text-xs">
                      View Profile &amp; Contact
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggleShortlist(w.id)}
                      className="btn-outline px-3 py-2 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* HIRING HISTORY & REVIEWS TAB */}
      {tab === 'history' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-surface p-6 space-y-3">
            <h2 className="text-lg font-bold text-navy-900">Completed Jobs ({completedJobs.length})</h2>
            {completedJobs.length === 0 ? (
              <p className="text-sm text-slate-500">No completed jobs confirmed yet.</p>
            ) : (
              completedJobs.map((cj) => {
                const worker = allWorkers.find((w) => w.id === cj.workerId);
                const alreadyReviewed = reviewedCompletedIds.has(cj.id);
                return (
                  <div key={cj.id} className="rounded-xl border border-slate-200 bg-warm-50 p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-bold text-navy-900">{cj.jobTitle}</p>
                        <p className="text-xs text-slate-600">
                          Worker: {worker?.fullName ?? 'Worker'} • {formatINR(cj.agreedAmount)}
                        </p>
                      </div>
                      {!alreadyReviewed ? (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(cj)}
                          className="btn-primary px-3 py-1.5 text-xs"
                        >
                          <Star className="h-3.5 w-3.5" />
                          Leave Review
                        </button>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                          Reviewed ✓
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="card-surface p-6 space-y-3">
            <h2 className="text-lg font-bold text-navy-900">Notifications</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500">No notifications yet.</p>
            ) : (
              notifications.slice(0, 6).map((n) => (
                <div key={n.id} className="rounded-xl border border-slate-100 bg-warm-50 p-3">
                  <p className="text-xs font-bold text-navy-900">{n.title}</p>
                  <p className="text-xs text-slate-600">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* POST JOB MODAL */}
      {postOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-navy-900">Post a New Job Requirement</h2>
              <button type="button" onClick={() => setPostOpen(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handlePostJob} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">Job Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="input-field mt-1"
                    placeholder="e.g. 2BHK Flat Electrical Panel & Inverter Wiring"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Required Profession *</label>
                  <select
                    value={requiredProfession}
                    onChange={(e) => setRequiredProfession(e.target.value)}
                    className="input-field mt-1"
                  >
                    {PROFESSIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Job Type</label>
                  <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value as JobType)}
                    className="input-field mt-1"
                  >
                    <option value="contract">Contract</option>
                    <option value="daily_wage">Daily Wage</option>
                    <option value="project">Project</option>
                    <option value="full_time">Full-Time</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">State</label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">Work Location / Locality *</label>
                  <input
                    type="text"
                    required
                    value={workLocation}
                    onChange={(e) => setWorkLocation(e.target.value)}
                    className="input-field mt-1"
                    placeholder="e.g. Baner Road, Pune"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Min Budget (₹)</label>
                  <input
                    type="number"
                    min={100}
                    value={budgetMin}
                    onChange={(e) => setBudgetMin(Number(e.target.value))}
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Max Budget (₹)</label>
                  <input
                    type="number"
                    min={100}
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(Number(e.target.value))}
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Duration</label>
                  <input
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Workers Required</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={workersRequired}
                    onChange={(e) => setWorkersRequired(Number(e.target.value))}
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Required Skills (comma separated)</label>
                  <input
                    type="text"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">Work Description *</label>
                  <textarea
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPostOpen(false)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={posting} className="btn-primary">
                  {posting ? 'Posting Job...' : 'Post Job & Run AI Match'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REVIEW MODAL */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-navy-900">Submit Verified Review</h3>
            <p className="text-xs text-slate-600">For completed job: {reviewTarget.jobTitle}</p>
            <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600">Rating (1–5 Stars)</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="input-field mt-1"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Star{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Review Comment</label>
                <textarea
                  rows={3}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="input-field mt-1"
                  placeholder="Share honest feedback about punctuality, workmanship, and communication..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setReviewTarget(null)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Submit Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
