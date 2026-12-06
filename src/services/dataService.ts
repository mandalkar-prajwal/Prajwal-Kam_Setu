import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  ActivityLog,
  AppLanguage,
  AppNotification,
  ApplicationStatus,
  AvailabilityStatus,
  CompletedJob,
  ContentReport,
  CustomerProfile,
  Job,
  JobApplication,
  JobStatus,
  PortfolioProject,
  Profile,
  Review,
  ShortlistedWorker,
  UserRole,
  VerificationRequest,
  WorkerProfile,
} from '../types/database';
import { getCityCoords, sanitizeText, validateImageFile } from '../utils/constants';
import {
  generateId,
  getDemoSessionUserId,
  loadDemoDb,
  saveDemoDb,
  setDemoSessionUserId,
} from './demoStore';

function useLiveSupabase(forceDemo = false): boolean {
  if (forceDemo) return false;
  if (!isSupabaseConfigured || !supabase) return false;
  // If user is explicitly logged into a demo account session, use demo store
  if (getDemoSessionUserId()) return false;
  return true;
}

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export async function uploadMediaFile(
  bucket: 'avatars' | 'portfolios' | 'verification-docs',
  userId: string,
  file: File
): Promise<string> {
  const maxMb = bucket === 'avatars' ? 2 : 5;
  if (bucket !== 'verification-docs' || file.type !== 'application/pdf') {
    const err = validateImageFile(file, maxMb);
    if (err) throw new Error(err);
  }

  if (useLiveSupabase() && supabase) {
    const ext = file.name.split('.').pop() || 'png';
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
    if (error) throw new Error(error.message);
    if (bucket === 'verification-docs') {
      const { data: signed } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60 * 24 * 7);
      return signed?.signedUrl ?? path;
    }
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }

  return fileToDataUrl(file);
}

// ============================================================================
// AUTHENTICATION & SESSION
// ============================================================================
export async function getCurrentSessionUser(): Promise<Profile | null> {
  const demoId = getDemoSessionUserId();
  if (demoId) {
    const db = loadDemoDb();
    return db.profiles.find((p) => p.id === demoId) ?? null;
  }

  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return null;
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
    if (!prof) return null;
    return {
      id: prof.id,
      role: prof.role as UserRole,
      fullName: prof.full_name,
      email: prof.email,
      phone: prof.phone ?? '',
      avatarUrl: prof.avatar_url ?? undefined,
      preferredLanguage: (prof.preferred_language as AppLanguage) ?? 'en',
      isSuspended: prof.is_suspended,
      createdAt: prof.created_at,
      updatedAt: prof.updated_at,
    };
  }
  return null;
}

export async function loginWithEmail(email: string, password: string): Promise<Profile> {
  const cleanEmail = email.trim().toLowerCase();

  // Check demo credentials first if Supabase isn't configured or if it's a .demo account
  if (!isSupabaseConfigured || cleanEmail.endsWith('.demo')) {
    const db = loadDemoDb();
    const profile = db.profiles.find((p) => p.email.toLowerCase() === cleanEmail);
    if (!profile) {
      throw new Error('No account found with this email.');
    }
    if (profile.isSuspended) {
      throw new Error('This account has been suspended by an administrator.');
    }
    const storedPass = db.passwords[cleanEmail];
    if (storedPass && storedPass !== password) {
      throw new Error('Invalid password. (Demo accounts use: demo1234)');
    }
    setDemoSessionUserId(profile.id);
    return profile;
  }

  const { data, error } = await supabase!.auth.signInWithPassword({ email: cleanEmail, password });
  if (error || !data.user) throw new Error(error?.message || 'Login failed');
  setDemoSessionUserId(null);
  const profile = await getCurrentSessionUser();
  if (!profile) throw new Error('Profile record not found.');
  return profile;
}

export async function loginAsDemoRole(role: UserRole): Promise<Profile> {
  const db = loadDemoDb();
  const profile = db.profiles.find((p) => p.role === role);
  if (!profile) throw new Error(`Demo ${role} profile unavailable`);
  setDemoSessionUserId(profile.id);
  return profile;
}

export async function logoutUser(): Promise<void> {
  setDemoSessionUserId(null);
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
}

export async function requestPasswordReset(email: string): Promise<string> {
  const cleanEmail = email.trim().toLowerCase();
  if (isSupabaseConfigured && supabase && !cleanEmail.endsWith('.demo')) {
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) throw new Error(error.message);
    return 'Password reset link sent to your email address.';
  }
  return 'In Demo Sandbox mode, demo accounts use password "demo1234". Configure Supabase to send live reset emails.';
}

export interface RegisterWorkerInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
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
  avatarFile?: File | null;
  preferredLanguage?: AppLanguage;
}

