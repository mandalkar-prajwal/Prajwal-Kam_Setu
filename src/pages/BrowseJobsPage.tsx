import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Calendar, Clock, MapPin, Search, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  applyToJob,
  fetchApplicationsForWorker,
  fetchJobs,
  fetchWorkerByIdOrCode,
} from '../services/dataService';
import type { Job, JobApplication, WorkerProfile } from '../types/database';
import { PROFESSIONS, formatINR } from '../utils/constants';

export const BrowseJobsPage: React.FC = () => {
  const { user, refreshNotifications } = useAuth();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(null);
  const [myApps, setMyApps] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [profession, setProfession] = useState('');
  const [city, setCity] = useState('');
  const [jobType, setJobType] = useState('');

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [proposal, setProposal] = useState('');
  const [expectedRate, setExpectedRate] = useState<number>(0);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchJobs()
      .then(setJobs)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user?.role === 'worker') {
      fetchWorkerByIdOrCode(user.id).then(async ({ worker }) => {
        setWorkerProfile(worker);
        if (worker) {
          const apps = await fetchApplicationsForWorker(worker.id);
          setMyApps(apps);
        }
      });
    } else {
      setWorkerProfile(null);
      setMyApps([]);
    }
  }, [user]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((j) => {
      if (j.status !== 'open') return false;
      if (q) {
        const hay = `${j.title} ${j.description} ${j.requiredProfession} ${j.city} ${j.requiredSkills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (profession && j.requiredProfession.toLowerCase() !== profession.toLowerCase()) return false;
      if (city && !j.city.toLowerCase().includes(city.toLowerCase())) return false;
      if (jobType && j.jobType !== jobType) return false;
      return true;
    });
  }, [jobs, query, profession, city, jobType]);

  const appliedJobIds = new Set(myApps.map((a) => a.jobId));

  const openApplyModal = (job: Job) => {
    setSelectedJob(job);
    setExpectedRate(job.estimatedBudgetMin || workerProfile?.expectedDailyRate || 800);
    setProposal('');
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob || !workerProfile) return;
    if (proposal.trim().length < 10) {
      showToast('Please write a brief proposal (at least 10 characters).', 'error');
      return;
    }
    setApplying(true);
    try {
      const app = await applyToJob(selectedJob.id, workerProfile.id, proposal, expectedRate);
      setMyApps((prev) => [app, ...prev]);
      await refreshNotifications();
      showToast('Application submitted successfully!', 'success');
      setSelectedJob(null);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy-900">Browse Open Jobs</h1>
          <p className="mt-1 text-sm text-slate-600">
            Find active residential, commercial, and contract opportunities matched to your trade.
          </p>
        </div>
        {user?.role === 'customer' && (
          <Link to="/dashboard/customer" className="btn-primary text-xs">
            Post a New Job
          </Link>
        )}
      </div>

      {/* Search & Filters */}
      <div className="card-surface mt-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search job title or skill..."
            className="input-field pl-9"
          />
        </div>

        <select value={profession} onChange={(e) => setProfession(e.target.value)} className="input-field">
          <option value="">All Trades</option>
          {PROFESSIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="City (e.g. Pune)"
          className="input-field"
        />

        <select value={jobType} onChange={(e) => setJobType(e.target.value)} className="input-field">
          <option value="">All Job Types</option>
          <option value="daily_wage">Daily Wage</option>
          <option value="contract">Contract</option>
          <option value="project">Project</option>
          <option value="full_time">Full-Time</option>
        </select>
      </div>

      {/* Job List */}
      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-36 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <p className="text-lg font-bold text-navy-900">No open jobs match your filters</p>
            <p className="mt-1 text-sm text-slate-600">Try broadening your city or trade selection.</p>
          </div>
        ) : (
          filtered.map((job) => {
            const alreadyApplied = appliedJobIds.has(job.id);
            return (
              <div key={job.id} className="card-surface p-6 hover:shadow-card-hover">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        {job.requiredProfession}
                      </span>
                      <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-navy-800">
                        {job.jobType.replace('_', ' ')}
                      </span>
                      {job.isSample && (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          SAMPLE JOB
                        </span>
                      )}
                    </div>

                    <h2 className="text-xl font-bold text-navy-900">{job.title}</h2>
                    <p className="text-sm text-slate-600">{job.description}</p>

                    <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        {job.workLocation}, {job.city}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-navy-700" />
                        Duration: {job.duration}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-navy-700" />
                        {job.workersRequired} worker(s) needed
                      </span>
                      {job.startDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-navy-700" />
                          Start: {job.startDate}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {job.requiredSkills.map((sk) => (
                        <span key={sk} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-navy-800">
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col items-end justify-between gap-3">
                    <div className="text-right">
                      <p className="text-xs font-semibold text-slate-500">Estimated Budget</p>
                      <p className="text-xl font-extrabold text-navy-900">
                        {formatINR(job.estimatedBudgetMin)} – {formatINR(job.estimatedBudgetMax)}
                      </p>
                    </div>

                    {user?.role === 'worker' ? (
                      alreadyApplied ? (
                        <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800">
                          Already Applied
                        </span>
                      ) : (
                        <button type="button" onClick={() => openApplyModal(job)} className="btn-primary text-xs">
                          <Briefcase className="h-3.5 w-3.5" />
                          Apply with Proposal
                        </button>
                      )
                    ) : user?.role === 'customer' ? (
                      <span className="text-xs font-medium text-slate-500">Posted by {job.customerName}</span>
                    ) : (
                      <Link to="/login" className="btn-outline text-xs">
                        Worker Login to Apply
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Apply Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-navy-900">Apply for Job</h3>
                <p className="text-xs text-slate-600">{selectedJob.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleApply} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Your Proposed Quote / Expected Amount (₹)
                </label>
                <input
                  type="number"
                  min={100}
                  required
                  value={expectedRate}
                  onChange={(e) => setExpectedRate(Number(e.target.value))}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">
                  Short Proposal (experience &amp; availability)
                </label>
                <textarea
                  rows={4}
                  required
                  value={proposal}
                  onChange={(e) => setProposal(e.target.value)}
                  className="input-field mt-1"
                  placeholder="Explain your relevant experience, tools you bring, and when you can start..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSelectedJob(null)} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={applying} className="btn-primary">
                  {applying ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
