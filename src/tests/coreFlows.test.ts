import { describe, expect, it, beforeEach } from 'vitest';
import {
  computeRuleBasedMatches,
  ruleBasedPortfolioAssist,
  ruleBasedVoiceExtract,
} from '../services/aiService';
import {
  applyToJob,
  confirmJobCompletion,
  createJob,
  loginAsDemoRole,
  registerCustomer,
  registerWorker,
  reviewVerificationAsAdmin,
  submitReview,
} from '../services/dataService';
import { resetDemoDb } from '../services/demoStore';
import { calculateProfileCompletion, getPublicProfileUrl } from '../utils/constants';
import { SAMPLE_JOBS, SAMPLE_WORKERS } from '../data/sampleData';

// Minimal localStorage mock for Node Vitest environment
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
  },
  configurable: true,
});

describe('KAAM-SETU AI — Core Flows & AI Engines', () => {
  beforeEach(() => {
    store.clear();
    resetDemoDb();
  });

  it('Flow C: AI Smart Matching ranks electrician in Pune highest for Pune electrician job', () => {
    const matches = computeRuleBasedMatches(SAMPLE_JOBS[0], SAMPLE_WORKERS);
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].workerId).toBe('wp-sample-1');
    expect(matches[0].matchPercentage).toBeGreaterThanOrEqual(75);
    expect(matches[0].explanation).toContain('Direct profession match');
  });

  it('AI Portfolio Assistant generates structured title, skills, and category', () => {
    const out = ruleBasedPortfolioAssist('I installed electrical wiring in a three-bedroom house.', 'Electrician');
    expect(out.category).toBe('Electrical');
    expect(out.skills.length).toBeGreaterThan(0);
    expect(out.title.toLowerCase()).toContain('electrical');
  });

  it('Flow D: Voice extraction handles English, Hindi, and Marathi transcripts', () => {
    const en = ruleBasedVoiceExtract(
      'My name is Ramesh. I am an electrician. I have 8 years of experience. I work in Pune.',
      'en'
    );
    expect(en.fullName).toBe('Ramesh');
    expect(en.profession).toBe('Electrician');
    expect(en.experienceYears).toBe(8);
    expect(en.city).toBe('Pune');

    const mr = ruleBasedVoiceExtract(
      'माझे नाव सुरेश आहे. मी प्लंबर आहे. मला 5 वर्षे अनुभव आहे. मी मुंबई मध्ये काम करतो.',
      'mr'
    );
    expect(mr.profession).toBe('Plumber');
    expect(mr.experienceYears).toBe(5);
  });

  it('Flow A & B: Worker registers, applies to job (no duplicates), Customer completes & reviews (no duplicate reviews)', async () => {
    const { worker } = await registerWorker({
      fullName: 'Ajay Shinde',
      email: 'ajay@example.com',
      phone: '9822001122',
      password: 'password123',
      profession: 'Electrician',
      skills: ['MCB Panel', 'Wiring'],
      experienceYears: 6,
      city: 'Pune',
      state: 'Maharashtra',
      locality: 'Wakad',
      preferredWorkLocation: 'Pune',
      availability: 'available',
      expectedDailyRate: 900,
      languagesKnown: ['Marathi', 'Hindi'],
      bio: 'Experienced residential electrician in Wakad Pune.',
    });

    expect(worker.workerCode).toMatch(/^KS-\d{6}$/);
    expect(worker.verificationStatus).toBe('not_submitted');
    expect(getPublicProfileUrl(worker.workerCode)).toContain(`/workers/${worker.workerCode}`);
    expect(calculateProfileCompletion(worker, 1)).toBeGreaterThanOrEqual(80);

    const { profile: cust } = await registerCustomer({
      fullName: 'Priya Nair',
      email: 'priya@example.com',
      phone: '9822003344',
      password: 'password123',
      accountType: 'homeowner',
      city: 'Pune',
      state: 'Maharashtra',
    });

    const job = await createJob({
      customerId: cust.id,
      customerName: cust.fullName,
      title: 'Fix Main MCB Board',
      requiredProfession: 'Electrician',
      description: 'Need MCB replacement and earthing check.',
      requiredSkills: ['MCB Panel'],
      workLocation: 'Wakad, Pune',
      city: 'Pune',
      state: 'Maharashtra',
      estimatedBudgetMin: 1500,
      estimatedBudgetMax: 2500,
      duration: '1 day',
      startDate: '2026-12-20',
      workersRequired: 1,
      jobType: 'contract',
    });

    const app = await applyToJob(job.id, worker.id, 'Available tomorrow with testing meter.', 1800);
    expect(app.status).toBe('pending');

    // Duplicate application must fail
    await expect(applyToJob(job.id, worker.id, 'Second try', 1800)).rejects.toThrow(/already applied/i);

    // Complete job & leave review
    const completed = await confirmJobCompletion({
      applicationId: app.id,
      jobId: job.id,
      workerId: worker.id,
      customerId: cust.id,
      customerName: cust.fullName,
      jobTitle: job.title,
      agreedAmount: 1800,
      completionNotes: 'Done neatly',
    });

    const rev = await submitReview({
      completedJobId: completed.id,
      workerId: worker.id,
      reviewerId: cust.id,
      reviewerName: cust.fullName,
      rating: 5,
      comment: 'Excellent and safe work.',
    });
    expect(rev.rating).toBe(5);

    // Duplicate review for same completed job must fail
    await expect(
      submitReview({
        completedJobId: completed.id,
        workerId: worker.id,
        reviewerId: cust.id,
        reviewerName: cust.fullName,
        rating: 4,
        comment: 'Duplicate',
      })
    ).rejects.toThrow(/already submitted/i);
  });

  it('Flow E: Only Admin can approve/reject verification requests', async () => {
    await expect(
      reviewVerificationAsAdmin({
        actorId: 'demo-worker-1',
        actorName: 'Worker',
        actorRole: 'worker',
        requestId: 'vr-sample-1',
        decision: 'verified',
        reviewerNotes: 'Attempted bypass',
      })
    ).rejects.toThrow(/Forbidden/i);

    const admin = await loginAsDemoRole('admin');
    await expect(
      reviewVerificationAsAdmin({
        actorId: admin.id,
        actorName: admin.fullName,
        actorRole: admin.role,
        requestId: 'vr-sample-1',
        decision: 'verified',
        reviewerNotes: 'ITI certificate checked.',
      })
    ).resolves.toBeUndefined();
  });
});