export async function registerWorker(input: RegisterWorkerInput): Promise<{ profile: Profile; worker: WorkerProfile }> {
  const cleanEmail = input.email.trim().toLowerCase();
  const coords = getCityCoords(input.city);

  if (isSupabaseConfigured && supabase && !cleanEmail.endsWith('.demo')) {
    const { data: authData, error: authErr } = await supabase.auth.signUp({
      email: cleanEmail,
      password: input.password,
      options: {
        data: {
          role: 'worker',
          full_name: sanitizeText(input.fullName),
          phone: sanitizeText(input.phone),
          preferred_language: input.preferredLanguage ?? 'en',
        },
      },
    });
    if (authErr || !authData.user) throw new Error(authErr?.message || 'Registration failed');

    let avatarUrl: string | undefined;
    if (input.avatarFile) {
      avatarUrl = await uploadMediaFile('avatars', authData.user.id, input.avatarFile);
      await supabase.from('profiles').update({ avatar_url: avatarUrl }).eq('id', authData.user.id);
    }

    const { data: wp, error: wpErr } = await supabase
      .from('worker_profiles')
      .insert({
        user_id: authData.user.id,
        profession: sanitizeText(input.profession),
        experience_years: input.experienceYears,
        city: sanitizeText(input.city),
        state: sanitizeText(input.state),
        locality: sanitizeText(input.locality),
        preferred_work_location: sanitizeText(input.preferredWorkLocation),
        availability: input.availability,
        expected_daily_rate: input.expectedDailyRate,
        languages_known: input.languagesKnown,
        bio: sanitizeText(input.bio),
        latitude: coords.lat,
        longitude: coords.lng,
      })
      .select('*')
      .single();

    if (wpErr || !wp) throw new Error(wpErr?.message || 'Could not create worker profile');

    if (input.skills.length > 0) {
      await supabase.from('worker_skills').insert(
        input.skills.map((s) => ({
          worker_id: wp.id,
          skill_name: sanitizeText(s),
          proficiency_level: 'intermediate',
        }))
      );
    }

    const profile = (await getCurrentSessionUser())!;
    return {
      profile,
      worker: mapSupabaseWorker(wp, profile, input.skills),
    };
  }

  // Demo / Sandbox Registration
  const db = loadDemoDb();
  if (db.profiles.some((p) => p.email.toLowerCase() === cleanEmail)) {
    throw new Error('An account with this email already exists.');
  }

  const userId = generateId('user');
  const avatarUrl = input.avatarFile ? await fileToDataUrl(input.avatarFile) : undefined;
  const now = new Date().toISOString();

  const profile: Profile = {
    id: userId,
    role: 'worker',
    fullName: sanitizeText(input.fullName),
    email: cleanEmail,
    phone: sanitizeText(input.phone),
    avatarUrl,
    preferredLanguage: input.preferredLanguage ?? 'en',
    createdAt: now,
    updatedAt: now,
  };

  const workerCount = db.workers.length + 101;
  const worker: WorkerProfile = {
    id: generateId('wp'),
    userId,
    workerCode: `KS-${String(workerCount).padStart(6, '0')}`,
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
    avatarUrl,
    profession: sanitizeText(input.profession),
    skills: input.skills.map(sanitizeText).filter(Boolean),
    experienceYears: Number(input.experienceYears) || 0,
    city: sanitizeText(input.city),
    state: sanitizeText(input.state),
    locality: sanitizeText(input.locality),
    preferredWorkLocation: sanitizeText(input.preferredWorkLocation),
    availability: input.availability,
    expectedDailyRate: Number(input.expectedDailyRate) || 700,
    languagesKnown: input.languagesKnown,
    bio: sanitizeText(input.bio),
    verificationStatus: 'not_submitted',
    latitude: coords.lat + (Math.random() - 0.5) * 0.03,
    longitude: coords.lng + (Math.random() - 0.5) * 0.03,
    profileViews: 0,
    ratingAvg: 0,
    reviewCount: 0,
    isSample: false,
    createdAt: now,
    updatedAt: now,
  };

  db.profiles.push(profile);
  db.workers.unshift(worker);
  db.passwords[cleanEmail] = input.password;
  db.activityLogs.unshift({
    id: generateId('log'),
    actorId: userId,
    actorName: profile.fullName,
    action: `Registered new worker profile (${worker.workerCode})`,
    entityType: 'worker_profile',
    entityId: worker.id,
    createdAt: now,
  });
  saveDemoDb(db);
  setDemoSessionUserId(userId);
  return { profile, worker };
}

export interface RegisterCustomerInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  accountType: 'homeowner' | 'contractor' | 'business';
  companyName?: string;
  city: string;
  state: string;
  address?: string;
  preferredLanguage?: AppLanguage;
}

export async function registerCustomer(
  input: RegisterCustomerInput
): Promise<{ profile: Profile; customer: CustomerProfile }> {
  const cleanEmail = input.email.trim().toLowerCase();

  if (isSupabaseConfigured && supabase && !cleanEmail.endsWith('.demo')) {
    const { data: authData, error: authErr } = await supabase.auth.signUp({
      email: cleanEmail,
      password: input.password,
      options: {
        data: {
          role: 'customer',
          full_name: sanitizeText(input.fullName),
          phone: sanitizeText(input.phone),
          preferred_language: input.preferredLanguage ?? 'en',
        },
      },
    });
    if (authErr || !authData.user) throw new Error(authErr?.message || 'Registration failed');

    const { data: cp, error: cpErr } = await supabase
      .from('customer_profiles')
      .insert({
        user_id: authData.user.id,
        account_type: input.accountType,
        company_name: sanitizeText(input.companyName ?? ''),
        city: sanitizeText(input.city),
        state: sanitizeText(input.state),
        address: sanitizeText(input.address ?? ''),
      })
      .select('*')
      .single();
    if (cpErr || !cp) throw new Error(cpErr?.message || 'Could not create customer profile');

    const profile = (await getCurrentSessionUser())!;
    return {
      profile,
      customer: {
        id: cp.id,
        userId: cp.user_id,
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        accountType: cp.account_type,
        companyName: cp.company_name,
        city: cp.city,
        state: cp.state,
        address: cp.address,
        createdAt: cp.created_at,
      },
    };
  }

  const db = loadDemoDb();
  if (db.profiles.some((p) => p.email.toLowerCase() === cleanEmail)) {
    throw new Error('An account with this email already exists.');
  }

  const userId = generateId('user');
  const now = new Date().toISOString();
  const profile: Profile = {
    id: userId,
    role: 'customer',
    fullName: sanitizeText(input.fullName),
    email: cleanEmail,
    phone: sanitizeText(input.phone),
    preferredLanguage: input.preferredLanguage ?? 'en',
    createdAt: now,
    updatedAt: now,
  };
  const customer: CustomerProfile = {
    id: generateId('cp'),
    userId,
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
    accountType: input.accountType,
    companyName: sanitizeText(input.companyName ?? ''),
    city: sanitizeText(input.city),
    state: sanitizeText(input.state),
    address: sanitizeText(input.address ?? ''),
    isSample: false,
    createdAt: now,
  };

  db.profiles.push(profile);
  db.customers.unshift(customer);
  db.passwords[cleanEmail] = input.password;
  saveDemoDb(db);
  setDemoSessionUserId(userId);
  return { profile, customer };
}

