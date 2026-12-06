import React from 'react';
import { BadgeCheck, Clock, ShieldAlert, ShieldOff } from 'lucide-react';
import type { ApplicationStatus, AvailabilityStatus, VerificationStatus } from '../types/database';
import { useLanguage } from '../context/LanguageContext';

export const VerificationBadge: React.FC<{ status: VerificationStatus; compact?: boolean }> = ({
  status,
  compact = false,
}) => {
  const { t } = useLanguage();

  const styles: Record<VerificationStatus, { cls: string; icon: React.ReactNode; label: string }> = {
    verified: {
      cls: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      icon: <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />,
      label: t('status.verified', 'Verified'),
    },
    pending_review: {
      cls: 'border-amber-200 bg-amber-50 text-amber-800',
      icon: <Clock className="h-3.5 w-3.5 text-amber-600" />,
      label: t('status.pending_review', 'Pending Review'),
    },
    rejected: {
      cls: 'border-rose-200 bg-rose-50 text-rose-800',
      icon: <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />,
      label: t('status.rejected', 'Rejected'),
    },
    not_submitted: {
      cls: 'border-slate-200 bg-slate-100 text-slate-600',
      icon: <ShieldOff className="h-3.5 w-3.5 text-slate-500" />,
      label: t('status.not_submitted', 'Not Submitted'),
    },
  };

  const current = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${current.cls}`}
      title={`Verification Status: ${current.label}`}
    >
      {current.icon}
      {!compact && <span>{current.label}</span>}
    </span>
  );
};

export const AvailabilityBadge: React.FC<{ availability: AvailabilityStatus }> = ({ availability }) => {
  const { t } = useLanguage();
  const map: Record<AvailabilityStatus, { cls: string; dot: string; label: string }> = {
    available: {
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
      label: t('status.available', 'Available Now'),
    },
    part_time: {
      cls: 'bg-sky-50 text-sky-700 border-sky-200',
      dot: 'bg-sky-500',
      label: t('status.part_time', 'Part-Time'),
    },
    busy: {
      cls: 'bg-slate-100 text-slate-600 border-slate-200',
      dot: 'bg-slate-400',
      label: t('status.busy', 'Busy'),
    },
  };
  const cfg = map[availability];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

export const ApplicationStatusBadge: React.FC<{ status: ApplicationStatus }> = ({ status }) => {
  const { t } = useLanguage();
  const map: Record<ApplicationStatus, string> = {
    pending: 'border-slate-200 bg-slate-100 text-slate-700',
    shortlisted: 'border-amber-200 bg-amber-50 text-amber-800',
    accepted: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    rejected: 'border-rose-200 bg-rose-50 text-rose-800',
    completed: 'border-navy-200 bg-navy-50 text-navy-800',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${map[status]}`}>
      {t(`status.${status}`, status)}
    </span>
  );
};
