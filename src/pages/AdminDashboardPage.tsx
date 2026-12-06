import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Flag,
  Shield,
  Users,
  XCircle,
} from 'lucide-react';
import { VerificationBadge } from '../components/StatusPill';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  adminCloseJob,
  fetchAdminDashboardData,
  moderateReportAsAdmin,
  reviewVerificationAsAdmin,
} from '../services/dataService';
import type {
  ActivityLog,
  ContentReport,
  CustomerProfile,
  Job,
  VerificationRequest,
  WorkerProfile,
} from '../types/database';

type AdminTab = 'verifications' | 'workers' | 'customers' | 'jobs' | 'reports' | 'logs';

export const AdminDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('verifications');
  const [loading, setLoading] = useState(true);
  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const loadAdmin = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    try {
      const data = await fetchAdminDashboardData(user.role);
      setWorkers(data.workers);
      setCustomers(data.customers);
      setJobs(data.jobs);
      setVerifications(data.verifications);
      setReports(data.reports);
      setLogs(data.logs);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const handleReviewVerification = async (req: VerificationRequest, decision: 'verified' | 'rejected') => {
    if (!user) return;
    try {
      await reviewVerificationAsAdmin({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        requestId: req.id,
        decision,
        reviewerNotes: notesById[req.id] ?? '',
      });
      showToast(`Verification ${decision} for ${req.workerName}`, 'success');
      await loadAdmin();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleModerateReport = async (rep: ContentReport, status: 'resolved' | 'dismissed') => {
    if (!user) return;
    await moderateReportAsAdmin({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      reportId: rep.id,
      status,
      resolutionNotes: notesById[rep.id] ?? 'Reviewed by admin moderator',
    });
    showToast(`Report marked ${status}.`, 'info');
    await loadAdmin();
  };

  const handleCloseJob = async (jobId: string) => {
    if (!user) return;
    await adminCloseJob(user.role, jobId);
    showToast('Job listing closed by admin.', 'info');
    await loadAdmin();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const pendingVerifs = verifications.filter((v) => v.status === 'pending_review');
  const openReports = reports.filter((r) => r.status === 'open');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 bg-navy-950 p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold sm:text-2xl">Admin Governance &amp; Verification Console</h1>
            <p className="text-xs text-slate-300">
              Server-validated RBAC • Verification Approvals • Content Moderation • Platform Audit Logs
            </p>
          </div>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Registered Workers', value: workers.length, icon: Users },
          { label: 'Pending Verifications', value: pendingVerifs.length, icon: BadgeCheck },
          { label: 'Total Job Listings', value: jobs.length, icon: Briefcase },
          { label: 'Open Moderation Reports', value: openReports.length, icon: Flag },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card-surface flex items-center justify-between p-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">{stat.label}</p>
                <p className="mt-1 text-2xl font-extrabold text-navy-900">{stat.value}</p>
              </div>
              <Icon className="h-6 w-6 text-emerald-600" />
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'verifications' as const, label: `Verifications (${verifications.length})` },
          { key: 'workers' as const, label: `Workers (${workers.length})` },
          { key: 'customers' as const, label: `Customers (${customers.length})` },
          { key: 'jobs' as const, label: `Jobs (${jobs.length})` },
          { key: 'reports' as const, label: `Reports (${reports.length})` },
          { key: 'logs' as const, label: 'Activity Logs' },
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

      {/* VERIFICATIONS */}
      {tab === 'verifications' && (
        <div className="space-y-4">
          {verifications.length === 0 ? (
            <div className="card-surface p-8 text-center text-sm text-slate-500">
              No verification submissions yet.
            </div>
          ) : (
            verifications.map((vr) => (
              <div key={vr.id} className="card-surface p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-navy-900">{vr.workerName}</h3>
                      <span className="font-mono text-xs text-slate-500">{vr.workerCode}</span>
                      <VerificationBadge status={vr.status} />
                    </div>
                    <p className="text-xs text-slate-600">
                      Trade: {vr.profession} • Document: <span className="font-semibold">{vr.documentType}</span>
                    </p>
                    {vr.notes && <p className="text-xs text-slate-500">Worker Notes: {vr.notes}</p>}
                  </div>

                  {vr.documentUrl && (
                    <img
                      src={vr.documentUrl}
                      alt="Submitted verification proof"
                      className="h-24 w-40 rounded-xl border border-slate-200 object-cover"
                    />
                  )}
                </div>

                {vr.status === 'pending_review' && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <input
                      type="text"
                      value={notesById[vr.id] ?? ''}
                      onChange={(e) => setNotesById({ ...notesById, [vr.id]: e.target.value })}
                      placeholder="Optional reviewer note..."
                      className="input-field flex-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleReviewVerification(vr, 'verified')}
                      className="btn-primary px-4 py-2 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Verification
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReviewVerification(vr, 'rejected')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* WORKERS TABLE */}
      {tab === 'workers' && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-warm-50 font-bold text-navy-900">
              <tr>
                <th className="px-4 py-3">Worker ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Profession</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {workers.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-3 font-mono font-semibold">{w.workerCode}</td>
                  <td className="px-4 py-3 font-semibold text-navy-900">{w.fullName}</td>
                  <td className="px-4 py-3">{w.profession}</td>
                  <td className="px-4 py-3">{w.city}</td>
                  <td className="px-4 py-3">
                    <VerificationBadge status={w.verificationStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/workers/${w.workerCode}`} className="font-semibold text-emerald-700 hover:underline">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CUSTOMERS TABLE */}
      {tab === 'customers' && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-warm-50 font-bold text-navy-900">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">City</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-semibold text-navy-900">{c.fullName}</td>
                  <td className="px-4 py-3">{c.email}</td>
                  <td className="px-4 py-3 capitalize">{c.accountType}</td>
                  <td className="px-4 py-3">{c.city}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* JOBS MANAGEMENT */}
      {tab === 'jobs' && (
        <div className="space-y-3">
          {jobs.map((j) => (
            <div key={j.id} className="card-surface flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <p className="text-sm font-bold text-navy-900">{j.title}</p>
                <p className="text-xs text-slate-500">
                  {j.requiredProfession} • {j.city} • Posted by {j.customerName} • Status:{' '}
                  <strong className="uppercase">{j.status}</strong>
                </p>
              </div>
              {j.status === 'open' && (
                <button
                  type="button"
                  onClick={() => handleCloseJob(j.id)}
                  className="btn-outline px-3 py-1.5 text-xs text-rose-700"
                >
                  Close Listing
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* REPORTS */}
      {tab === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="card-surface p-8 text-center text-sm text-slate-500">No reports filed.</div>
          ) : (
            reports.map((rep) => (
              <div key={rep.id} className="card-surface p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-navy-900">
                    [{rep.targetType.toUpperCase()}] {rep.targetLabel}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                    {rep.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{rep.reason}</p>
                {rep.status === 'open' && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleModerateReport(rep, 'resolved')}
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      Mark Resolved
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerateReport(rep, 'dismissed')}
                      className="btn-outline px-3 py-1.5 text-xs"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ACTIVITY LOGS */}
      {tab === 'logs' && (
        <div className="card-surface divide-y divide-slate-100">
          {logs.map((log) => (
            <div key={log.id} className="flex items-center justify-between gap-4 px-5 py-3 text-xs">
              <div className="flex items-center gap-2.5">
                <Activity className="h-4 w-4 text-emerald-600" />
                <span>
                  <strong className="text-navy-900">{log.actorName}</strong> — {log.action}
                </span>
              </div>
              <span className="text-slate-400">{new Date(log.createdAt).toLocaleString('en-IN')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