// ============================================================================
// WORKERS & PORTFOLIOS
// ============================================================================
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapSupabaseWorker(wp: any, profile?: Partial<Profile>, skills: string[] = []): WorkerProfile {
  return {
    id: wp.id,
    userId: wp.user_id,
    workerCode: wp.worker_code,
    fullName: profile?.fullName ?? wp.profiles?.full_name ?? 'Worker',
    email: profile?.email ?? wp.profiles?.email ?? '',
    phone: profile?.phone ?? wp.profiles?.phone ?? '',
    avatarUrl: profile?.avatarUrl ?? wp.profiles?.avatar_url ?? undefined,
    profession: wp.profession,
    skills,
    experienceYears: wp.experience_years,
    city: wp.city,
    state: wp.state,
    locality: wp.locality ?? '',
    preferredWorkLocation: wp.preferred_work_location ?? '',
    availability: wp.availability,
    expectedDailyRate: wp.expected_daily_rate,
    languagesKnown: wp.languages_known ?? [],
    bio: wp.bio ?? '',
    verificationStatus: wp.verification_status,
    latitude: wp.latitude ?? 18.5204,
    longitude: wp.longitude ?? 73.8567,
    profileViews: wp.profile_views ?? 0,
    ratingAvg: Number(wp.rating_avg ?? 0),
    reviewCount: Number(wp.review_count ?? 0),
    createdAt: wp.created_at,
    updatedAt: wp.updated_at,
  };
}

export async function fetchWorkers(): Promise<WorkerProfile[]> {
  if (useLiveSupabase() && supabase) {
    const { data, error } = await supabase
      .from('worker_profiles')
      .select('*, profiles(full_name, email, phone, avatar_url), worker_skills(skill_name)')
      .order('created_at', { ascending: false });
    if (!error && data) {
      return data.map((row) =>
        mapSupabaseWorker(
          row,
          undefined,
          (row.worker_skills ?? []).map((s: { skill_name: string }) => s.skill_name)
        )
      );
    }
  }
  return loadDemoDb().workers;
}

export async function fetchWorkerByIdOrCode(idOrCode: string): Promise<{
  worker: WorkerProfile | null;
  portfolios: PortfolioProject[];
  reviews: Review[];
  completedJobs: CompletedJob[];
}> {
  if (useLiveSupabase() && supabase) {
    const isUuid = /^[0-9a-f-]{36}$/i.test(idOrCode);
    const query = supabase
      .from('worker_profiles')
      .select('*, profiles(full_name, email, phone, avatar_url), worker_skills(skill_name)');
    const { data: row } = isUuid
      ? await query.eq('id', idOrCode).single()
      : await query.eq('worker_code', idOrCode).single();

    if (row) {
      const worker = mapSupabaseWorker(
        row,
        undefined,
        (row.worker_skills ?? []).map((s: { skill_name: string }) => s.skill_name)
      );
      const [{ data: proj }, { data: revs }, { data: comp }] = await Promise.all([
        supabase.from('portfolio_projects').select('*').eq('worker_id', worker.id).order('created_at', { ascending: false }),
        supabase.from('reviews').select('*, profiles(full_name)').eq('worker_id', worker.id).order('created_at', { ascending: false }),
        supabase.from('completed_jobs').select('*, jobs(title), profiles(full_name)').eq('worker_id', worker.id),
      ]);
      return {
        worker,
        portfolios: (proj ?? []).map((p) => ({
          id: p.id,
          workerId: p.worker_id,
          title: p.title,
          category: p.category,
          description: p.description,
          completionDate: p.completion_date ?? '',
          location: p.location ?? '',
          imageUrls: p.image_urls ?? [],
          beforeImageUrl: p.before_image_url ?? undefined,
          afterImageUrl: p.after_image_url ?? undefined,
          skillsUsed: p.skills_used ?? [],
          tags: p.tags ?? [],
          aiAssisted: Boolean(p.ai_assisted),
          createdAt: p.created_at,
        })),
        reviews: (revs ?? []).map((r) => ({
          id: r.id,
          completedJobId: r.completed_job_id,
          workerId: r.worker_id,
          reviewerId: r.reviewer_id,
          reviewerName: r.profiles?.full_name ?? 'Customer',
          rating: r.rating,
          comment: r.comment,
          createdAt: r.created_at,
        })),
        completedJobs: (comp ?? []).map((c) => ({
          id: c.id,
          jobId: c.job_id,
          jobTitle: c.jobs?.title ?? 'Completed Project',
          workerId: c.worker_id,
          customerId: c.customer_id,
          customerName: c.profiles?.full_name ?? 'Customer',
          agreedAmount: c.agreed_amount ?? 0,
          completionNotes: c.completion_notes ?? '',
          completedAt: c.completed_at,
        })),
      };
    }
  }

  const db = loadDemoDb();
  const worker = db.workers.find((w) => w.id === idOrCode || w.workerCode === idOrCode || w.userId === idOrCode) ?? null;
  if (!worker) return { worker: null, portfolios: [], reviews: [], completedJobs: [] };

  return {
    worker,
    portfolios: db.portfolios.filter((p) => p.workerId === worker.id),
    reviews: db.reviews.filter((r) => r.workerId === worker.id),
    completedJobs: db.completedJobs.filter((c) => c.workerId === worker.id),
  };
}

export async function incrementWorkerViews(workerId: string): Promise<void> {
  if (useLiveSupabase() && supabase) {
    // Non-critical increment
    return;
  }
  const db = loadDemoDb();
  const target = db.workers.find((w) => w.id === workerId);
  if (target) {
    target.profileViews += 1;
    saveDemoDb(db);
  }
}

