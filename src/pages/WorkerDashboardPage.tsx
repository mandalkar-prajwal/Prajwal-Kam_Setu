import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Briefcase,
  Camera,
  CheckCircle2,
  Eye,
  FileCheck2,
  FolderKanban,
  QrCode,
  Sparkles,
  Star,
  Trash2,
  Upload,
  UserCog,
} from 'lucide-react';
import { QRIdentityCard } from '../components/QRIdentityCard';
import { ApplicationStatusBadge, AvailabilityBadge, VerificationBadge } from '../components/StatusPill';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { generatePortfolioAssist } from '../services/aiService';
import {
  addPortfolioProject,
  deletePortfolioProject,
  fetchApplicationsForWorker,
  fetchJobs,
  fetchWorkerByIdOrCode,
  submitVerificationRequest,
  updateWorkerProfile,
  uploadMediaFile,
} from '../services/dataService';
import type {
  AvailabilityStatus,
  CompletedJob,
  Job,
  JobApplication,
  PortfolioProject,
  Review,
  VerificationRequest,
  WorkerProfile,
} from '../types/database';
import { PROFESSIONS, calculateProfileCompletion, formatINR, validateImageFile } from '../utils/constants';

type TabKey = 'overview' | 'profile' | 'portfolio' | 'applications' | 'qr';

