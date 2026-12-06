export type UserRole = 'worker' | 'customer' | 'admin';
export type AppLanguage = 'en' | 'hi' | 'mr';
export type AvailabilityStatus = 'available' | 'busy' | 'part_time';
export type VerificationStatus = 'not_submitted' | 'pending_review' | 'verified' | 'rejected';
export type ApplicationStatus = 'pending' | 'shortlisted' | 'accepted' | 'rejected' | 'completed';
export type JobType = 'daily_wage' | 'contract' | 'project' | 'full_time';
export type JobStatus = 'open' | 'in_progress' | 'completed' | 'closed';

export interface Profile {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  preferredLanguage: AppLanguage;
  isSuspended?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkerSkill {
  id: string;
  workerId: string;
  skillName: string;
  proficiencyLevel: 'beginner' | 'intermediate' | 'expert';
}

export interface WorkerProfile {
  id: string;
  userId: string;
  workerCode: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  profession: string;
  skills: string[];
  experienceYears: number;
  city: string;
  state: string;
  locality: string;
  preferredWorkLocation: string;
  availability: AvailabilityStatus;
  expectedDailyRate: number;
  languagesKnown: string[];
  bio: string;
  verificationStatus: VerificationStatus;
  latitude: number;
  longitude: number;
  profileViews: number;
  ratingAvg: number;
  reviewCount: number;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerProfile {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  accountType: 'homeowner' | 'contractor' | 'business';
  companyName?: string;
  city: string;
  state: string;
  address?: string;
  isSample?: boolean;
  createdAt: string;
}

export interface PortfolioProject {
  id: string;
  workerId: string;
  title: string;
  category: string;
  description: string;
  completionDate: string;
  location: string;
  imageUrls: string[];
  beforeImageUrl?: string;
  afterImageUrl?: string;
  skillsUsed: string[];
  tags: string[];
  aiAssisted: boolean;
  isSample?: boolean;
  createdAt: string;
}

export interface Job {
  id: string;
  customerId: string;
  customerName: string;
  title: string;
  requiredProfession: string;
  description: string;
  requiredSkills: string[];
  workLocation: string;
  city: string;
  state: string;
  estimatedBudgetMin: number;
  estimatedBudgetMax: number;
  duration: string;
  startDate: string;
  workersRequired: number;
  jobType: JobType;
  status: JobStatus;
  isSample?: boolean;
  createdAt: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  workerId: string;
  proposalText: string;
  expectedRate: number;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ShortlistedWorker {
  id: string;
  customerId: string;
  workerId: string;
  jobId?: string;
  notes?: string;
  createdAt: string;
}

export interface CompletedJob {
  id: string;
  jobId: string;
  jobTitle: string;
  workerId: string;
  customerId: string;
  customerName: string;
  agreedAmount: number;
  completionNotes: string;
  completedAt: string;
}

export interface Review {
  id: string;
  completedJobId: string;
  workerId: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type:
    | 'application_received'
    | 'application_status'
    | 'job_recommendation'
    | 'shortlisted'
    | 'hired'
    | 'job_completed'
    | 'review_received'
    | 'verification_update'
    | 'system';
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface VerificationRequest {
  id: string;
  workerId: string;
  workerName: string;
  workerCode: string;
  profession: string;
  documentType: 'aadhaar_masked' | 'skill_certificate' | 'trade_license' | 'other';
  documentUrl: string;
  notes: string;
  status: 'pending_review' | 'verified' | 'rejected';
  reviewerNotes?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface ContentReport {
  id: string;
  reporterId: string;
  targetType: 'worker' | 'job' | 'portfolio' | 'review';
  targetId: string;
  targetLabel: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  resolutionNotes?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

export interface AIMatchResult {
  workerId: string;
  matchPercentage: number;
  matchingSkills: string[];
  experienceCompatibility: string;
  locationCompatibility: string;
  availabilityCompatibility: string;
  explanation: string;
}

export interface AIPortfolioSuggestion {
  title: string;
  description: string;
  category: string;
  skills: string[];
  tags: string[];
}

export interface VoiceProfileExtraction {
  fullName: string;
  profession: string;
  skills: string[];
  experienceYears: number;
  city: string;
  state: string;
  locality: string;
  expectedDailyRate: number;
  languagesKnown: string[];
  bio: string;
}