export async function updateWorkerProfile(
  workerId: string,
  updates: Partial<WorkerProfile>
): Promise<WorkerProfile> {
  if (useLiveSupabase() && supabase) {
    const coords = updates.city ? getCityCoords(updates.city) : null;
    const { data, error } = await supabase
      .from('worker_profiles')
      .update({
        profession: updates.profession,
        experience_years: updates.experienceYears,
        city: updates.city,
        state: updates.state,
        locality: updates.locality,
        preferred_work_location: updates.preferredWorkLocation,
        availability: updates.availability,
        expected_daily_rate: updates.expectedDailyRate,
        languages_known: updates.languagesKnown,
        bio: updates.bio,
        ...(coords ? { latitude: coords.lat, longitude: coords.lng } : {}),
      })
      .eq('id', workerId)
      .select('*, profiles(full_name, email, phone, avatar_url)')
      .single();

    if (error || !data) throw new Error(error?.message || 'Update failed');

    if (updates.skills) {
      await supabase.from('worker_skills').delete().eq('worker_id', workerId);
      if (updates.skills.length > 0) {
        await supabase.from('worker_skills').insert(
          updates.skills.map((s) => ({
            worker_id: workerId,
            skill_name: sanitizeText(s),
            proficiency_level: 'intermediate',
          }))
        );
      }
    }

    if (updates.fullName || updates.phone || updates.avatarUrl) {
      await supabase
        .from('profiles')
        .update({
          ...(updates.fullName ? { full_name: sanitizeText(updates.fullName) } : {}),
          ...(updates.phone ? { phone: sanitizeText(updates.phone) } : {}),
          ...(updates.avatarUrl ? { avatar_url: updates.avatarUrl } : {}),
        })
        .eq('id', data.user_id);
    }

    return mapSupabaseWorker(data, undefined, updates.skills ?? []);
  }

  const db = loadDemoDb();
  const idx = db.workers.findIndex((w) => w.id === workerId);
  if (idx === -1) throw new Error('Worker profile not found');
  const existing = db.workers[idx];
  const coords = updates.city ? getCityCoords(updates.city) : { lat: existing.latitude, lng: existing.longitude };

  // Never allow client-side verification_status tampering
  const { verificationStatus: _ignored, ...safeUpdates } = updates;
  void _ignored;

  const updated: WorkerProfile = {
    ...existing,
    ...safeUpdates,
    latitude: coords.lat,
    longitude: coords.lng,
    updatedAt: new Date().toISOString(),
  };
  db.workers[idx] = updated;

  const profIdx = db.profiles.findIndex((p) => p.id === existing.userId);
  if (profIdx !== -1) {
    db.profiles[profIdx] = {
      ...db.profiles[profIdx],
      fullName: updated.fullName,
      phone: updated.phone,
      avatarUrl: updated.avatarUrl,
      updatedAt: updated.updatedAt,
    };
  }
  saveDemoDb(db);
  return updated;
}

