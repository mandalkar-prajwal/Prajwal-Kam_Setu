import {
  SAMPLE_ACTIVITY_LOGS,
  SAMPLE_APPLICATIONS,
  SAMPLE_COMPLETED_JOBS,
  SAMPLE_CUSTOMERS,
  SAMPLE_JOBS,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_PORTFOLIOS,
  SAMPLE_PROFILES,
  SAMPLE_REPORTS,
  SAMPLE_REVIEWS,
  SAMPLE_SHORTLISTS,
  SAMPLE_VERIFICATION_REQUESTS,
  SAMPLE_WORKERS,
} from '../data/sampleData';
import type {
  ActivityLog,
  AppNotification,
  CompletedJob,
  ContentReport,
  CustomerProfile,
  Job,
  JobApplication,
  PortfolioProject,
  Profile,
  Review,
  ShortlistedWorker,
  VerificationRequest,
  WorkerProfile,
} from '../types/database';

export interface DemoDatabaseState {
  profiles: Profile[];
  workers: WorkerProfile[];
  customers: CustomerProfile[];
  portfolios: PortfolioProject[];
  jobs: Job[];
  applications: JobApplication[];
  shortlisted: ShortlistedWorker[];
  completedJobs: CompletedJob[];
  reviews: Review[];
  notifications: AppNotification[];
  verificationRequests: VerificationRequest[];
  reports: ContentReport[];
  activityLogs: ActivityLog[];
  savedWorkers: Array<{ id: string; customerId: string; workerId: string }>;
  passwords: Record<string, string>;
}

const DEMO_DB_KEY = 'kaamsetu_demo_db_v2';
const DEMO_SESSION_KEY = 'kaamsetu_demo_session_v1';

function createInitialState(): DemoDatabaseState {
  const passwords: Record<string, string> = {};
  for (const p of SAMPLE_PROFILES) {
    passwords[p.email.toLowerCase()] = 'demo1234';
  }
  return {
    profiles: structuredClone(SAMPLE_PROFILES),
    workers: structuredClone(SAMPLE_WORKERS),
    customers: structuredClone(SAMPLE_CUSTOMERS),
    portfolios: structuredClone(SAMPLE_PORTFOLIOS),
    jobs: structuredClone(SAMPLE_JOBS),
    applications: structuredClone(SAMPLE_APPLICATIONS),
    shortlisted: structuredClone(SAMPLE_SHORTLISTS),
    completedJobs: structuredClone(SAMPLE_COMPLETED_JOBS),
    reviews: structuredClone(SAMPLE_REVIEWS),
    notifications: structuredClone(SAMPLE_NOTIFICATIONS),
    verificationRequests: structuredClone(SAMPLE_VERIFICATION_REQUESTS),
    reports: structuredClone(SAMPLE_REPORTS),
    activityLogs: structuredClone(SAMPLE_ACTIVITY_LOGS),
    savedWorkers: [],
    passwords,
  };
}

export function loadDemoDb(): DemoDatabaseState {
  try {
    const raw = localStorage.getItem(DEMO_DB_KEY);
    if (!raw) {
      const initial = createInitialState();
      localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as DemoDatabaseState;
  } catch {
    const initial = createInitialState();
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
    return initial;
  }
}

export function saveDemoDb(state: DemoDatabaseState): void {
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(state));
}

export function resetDemoDb(): DemoDatabaseState {
  const initial = createInitialState();
  saveDemoDb(initial);
  return initial;
}

export function getDemoSessionUserId(): string | null {
  return localStorage.getItem(DEMO_SESSION_KEY);
}

export function setDemoSessionUserId(userId: string | null): void {
  if (userId) {
    localStorage.setItem(DEMO_SESSION_KEY, userId);
  } else {
    localStorage.removeItem(DEMO_SESSION_KEY);
  }
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