export const WorkerDashboardPage: React.FC = () => {
  const { user, notifications, refreshNotifications } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<TabKey>('overview');
  const [loading, setLoading] = useState(true);
  const [worker, setWorker] = useState<WorkerProfile | null>(null);
  const [portfolios, setPortfolios] = useState<PortfolioProject[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [completedJobs, setCompletedJobs] = useState<CompletedJob[]>([]);

  // Profile Edit State
  const [editForm, setEditForm] = useState<Partial<WorkerProfile>>({});
  const [skillsText, setSkillsText] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Portfolio + AI Assistant State
  const [rawNote, setRawNote] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiEngine, setAiEngine] = useState<string | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projCategory, setProjCategory] = useState('Electrical');
  const [projDesc, setProjDesc] = useState('');
  const [projLocation, setProjLocation] = useState('');
  const [projDate, setProjDate] = useState(new Date().toISOString().slice(0, 10));
  const [projSkills, setProjSkills] = useState('');
  const [projTags, setProjTags] = useState('');
  const [projImages, setProjImages] = useState<File[]>([]);
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [uploadingProj, setUploadingProj] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Verification Submission State
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [docType, setDocType] = useState<VerificationRequest['documentType']>('skill_certificate');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docNotes, setDocNotes] = useState('');
  const [submittingVerify, setSubmittingVerify] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [res, allJobs] = await Promise.all([fetchWorkerByIdOrCode(user.id), fetchJobs()]);
      setWorker(res.worker);
      setPortfolios(res.portfolios);
      setReviews(res.reviews);
      setCompletedJobs(res.completedJobs);
      setJobs(allJobs);
      if (res.worker) {
        setEditForm(res.worker);
        setSkillsText(res.worker.skills.join(', '));
        const apps = await fetchApplicationsForWorker(res.worker.id);
        setApplications(apps);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const completionPct = useMemo(
    () => (worker ? calculateProfileCompletion(worker, portfolios.length) : 0),
    [worker, portfolios.length]
  );

  const recommendedJobs = useMemo(() => {
    if (!worker) return [];
    return jobs
      .filter(
        (j) =>
          j.status === 'open' &&
          (j.requiredProfession.toLowerCase() === worker.profession.toLowerCase() ||
            j.city.toLowerCase() === worker.city.toLowerCase())
      )
      .slice(0, 4);
  }, [jobs, worker]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!worker) return;
    setSavingProfile(true);
    try {
      const updated = await updateWorkerProfile(worker.id, {
        ...editForm,
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setWorker(updated);
      showToast('Worker profile updated!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleQuickAvailability = async (next: AvailabilityStatus) => {
    if (!worker) return;
    const updated = await updateWorkerProfile(worker.id, { availability: next });
    setWorker(updated);
    setEditForm(updated);
    showToast(`Availability updated to "${next.replace('_', ' ')}"`, 'success');
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !worker || !user) return;
    const err = validateImageFile(file, 2);
    if (err) {
      showToast(err, 'error');
      return;
    }
    try {
      const url = await uploadMediaFile('avatars', user.id, file);
      const updated = await updateWorkerProfile(worker.id, { avatarUrl: url });
      setWorker(updated);
      showToast('Profile photo updated!', 'success');
    } catch (uploadErr) {
      showToast((uploadErr as Error).message, 'error');
    }
  };

  const handleRunPortfolioAI = async () => {
    if (rawNote.trim().length < 5) {
      showToast('Please enter a short description of your work first.', 'error');
      return;
    }
    setAiGenerating(true);
    try {
      const { engine, suggestion } = await generatePortfolioAssist(rawNote, worker?.profession);
      setAiEngine(engine);
      setProjTitle(suggestion.title);
      setProjDesc(suggestion.description);
      setProjCategory(suggestion.category);
      setProjSkills(suggestion.skills.join(', '));
      setProjTags(suggestion.tags.join(', '));
      showToast('AI draft generated! Review and edit before saving.', 'info');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!worker || !user) return;
    if (!projTitle.trim()) {
      showToast('Project title is required.', 'error');
      return;
    }

    setUploadingProj(true);
    try {
      const imageUrls: string[] = [];
      for (const f of projImages) {
        const url = await uploadMediaFile('portfolios', user.id, f);
        imageUrls.push(url);
      }
      const beforeUrl = beforeFile ? await uploadMediaFile('portfolios', user.id, beforeFile) : undefined;
      const afterUrl = afterFile ? await uploadMediaFile('portfolios', user.id, afterFile) : undefined;

      const created = await addPortfolioProject({
        workerId: worker.id,
        title: projTitle,
        category: projCategory,
        description: projDesc,
        completionDate: projDate,
        location: projLocation || worker.city,
        imageUrls,
        beforeImageUrl: beforeUrl,
        afterImageUrl: afterUrl,
        skillsUsed: projSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        tags: projTags
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        aiAssisted: Boolean(aiEngine),
      });

      setPortfolios((prev) => [created, ...prev]);
      setProjTitle('');
      setProjDesc('');
      setRawNote('');
      setProjImages([]);
      setBeforeFile(null);
      setAfterFile(null);
      setAiEngine(null);
      showToast('Portfolio project added!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUploadingProj(false);
    }
  };

  const handleConfirmDeleteProject = async () => {
    if (!deleteTargetId || !worker) return;
    await deletePortfolioProject(deleteTargetId, worker.id);
    setPortfolios((prev) => prev.filter((p) => p.id !== deleteTargetId));
    setDeleteTargetId(null);
    showToast('Project deleted from portfolio.', 'info');
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!worker || !user || !docFile) {
      showToast('Please select a document image or PDF.', 'error');
      return;
    }
    setSubmittingVerify(true);
    try {
      await submitVerificationRequest({
        workerId: worker.id,
        userId: user.id,
        workerName: worker.fullName,
        workerCode: worker.workerCode,
        profession: worker.profession,
        documentType: docType,
        documentFile: docFile,
        notes: docNotes,
      });
      setWorker({ ...worker, verificationStatus: 'pending_review' });
      setVerifyOpen(false);
      setDocFile(null);
      setDocNotes('');
      await refreshNotifications();
      showToast('Verification request submitted for administrator review!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmittingVerify(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!worker) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-navy-900">Worker Profile Pending Setup</h1>
        <p className="mt-2 text-sm text-slate-600">
          Please complete worker registration to unlock your dashboard.
        </p>
        <Link to="/register/worker" className="btn-primary mt-4">
          Complete Registration
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Welcome & Identity Bar */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-4">
          <img
            src={
              worker.avatarUrl ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(worker.fullName)}&background=0D9468&color=fff`
            }
            alt={worker.fullName}
            className="h-16 w-16 rounded-2xl border border-slate-200 object-cover"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-navy-900 sm:text-2xl">Welcome, {worker.fullName}</h1>
              <span className="rounded-lg bg-navy-900 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-300">
                {worker.workerCode}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <VerificationBadge status={worker.verificationStatus} />
              <AvailabilityBadge availability={worker.availability} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Update availability"
            value={worker.availability}
            onChange={(e) => handleQuickAvailability(e.target.value as AvailabilityStatus)}
            className="input-field w-auto text-xs font-semibold"
          >
            <option value="available">Available Now</option>
            <option value="part_time">Part-Time</option>
            <option value="busy">Busy</option>
          </select>

          {worker.verificationStatus === 'not_submitted' || worker.verificationStatus === 'rejected' ? (
            <button type="button" onClick={() => setVerifyOpen(true)} className="btn-primary text-xs">
              <BadgeCheck className="h-4 w-4" />
              Submit Verification
            </button>
          ) : null}

          <Link to={`/workers/${worker.workerCode}`} className="btn-outline text-xs">
            View Public Profile
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'overview' as const, label: 'Overview', icon: Briefcase },
          { key: 'profile' as const, label: 'Edit Profile & Skills', icon: UserCog },
          { key: 'portfolio' as const, label: `Portfolio (${portfolios.length})`, icon: FolderKanban },
          { key: 'applications' as const, label: `Applications & History (${applications.length})`, icon: FileCheck2 },
          { key: 'qr' as const, label: 'QR Identity Card', icon: QrCode },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                tab === item.key
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {/* Profile Completion Bar */}
          <div className="card-surface p-5">
            <div className="flex items-center justify-between text-xs font-bold text-navy-900">
              <span>Profile Completion</span>
              <span className="text-emerald-700">{completionPct}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-navy-800 to-emerald-600 transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            {completionPct < 100 && (
              <p className="mt-2 text-xs text-slate-500">
                Tip: Upload a profile photo and at least 1 work portfolio project to reach 100% completeness.
              </p>
            )}
          </div>

          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Portfolio Projects', value: portfolios.length, icon: FolderKanban, cls: 'text-emerald-600' },
              { label: 'Job Applications', value: applications.length, icon: Briefcase, cls: 'text-navy-700' },
              { label: 'Profile Views', value: worker.profileViews, icon: Eye, cls: 'text-sky-600' },
              { label: 'Completed Jobs', value: completedJobs.length, icon: CheckCircle2, cls: 'text-amber-600' },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="card-surface flex items-center justify-between p-5">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">{stat.label}</p>
                    <p className="mt-1 text-2xl font-extrabold text-navy-900">{stat.value}</p>
                  </div>
                  <Icon className={`h-7 w-7 ${stat.cls}`} />
                </div>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Recommended Jobs */}
            <div className="card-surface p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-navy-900">Recommended Open Jobs</h2>
                <Link to="/jobs" className="text-xs font-semibold text-emerald-700 hover:underline">
                  Browse All →
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {recommendedJobs.length === 0 ? (
                  <p className="text-sm text-slate-500">No open matching jobs right now. Check Browse Jobs later.</p>
                ) : (
                  recommendedJobs.map((j) => (
                    <div key={j.id} className="rounded-xl border border-slate-100 bg-warm-50 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-navy-900">{j.title}</p>
                          <p className="text-xs text-slate-500">
                            {j.workLocation} • {j.duration}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-emerald-700">
                          {formatINR(j.estimatedBudgetMin)}–{formatINR(j.estimatedBudgetMax)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent Notifications */}
            <div className="card-surface p-6">
              <h2 className="text-base font-bold text-navy-900">Recent Activity &amp; Alerts</h2>
              <div className="mt-4 space-y-2.5">
                {notifications.length === 0 ? (
                  <p className="text-sm text-slate-500">No recent notifications.</p>
                ) : (
                  notifications.slice(0, 5).map((n) => (
                    <div key={n.id} className="rounded-xl border border-slate-100 bg-warm-50 p-3">
                      <p className="text-xs font-bold text-navy-900">{n.title}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT PROFILE TAB */}
      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="card-surface space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-navy-900">Edit Professional Profile</h2>
            <label className="btn-outline cursor-pointer text-xs">
              <Upload className="h-3.5 w-3.5" />
              Change Photo
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarUpload} />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">Full Name</label>
              <input
                type="text"
                className="input-field mt-1"
                value={editForm.fullName ?? ''}
                onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Mobile Number</label>
              <input
                type="text"
                className="input-field mt-1"
                value={editForm.phone ?? ''}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Profession</label>
              <select
                className="input-field mt-1"
                value={editForm.profession ?? PROFESSIONS[0]}
                onChange={(e) => setEditForm({ ...editForm, profession: e.target.value })}
              >
                {PROFESSIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Experience (Years)</label>
              <input
                type="number"
                min={0}
                max={60}
                className="input-field mt-1"
                value={editForm.experienceYears ?? 0}
                onChange={(e) => setEditForm({ ...editForm, experienceYears: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">City</label>
              <input
                type="text"
                className="input-field mt-1"
                value={editForm.city ?? ''}
                onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Locality / Area</label>
              <input
                type="text"
                className="input-field mt-1"
                value={editForm.locality ?? ''}
                onChange={(e) => setEditForm({ ...editForm, locality: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Expected Daily Labour Charge (₹)</label>
              <input
                type="number"
                min={200}
                className="input-field mt-1"
                value={editForm.expectedDailyRate ?? 700}
                onChange={(e) => setEditForm({ ...editForm, expectedDailyRate: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Skills (comma separated)</label>
              <input
                type="text"
                className="input-field mt-1"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">Professional Summary / Bio</label>
            <textarea
              rows={3}
              className="input-field mt-1"
              value={editForm.bio ?? ''}
              onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={savingProfile} className="btn-primary">
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      )}

      {/* PORTFOLIO & AI ASSISTANT TAB */}
      {tab === 'portfolio' && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="card-surface space-y-5 p-6 lg:col-span-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" />
                AI Portfolio Assistant
              </span>
              <h2 className="mt-2 text-lg font-bold text-navy-900">Add New Work Project</h2>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2">
              <label className="text-xs font-bold text-navy-900">
                Describe your work in simple words (AI will polish it):
              </label>
              <textarea
                rows={2}
                value={rawNote}
                onChange={(e) => setRawNote(e.target.value)}
                placeholder="e.g. I installed electrical wiring in a three-bedroom house."
                className="input-field text-xs"
              />
              <button
                type="button"
                disabled={aiGenerating}
                onClick={handleRunPortfolioAI}
                className="btn-secondary w-full py-2 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {aiGenerating ? 'Generating Suggestion...' : 'Generate Title, Skills & Tags'}
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Project Title *</label>
                <input
                  type="text"
                  required
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Category</label>
                  <input
                    type="text"
                    value={projCategory}
                    onChange={(e) => setProjCategory(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Completion Date</label>
                  <input
                    type="date"
                    value={projDate}
                    onChange={(e) => setProjDate(e.target.value)}
                    className="input-field mt-1"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Project Location</label>
                <input
                  type="text"
                  value={projLocation}
                  onChange={(e) => setProjLocation(e.target.value)}
                  placeholder={worker.city}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Project Description</label>
                <textarea
                  rows={3}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Skills Used (comma separated)</label>
                <input
                  type="text"
                  value={projSkills}
                  onChange={(e) => setProjSkills(e.target.value)}
                  className="input-field mt-1"
                />
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-warm-50 p-3 text-xs">
                <label className="block font-semibold text-navy-900">
                  <Camera className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
                  Project Photos (JPG/PNG/WEBP, max 5MB)
                </label>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setProjImages(Array.from(e.target.files ?? []))}
                  className="block w-full text-xs"
                />
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-600">Before Photo (Optional)</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setBeforeFile(e.target.files?.[0] ?? null)}
                      className="mt-1 block w-full text-[11px]"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-600">After Photo (Optional)</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setAfterFile(e.target.files?.[0] ?? null)}
                      className="mt-1 block w-full text-[11px]"
                    />
                  </div>
                </div>
              </div>

              <button type="submit" disabled={uploadingProj} className="btn-primary w-full">
                {uploadingProj ? 'Uploading Project...' : 'Approve & Save to Portfolio'}
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-3">
            <h2 className="text-lg font-bold text-navy-900">My Uploaded Projects ({portfolios.length})</h2>
            {portfolios.length === 0 ? (
              <div className="card-surface p-8 text-center text-sm text-slate-500">
                No portfolio projects yet. Add your first completed project on the left!
              </div>
            ) : (
              portfolios.map((p) => (
                <div key={p.id} className="card-surface overflow-hidden p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        {p.category}
                      </span>
                      <h3 className="mt-1.5 text-base font-bold text-navy-900">{p.title}</h3>
                      <p className="mt-1 text-xs text-slate-600">{p.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(p.id)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete project"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {(p.imageUrls[0] || p.beforeImageUrl) && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {p.imageUrls.slice(0, 2).map((url, idx) => (
                        <img key={idx} src={url} alt={p.title} className="h-32 w-full rounded-xl object-cover" />
                      ))}
                      {p.beforeImageUrl && (
                        <img src={p.beforeImageUrl} alt="Before" className="h-32 w-full rounded-xl object-cover" />
                      )}
                      {p.afterImageUrl && (
                        <img src={p.afterImageUrl} alt="After" className="h-32 w-full rounded-xl object-cover" />
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* APPLICATIONS & EMPLOYMENT HISTORY TAB */}
      {tab === 'applications' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-surface p-6">
            <h2 className="text-lg font-bold text-navy-900">Job Applications ({applications.length})</h2>
            <div className="mt-4 space-y-3">
              {applications.length === 0 ? (
                <p className="text-sm text-slate-500">
                  You haven’t applied to any jobs yet.{' '}
                  <Link to="/jobs" className="font-semibold text-emerald-700 hover:underline">
                    Browse open jobs
                  </Link>
                </p>
              ) : (
                applications.map((app) => {
                  const job = jobs.find((j) => j.id === app.jobId);
                  return (
                    <div key={app.id} className="rounded-xl border border-slate-200 bg-warm-50 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-navy-900">{job?.title ?? 'Job Opportunity'}</p>
                          <p className="text-xs text-slate-500">
                            Quote: {formatINR(app.expectedRate)} • {job?.city}
                          </p>
                        </div>
                        <ApplicationStatusBadge status={app.status} />
                      </div>
                      <p className="mt-2 text-xs text-slate-600">{app.proposalText}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="card-surface p-6">
              <h2 className="text-lg font-bold text-navy-900">Employment History ({completedJobs.length})</h2>
              <div className="mt-3 space-y-2.5">
                {completedJobs.length === 0 ? (
                  <p className="text-sm text-slate-500">Completed jobs confirmed by customers will appear here.</p>
                ) : (
                  completedJobs.map((cj) => (
                    <div key={cj.id} className="rounded-xl border border-slate-100 bg-warm-50 p-3">
                      <div className="flex justify-between">
                        <p className="text-xs font-bold text-navy-900">{cj.jobTitle}</p>
                        <span className="text-xs font-bold text-emerald-700">{formatINR(cj.agreedAmount)}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{cj.completionNotes}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="card-surface p-6">
              <h2 className="text-lg font-bold text-navy-900">Customer Feedback ({reviews.length})</h2>
              <div className="mt-3 space-y-2.5">
                {reviews.length === 0 ? (
                  <p className="text-sm text-slate-500">No reviews yet.</p>
                ) : (
                  reviews.map((r) => (
                    <div key={r.id} className="rounded-xl border border-slate-100 bg-warm-50 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-navy-900">{r.reviewerName}</span>
                        <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {r.rating}/5
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR IDENTITY TAB */}
      {tab === 'qr' && (
        <div className="card-surface p-6">
          <h2 className="mb-4 text-lg font-bold text-navy-900">Your Official QR Digital Worker Identity</h2>
          <QRIdentityCard worker={worker} />
        </div>
      )}

      {/* Verification Modal */}
      {verifyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-navy-900">Submit Identity / Skill Verification</h3>
            <p className="mt-1 text-xs text-slate-600">
              Documents are reviewed strictly by authorized KAAM-SETU AI moderators. Mask full Aadhaar numbers before
              uploading.
            </p>
            <form onSubmit={handleSubmitVerification} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600">Document Type</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as VerificationRequest['documentType'])}
                  className="input-field mt-1"
                >
                  <option value="skill_certificate">ITI / Trade Skill Certificate</option>
                  <option value="trade_license">Wireman / Trade License</option>
                  <option value="aadhaar_masked">Masked Aadhaar Card</option>
                  <option value="other">Other Work Proof</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Upload Document (JPG/PNG/PDF)</label>
                <input
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                  className="mt-1 block w-full text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Notes for Moderator</label>
                <textarea
                  rows={2}
                  value={docNotes}
                  onChange={(e) => setDocNotes(e.target.value)}
                  className="input-field mt-1"
                  placeholder="Optional details about your certificate or trade license..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setVerifyOpen(false)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={submittingVerify} className="btn-primary">
                  {submittingVerify ? 'Submitting...' : 'Submit for Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        title="Delete Portfolio Project?"
        description="This project and its photos will be permanently removed from your public profile."
        confirmLabel="Delete Project"
        danger
        onConfirm={handleConfirmDeleteProject}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