export async function addPortfolioProject(
  project: Omit<PortfolioProject, 'id' | 'createdAt'>
): Promise<PortfolioProject> {
  if (useLiveSupabase() && supabase) {
    const { data, error } = await supabase
      .from('portfolio_projects')
      .insert({
        worker_id: project.workerId,
        title: sanitizeText(project.title),
        category: sanitizeText(project.category),
        description: sanitizeText(project.description),
        completion_date: project.completionDate || null,
        location: sanitizeText(project.location),
        image_urls: project.imageUrls,
        before_image_url: project.beforeImageUrl ?? null,
        after_image_url: project.afterImageUrl ?? null,
        skills_used: project.skillsUsed,
        tags: project.tags,
        ai_assisted: project.aiAssisted,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to save portfolio project');
    return {
      ...project,
      id: data.id,
      createdAt: data.created_at,
    };
  }

  const db = loadDemoDb();
  const newProj: PortfolioProject = {
    ...project,
    id: generateId('proj'),
    isSample: false,
    createdAt: new Date().toISOString(),
  };
  db.portfolios.unshift(newProj);
  saveDemoDb(db);
  return newProj;
}

export async function deletePortfolioProject(projectId: string, workerId: string): Promise<void> {
  if (useLiveSupabase() && supabase) {
    const { error } = await supabase
      .from('portfolio_projects')
      .delete()
      .eq('id', projectId)
      .eq('worker_id', workerId);
    if (error) throw new Error(error.message);
    return;
  }

  const db = loadDemoDb();
  db.portfolios = db.portfolios.filter((p) => !(p.id === projectId && p.workerId === workerId));
  saveDemoDb(db);
}

// ============================================================================
// JOBS, APPLICATIONS, SHORTLISTS & HIRING
// ============================================================================
export async function fetchJobs(): Promise<Job[]> {
  if (useLiveSupabase() && supabase) {
    const { data } = await supabase
      .from('jobs')
      .select('*, profiles(full_name)')
      .order('created_at', { ascending: false });
    if (data) {
      return data.map((j) => ({
        id: j.id,
        customerId: j.customer_id,
        customerName: j.profiles?.full_name ?? 'Customer',
        title: j.title,
        requiredProfession: j.required_profession,
        description: j.description,
        requiredSkills: j.required_skills ?? [],
        workLocation: j.work_location,
        city: j.city,
        state: j.state ?? '',
        estimatedBudgetMin: j.estimated_budget_min,
        estimatedBudgetMax: j.estimated_budget_max,
        duration: j.duration,
        startDate: j.start_date ?? '',
        workersRequired: j.workers_required,
        jobType: j.job_type,
        status: j.status,
        createdAt: j.created_at,
      }));
    }
  }
  return loadDemoDb().jobs;
}

export async function createJob(
  input: Omit<Job, 'id' | 'createdAt' | 'status'>
): Promise<Job> {
  if (useLiveSupabase() && supabase) {
    const { data, error } = await supabase
      .from('jobs')
      .insert({
        customer_id: input.customerId,
        title: sanitizeText(input.title),
        required_profession: sanitizeText(input.requiredProfession),
        description: sanitizeText(input.description),
        required_skills: input.requiredSkills,
        work_location: sanitizeText(input.workLocation),
        city: sanitizeText(input.city),
        state: sanitizeText(input.state),
        estimated_budget_min: input.estimatedBudgetMin,
        estimated_budget_max: input.estimatedBudgetMax,
        duration: sanitizeText(input.duration),
        start_date: input.startDate || null,
        workers_required: input.workersRequired,
        job_type: input.jobType,
        status: 'open',
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to post job');
    return { ...input, id: data.id, status: 'open', createdAt: data.created_at };
  }

  const db = loadDemoDb();
  const job: Job = {
    ...input,
    id: generateId('job'),
    status: 'open',
    isSample: false,
    createdAt: new Date().toISOString(),
  };
  db.jobs.unshift(job);

  // Notify matching workers about the new job recommendation
  const matchingWorkers = db.workers.filter(
    (w) =>
      w.profession.toLowerCase() === job.requiredProfession.toLowerCase() ||
      w.city.toLowerCase() === job.city.toLowerCase()
  );
  for (const w of matchingWorkers.slice(0, 5)) {
    db.notifications.unshift({
      id: generateId('notif'),
      userId: w.userId,
      type: 'job_recommendation',
      title: `New ${job.requiredProfession} Job in ${job.city}`,
      message: `${job.title} — Budget ₹${job.estimatedBudgetMin}–₹${job.estimatedBudgetMax}`,
      link: '/jobs',
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }

  db.activityLogs.unshift({
    id: generateId('log'),
    actorId: input.customerId,
    actorName: input.customerName,
    action: `Posted job: ${job.title}`,
    entityType: 'job',
    entityId: job.id,
    createdAt: new Date().toISOString(),
  });
  saveDemoDb(db);
  return job;
}

export async function updateJobStatus(jobId: string, customerId: string, status: JobStatus): Promise<void> {
  if (useLiveSupabase() && supabase) {
    const { error } = await supabase.from('jobs').update({ status }).eq('id', jobId).eq('customer_id', customerId);
    if (error) throw new Error(error.message);
    return;
  }

  const db = loadDemoDb();
  const job = db.jobs.find((j) => j.id === jobId && j.customerId === customerId);
  if (!job) throw new Error('Job not found or unauthorized');
  job.status = status;
  saveDemoDb(db);
}

export async function updateJobDetails(
  jobId: string,
  customerId: string,
  updates: Partial<Job>
): Promise<Job> {
  if (useLiveSupabase() && supabase) {
    const { data, error } = await supabase
      .from('jobs')
      .update({
        title: updates.title,
        description: updates.description,
        estimated_budget_min: updates.estimatedBudgetMin,
        estimated_budget_max: updates.estimatedBudgetMax,
        duration: updates.duration,
        status: updates.status,
      })
      .eq('id', jobId)
      .eq('customer_id', customerId)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Update failed');
    return { ...(updates as Job), id: data.id };
  }

  const db = loadDemoDb();
  const idx = db.jobs.findIndex((j) => j.id === jobId && j.customerId === customerId);
  if (idx === -1) throw new Error('Job not found or unauthorized');
  db.jobs[idx] = { ...db.jobs[idx], ...updates };
  saveDemoDb(db);
  return db.jobs[idx];
}

export async function applyToJob(
  jobId: string,
  workerId: string,
  proposalText: string,
  expectedRate: number
): Promise<JobApplication> {
  if (useLiveSupabase() && supabase) {
    const { data, error } = await supabase
      .from('job_applications')
      .insert({
        job_id: jobId,
        worker_id: workerId,
        proposal_text: sanitizeText(proposalText),
        expected_rate: expectedRate,
        status: 'pending',
      })
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') throw new Error('You have already applied to this job.');
      throw new Error(error.message);
    }
    return {
      id: data.id,
      jobId: data.job_id,
      workerId: data.worker_id,
      proposalText: data.proposal_text,
      expectedRate: data.expected_rate,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const db = loadDemoDb();
  const job = db.jobs.find((j) => j.id === jobId);
  if (!job || job.status !== 'open') {
    throw new Error('This job is no longer open for applications.');
  }
  const duplicate = db.applications.some((a) => a.jobId === jobId && a.workerId === workerId);
  if (duplicate) {
    throw new Error('You have already applied to this job.');
  }
  const worker = db.workers.find((w) => w.id === workerId);
  const now = new Date().toISOString();
  const app: JobApplication = {
    id: generateId('app'),
    jobId,
    workerId,
    proposalText: sanitizeText(proposalText),
    expectedRate,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };
  db.applications.unshift(app);

  db.notifications.unshift({
    id: generateId('notif'),
    userId: job.customerId,
    type: 'application_received',
    title: 'New Application Received',
    message: `${worker?.fullName ?? 'A worker'} applied for "${job.title}".`,
    link: '/dashboard/customer',
    isRead: false,
    createdAt: now,
  });
  saveDemoDb(db);
  return app;
}

export async function fetchApplicationsForWorker(workerId: string): Promise<JobApplication[]> {
  if (useLiveSupabase() && supabase) {
    const { data } = await supabase
      .from('job_applications')
      .select('*')
      .eq('worker_id', workerId)
      .order('created_at', { ascending: false });
    return (data ?? []).map((a) => ({
      id: a.id,
      jobId: a.job_id,
      workerId: a.worker_id,
      proposalText: a.proposal_text,
      expectedRate: a.expected_rate,
      status: a.status,
      createdAt: a.created_at,
      updatedAt: a.updated_at,
    }));
  }
  return loadDemoDb().applications.filter((a) => a.workerId === workerId);
}

export async function fetchApplicationsForCustomer(customerId: string): Promise<JobApplication[]> {
  if (useLiveSupabase() && supabase) {
    const { data } = await supabase
      .from('job_applications')
      .select('*, jobs!inner(customer_id)')
      .eq('jobs.customer_id', customerId)
      .order('created_at', { ascending: false });
    return (data ?? []).map((a) => ({
      id: a.id,
      jobId: a.job_id,
      workerId: a.worker_id,
      proposalText: a.proposal_text,
      expectedRate: a.expected_rate,
      status: a.status,
      createdAt: a.created_at,
      updatedAt: a.updated_at,
    }));
  }
  const db = loadDemoDb();
  const customerJobIds = new Set(db.jobs.filter((j) => j.customerId === customerId).map((j) => j.id));
  return db.applications.filter((a) => customerJobIds.has(a.jobId));
}

export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatus
): Promise<void> {
  if (useLiveSupabase() && supabase) {
    const { error } = await supabase.from('job_applications').update({ status }).eq('id', applicationId);
    if (error) throw new Error(error.message);
    return;
  }

  const db = loadDemoDb();
  const app = db.applications.find((a) => a.id === applicationId);
  if (!app) throw new Error('Application not found');
  app.status = status;
  app.updatedAt = new Date().toISOString();

  const job = db.jobs.find((j) => j.id === app.jobId);
  const worker = db.workers.find((w) => w.id === app.workerId);
  if (worker) {
    db.notifications.unshift({
      id: generateId('notif'),
      userId: worker.userId,
      type: status === 'accepted' ? 'hired' : 'application_status',
      title: `Application ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: `Your application for "${job?.title ?? 'Job'}" is now ${status}.`,
      link: '/dashboard/worker',
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }
  saveDemoDb(db);
}

export async function toggleShortlistWorker(
  customerId: string,
  workerId: string,
  jobId?: string
): Promise<boolean> {
  if (useLiveSupabase() && supabase) {
    const { data: existing } = await supabase
      .from('shortlisted_workers')
      .select('id')
      .eq('customer_id', customerId)
      .eq('worker_id', workerId)
      .maybeSingle();
    if (existing) {
      await supabase.from('shortlisted_workers').delete().eq('id', existing.id);
      return false;
    }
    await supabase.from('shortlisted_workers').insert({ customer_id: customerId, worker_id: workerId, job_id: jobId ?? null });
    return true;
  }

  const db = loadDemoDb();
  const existingIdx = db.shortlisted.findIndex(
    (s) => s.customerId === customerId && s.workerId === workerId
  );
  if (existingIdx !== -1) {
    db.shortlisted.splice(existingIdx, 1);
    saveDemoDb(db);
    return false;
  }

  db.shortlisted.unshift({
    id: generateId('sl'),
    customerId,
    workerId,
    jobId,
    createdAt: new Date().toISOString(),
  });
  const worker = db.workers.find((w) => w.id === workerId);
  if (worker) {
    db.notifications.unshift({
      id: generateId('notif'),
      userId: worker.userId,
      type: 'shortlisted',
      title: 'You were Shortlisted!',
      message: 'A customer shortlisted your profile for an upcoming opportunity.',
      link: '/dashboard/worker',
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }
  saveDemoDb(db);
  return true;
}

export async function fetchShortlistedForCustomer(customerId: string): Promise<ShortlistedWorker[]> {
  if (useLiveSupabase() && supabase) {
    const { data } = await supabase.from('shortlisted_workers').select('*').eq('customer_id', customerId);
    return (data ?? []).map((s) => ({
      id: s.id,
      customerId: s.customer_id,
      workerId: s.worker_id,
      jobId: s.job_id ?? undefined,
      notes: s.notes ?? '',
      createdAt: s.created_at,
    }));
  }
  return loadDemoDb().shortlisted.filter((s) => s.customerId === customerId);
}

export async function confirmJobCompletion(params: {
  applicationId: string;
  jobId: string;
  workerId: string;
  customerId: string;
  customerName: string;
  jobTitle: string;
  agreedAmount: number;
  completionNotes: string;
}): Promise<CompletedJob> {
  if (useLiveSupabase() && supabase) {
    await supabase.from('job_applications').update({ status: 'completed' }).eq('id', params.applicationId);
    await supabase.from('jobs').update({ status: 'completed' }).eq('id', params.jobId);
    const { data, error } = await supabase
      .from('completed_jobs')
      .insert({
        job_id: params.jobId,
        worker_id: params.workerId,
        customer_id: params.customerId,
        agreed_amount: params.agreedAmount,
        completion_notes: sanitizeText(params.completionNotes),
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Could not record completion');
    return {
      id: data.id,
      jobId: data.job_id,
      jobTitle: params.jobTitle,
      workerId: data.worker_id,
      customerId: data.customer_id,
      customerName: params.customerName,
      agreedAmount: data.agreed_amount,
      completionNotes: data.completion_notes,
      completedAt: data.completed_at,
    };
  }

  const db = loadDemoDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (app) app.status = 'completed';
  const job = db.jobs.find((j) => j.id === params.jobId);
  if (job) job.status = 'completed';

  const completed: CompletedJob = {
    id: generateId('cj'),
    jobId: params.jobId,
    jobTitle: params.jobTitle,
    workerId: params.workerId,
    customerId: params.customerId,
    customerName: params.customerName,
    agreedAmount: params.agreedAmount,
    completionNotes: sanitizeText(params.completionNotes),
    completedAt: new Date().toISOString(),
  };
  db.completedJobs.unshift(completed);

  const worker = db.workers.find((w) => w.id === params.workerId);
  if (worker) {
    db.notifications.unshift({
      id: generateId('notif'),
      userId: worker.userId,
      type: 'job_completed',
      title: 'Job Marked Completed',
      message: `${params.customerName} confirmed completion of "${params.jobTitle}".`,
      link: '/dashboard/worker',
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }
  saveDemoDb(db);
  return completed;
}

export async function fetchCompletedJobsForCustomer(customerId: string): Promise<CompletedJob[]> {
  if (useLiveSupabase() && supabase) {
    const { data } = await supabase
      .from('completed_jobs')
      .select('*, jobs(title)')
      .eq('customer_id', customerId)
      .order('completed_at', { ascending: false });
    return (data ?? []).map((c) => ({
      id: c.id,
      jobId: c.job_id,
      jobTitle: c.jobs?.title ?? 'Completed Job',
      workerId: c.worker_id,
      customerId: c.customer_id,
      customerName: '',
      agreedAmount: c.agreed_amount ?? 0,
      completionNotes: c.completion_notes ?? '',
      completedAt: c.completed_at,
    }));
  }
  return loadDemoDb().completedJobs.filter((c) => c.customerId === customerId);
}

export async function fetchReviews(): Promise<Review[]> {
  if (useLiveSupabase() && supabase) {
    const { data } = await supabase.from('reviews').select('*, profiles(full_name)');
    return (data ?? []).map((r) => ({
      id: r.id,
      completedJobId: r.completed_job_id,
      workerId: r.worker_id,
      reviewerId: r.reviewer_id,
      reviewerName: r.profiles?.full_name ?? 'Customer',
      rating: r.rating,
      comment: r.comment,
      createdAt: r.created_at,
    }));
  }
  return loadDemoDb().reviews;
}

export async function submitReview(params: {
  completedJobId: string;
  workerId: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  comment: string;
}): Promise<Review> {
  if (useLiveSupabase() && supabase) {
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        completed_job_id: params.completedJobId,
        worker_id: params.workerId,
        reviewer_id: params.reviewerId,
        rating: params.rating,
        comment: sanitizeText(params.comment),
      })
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') throw new Error('You have already reviewed this completed job.');
      throw new Error(error.message);
    }
    return {
      ...params,
      id: data.id,
      createdAt: data.created_at,
    };
  }

  const db = loadDemoDb();
  const cj = db.completedJobs.find(
    (c) => c.id === params.completedJobId && c.customerId === params.reviewerId && c.workerId === params.workerId
  );
  if (!cj) throw new Error('Reviews can only be submitted for your own completed jobs.');
  if (db.reviews.some((r) => r.completedJobId === params.completedJobId && r.reviewerId === params.reviewerId)) {
    throw new Error('You have already submitted a review for this completed job.');
  }

  const review: Review = {
    id: generateId('rev'),
    completedJobId: params.completedJobId,
    workerId: params.workerId,
    reviewerId: params.reviewerId,
    reviewerName: params.reviewerName,
    rating: Math.min(5, Math.max(1, params.rating)),
    comment: sanitizeText(params.comment),
    createdAt: new Date().toISOString(),
  };
  db.reviews.unshift(review);

  // Recompute worker rating
  const workerReviews = db.reviews.filter((r) => r.workerId === params.workerId);
  const worker = db.workers.find((w) => w.id === params.workerId);
  if (worker) {
    worker.reviewCount = workerReviews.length;
    worker.ratingAvg = Number(
      (workerReviews.reduce((acc, r) => acc + r.rating, 0) / workerReviews.length).toFixed(2)
    );
    db.notifications.unshift({
      id: generateId('notif'),
      userId: worker.userId,
      type: 'review_received',
      title: 'New Customer Review Received',
      message: `${params.reviewerName} left a ${review.rating}-star review on "${cj.jobTitle}".`,
      link: '/dashboard/worker',
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }
  saveDemoDb(db);
  return review;
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================
export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  if (useLiveSupabase() && supabase) {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);
    return (data ?? []).map((n) => ({
      id: n.id,
      userId: n.user_id,
      type: n.type,
      title: n.title,
      message: n.message,
      link: n.link ?? '',
      isRead: n.is_read,
      createdAt: n.created_at,
    }));
  }
  return loadDemoDb().notifications.filter((n) => n.userId === userId);
}

export async function markNotificationRead(notificationId: string, userId: string): Promise<void> {
  if (useLiveSupabase() && supabase) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', notificationId).eq('user_id', userId);
    return;
  }
  const db = loadDemoDb();
  const n = db.notifications.find((item) => item.id === notificationId && item.userId === userId);
  if (n) {
    n.isRead = true;
    saveDemoDb(db);
  }
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  if (useLiveSupabase() && supabase) {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
    return;
  }
  const db = loadDemoDb();
  for (const n of db.notifications) {
    if (n.userId === userId) n.isRead = true;
  }
  saveDemoDb(db);
}

// ============================================================================
// VERIFICATION & ADMIN GOVERNANCE
// ============================================================================
export async function submitVerificationRequest(params: {
  workerId: string;
  userId: string;
  workerName: string;
  workerCode: string;
  profession: string;
  documentType: VerificationRequest['documentType'];
  documentFile: File;
  notes: string;
}): Promise<VerificationRequest> {
  const docUrl = await uploadMediaFile('verification-docs', params.userId, params.documentFile);

  if (useLiveSupabase() && supabase) {
    const { data, error } = await supabase
      .from('verification_requests')
      .insert({
        worker_id: params.workerId,
        document_type: params.documentType,
        document_url: docUrl,
        notes: sanitizeText(params.notes),
        status: 'pending_review',
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Submission failed');
    return {
      id: data.id,
      workerId: params.workerId,
      workerName: params.workerName,
      workerCode: params.workerCode,
      profession: params.profession,
      documentType: params.documentType,
      documentUrl: docUrl,
      notes: params.notes,
      status: 'pending_review',
      submittedAt: data.submitted_at,
    };
  }

  const db = loadDemoDb();
  const req: VerificationRequest = {
    id: generateId('vr'),
    workerId: params.workerId,
    workerName: params.workerName,
    workerCode: params.workerCode,
    profession: params.profession,
    documentType: params.documentType,
    documentUrl: docUrl,
    notes: sanitizeText(params.notes),
    status: 'pending_review',
    submittedAt: new Date().toISOString(),
  };
  db.verificationRequests.unshift(req);
  const worker = db.workers.find((w) => w.id === params.workerId);
  if (worker) worker.verificationStatus = 'pending_review';
  db.activityLogs.unshift({
    id: generateId('log'),
    actorId: params.userId,
    actorName: params.workerName,
    action: `Submitted verification request (${params.documentType})`,
    entityType: 'verification_request',
    entityId: req.id,
    createdAt: new Date().toISOString(),
  });
  saveDemoDb(db);
  return req;
}

export async function fetchAdminDashboardData(actorRole: UserRole): Promise<{
  workers: WorkerProfile[];
  customers: CustomerProfile[];
  jobs: Job[];
  verifications: VerificationRequest[];
  reports: ContentReport[];
  logs: ActivityLog[];
}> {
  if (actorRole !== 'admin') {
    throw new Error('Unauthorized: Admin role required');
  }

  if (useLiveSupabase() && supabase) {
    const [workers, { data: custs }, jobs, { data: vrs }, { data: reps }, { data: logs }] = await Promise.all([
      fetchWorkers(),
      supabase.from('customer_profiles').select('*, profiles(full_name, email, phone)'),
      fetchJobs(),
      supabase.from('verification_requests').select('*, worker_profiles(worker_code, profession, profiles(full_name))').order('submitted_at', { ascending: false }),
      supabase.from('content_reports').select('*').order('created_at', { ascending: false }),
      supabase.from('activity_logs').select('*, profiles(full_name)').order('created_at', { ascending: false }).limit(50),
    ]);

    return {
      workers,
      customers: (custs ?? []).map((c) => ({
        id: c.id,
        userId: c.user_id,
        fullName: c.profiles?.full_name ?? 'Customer',
        email: c.profiles?.email ?? '',
        phone: c.profiles?.phone ?? '',
        accountType: c.account_type,
        companyName: c.company_name ?? '',
        city: c.city,
        state: c.state,
        address: c.address ?? '',
        createdAt: c.created_at,
      })),
      jobs,
      verifications: (vrs ?? []).map((v) => ({
        id: v.id,
        workerId: v.worker_id,
        workerName: v.worker_profiles?.profiles?.full_name ?? 'Worker',
        workerCode: v.worker_profiles?.worker_code ?? '',
        profession: v.worker_profiles?.profession ?? '',
        documentType: v.document_type,
        documentUrl: v.document_url,
        notes: v.notes ?? '',
        status: v.status,
        reviewerNotes: v.reviewer_notes ?? '',
        submittedAt: v.submitted_at,
        reviewedAt: v.reviewed_at ?? undefined,
      })),
      reports: (reps ?? []).map((r) => ({
        id: r.id,
        reporterId: r.reporter_id,
        targetType: r.target_type,
        targetId: r.target_id,
        targetLabel: r.target_id,
        reason: r.reason,
        status: r.status,
        resolutionNotes: r.resolution_notes ?? '',
        createdAt: r.created_at,
      })),
      logs: (logs ?? []).map((l) => ({
        id: l.id,
        actorId: l.actor_id,
        actorName: l.profiles?.full_name ?? 'User',
        action: l.action,
        entityType: l.entity_type,
        entityId: l.entity_id ?? '',
        createdAt: l.created_at,
      })),
    };
  }

  const db = loadDemoDb();
  return {
    workers: db.workers,
    customers: db.customers,
    jobs: db.jobs,
    verifications: db.verificationRequests,
    reports: db.reports,
    logs: db.activityLogs,
  };
}

export async function reviewVerificationAsAdmin(params: {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  requestId: string;
  decision: 'verified' | 'rejected';
  reviewerNotes: string;
}): Promise<void> {
  if (params.actorRole !== 'admin') {
    throw new Error('Forbidden: Only administrators can approve or reject verification.');
  }

  if (useLiveSupabase() && supabase) {
    const { error } = await supabase.functions.invoke('admin-actions', {
      body: {
        action: 'review_verification',
        requestId: params.requestId,
        decision: params.decision,
        reviewerNotes: params.reviewerNotes,
      },
    });
    if (error) throw new Error(error.message);
    return;
  }

  const db = loadDemoDb();
  const vr = db.verificationRequests.find((v) => v.id === params.requestId);
  if (!vr) throw new Error('Verification request not found');

  vr.status = params.decision;
  vr.reviewerNotes = sanitizeText(params.reviewerNotes);
  vr.reviewedAt = new Date().toISOString();

  const worker = db.workers.find((w) => w.id === vr.workerId);
  if (worker) {
    worker.verificationStatus = params.decision;
    db.notifications.unshift({
      id: generateId('notif'),
      userId: worker.userId,
      type: 'verification_update',
      title: params.decision === 'verified' ? 'Identity Verification Approved' : 'Verification Update',
      message:
        params.decision === 'verified'
          ? 'Your worker profile is now verified on KAAM-SETU AI.'
          : `Your verification request was rejected. Note: ${params.reviewerNotes || 'Please resubmit clear documentation.'}`,
      link: '/dashboard/worker',
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }

  db.activityLogs.unshift({
    id: generateId('log'),
    actorId: params.actorId,
    actorName: params.actorName,
    action: `${params.decision === 'verified' ? 'Approved' : 'Rejected'} verification for ${vr.workerName}`,
    entityType: 'verification_request',
    entityId: vr.id,
    createdAt: new Date().toISOString(),
  });
  saveDemoDb(db);
}

export async function moderateReportAsAdmin(params: {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  reportId: string;
  status: 'resolved' | 'dismissed';
  resolutionNotes: string;
}): Promise<void> {
  if (params.actorRole !== 'admin') throw new Error('Forbidden');

  if (useLiveSupabase() && supabase) {
    const { error } = await supabase
      .from('content_reports')
      .update({
        status: params.status,
        resolution_notes: sanitizeText(params.resolutionNotes),
        resolved_by: params.actorId,
      })
      .eq('id', params.reportId);
    if (error) throw new Error(error.message);
    return;
  }

  const db = loadDemoDb();
  const rep = db.reports.find((r) => r.id === params.reportId);
  if (rep) {
    rep.status = params.status;
    rep.resolutionNotes = sanitizeText(params.resolutionNotes);
    db.activityLogs.unshift({
      id: generateId('log'),
      actorId: params.actorId,
      actorName: params.actorName,
      action: `Marked report ${params.status}: ${rep.targetLabel}`,
      entityType: 'content_report',
      entityId: rep.id,
      createdAt: new Date().toISOString(),
    });
    saveDemoDb(db);
  }
}

export async function adminCloseJob(actorRole: UserRole, jobId: string): Promise<void> {
  if (actorRole !== 'admin') throw new Error('Forbidden');
  if (useLiveSupabase() && supabase) {
    await supabase.from('jobs').update({ status: 'closed' }).eq('id', jobId);
    return;
  }
  const db = loadDemoDb();
  const job = db.jobs.find((j) => j.id === jobId);
  if (job) {
    job.status = 'closed';
    saveDemoDb(db);
  }
}

export async function submitContentReport(params: {
  reporterId: string;
  targetType: ContentReport['targetType'];
  targetId: string;
  targetLabel: string;
  reason: string;
}): Promise<void> {
  if (useLiveSupabase() && supabase) {
    const { error } = await supabase.from('content_reports').insert({
      reporter_id: params.reporterId,
      target_type: params.targetType,
      target_id: params.targetId,
      reason: sanitizeText(params.reason),
    });
    if (error) throw new Error(error.message);
    return;
  }

  const db = loadDemoDb();
  db.reports.unshift({
    id: generateId('rep'),
    reporterId: params.reporterId,
    targetType: params.targetType,
    targetId: params.targetId,
    targetLabel: params.targetLabel,
    reason: sanitizeText(params.reason),
    status: 'open',
    createdAt: new Date().toISOString(),
  });
  saveDemoDb(db);
}
