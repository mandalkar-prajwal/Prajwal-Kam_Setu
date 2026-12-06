-- ==============================================================================
-- KAAM-SETU AI — 002_rls_policies.sql
-- Strict Row Level Security (RLS) policies for all tables
-- ==============================================================================

-- Helper: Server-validated admin check
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_suspended = FALSE
  );
$$;

-- Helper: Resolve current user's worker_profile.id
CREATE OR REPLACE FUNCTION public.current_worker_profile_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.worker_profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shortlisted_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completed_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

-- 1. profiles
CREATE POLICY "profiles_public_read_non_suspended"
  ON public.profiles FOR SELECT
  USING (is_suspended = FALSE OR id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (
    (id = auth.uid() AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()))
    OR public.is_admin()
  );

-- 2. worker_profiles
CREATE POLICY "worker_profiles_public_read"
  ON public.worker_profiles FOR SELECT
  USING (TRUE);

CREATE POLICY "worker_profiles_insert_own"
  ON public.worker_profiles FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND verification_status = 'not_submitted'
  );

CREATE POLICY "worker_profiles_update_own"
  ON public.worker_profiles FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      user_id = auth.uid()
      -- Workers cannot self-approve verification_status
      AND verification_status = (SELECT wp.verification_status FROM public.worker_profiles wp WHERE wp.id = worker_profiles.id)
    )
  );

-- 3. customer_profiles
CREATE POLICY "customer_profiles_read_own_or_admin"
  ON public.customer_profiles FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "customer_profiles_insert_own"
  ON public.customer_profiles FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "customer_profiles_update_own"
  ON public.customer_profiles FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- 4. worker_skills
CREATE POLICY "worker_skills_public_read"
  ON public.worker_skills FOR SELECT
  USING (TRUE);

CREATE POLICY "worker_skills_manage_own"
  ON public.worker_skills FOR ALL
  USING (worker_id = public.current_worker_profile_id() OR public.is_admin())
  WITH CHECK (worker_id = public.current_worker_profile_id() OR public.is_admin());

-- 5. portfolio_projects
CREATE POLICY "portfolio_public_read"
  ON public.portfolio_projects FOR SELECT
  USING (TRUE);

CREATE POLICY "portfolio_manage_own"
  ON public.portfolio_projects FOR ALL
  USING (worker_id = public.current_worker_profile_id() OR public.is_admin())
  WITH CHECK (worker_id = public.current_worker_profile_id() OR public.is_admin());

-- 6. jobs
CREATE POLICY "jobs_public_read"
  ON public.jobs FOR SELECT
  USING (TRUE);

CREATE POLICY "jobs_insert_customer"
  ON public.jobs FOR INSERT
  WITH CHECK (
    customer_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('customer', 'admin'))
  );

CREATE POLICY "jobs_update_own"
  ON public.jobs FOR UPDATE
  USING (customer_id = auth.uid() OR public.is_admin())
  WITH CHECK (customer_id = auth.uid() OR public.is_admin());

CREATE POLICY "jobs_delete_own"
  ON public.jobs FOR DELETE
  USING (customer_id = auth.uid() OR public.is_admin());

-- 7. job_applications
CREATE POLICY "job_apps_read_participants"
  ON public.job_applications FOR SELECT
  USING (
    worker_id = public.current_worker_profile_id()
    OR EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.customer_id = auth.uid())
    OR public.is_admin()
  );

CREATE POLICY "job_apps_insert_worker"
  ON public.job_applications FOR INSERT
  WITH CHECK (
    worker_id = public.current_worker_profile_id()
    AND status = 'pending'
    AND EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.status = 'open')
  );

CREATE POLICY "job_apps_update_customer_or_worker"
  ON public.job_applications FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.customer_id = auth.uid())
    OR worker_id = public.current_worker_profile_id()
    OR public.is_admin()
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.customer_id = auth.uid())
    OR public.is_admin()
    OR (worker_id = public.current_worker_profile_id() AND status = 'pending')
  );

-- 8. shortlisted_workers
CREATE POLICY "shortlisted_manage_own"
  ON public.shortlisted_workers FOR ALL
  USING (customer_id = auth.uid() OR public.is_admin())
  WITH CHECK (customer_id = auth.uid() OR public.is_admin());

-- 9. completed_jobs
CREATE POLICY "completed_jobs_public_read"
  ON public.completed_jobs FOR SELECT
  USING (TRUE);

CREATE POLICY "completed_jobs_insert_customer"
  ON public.completed_jobs FOR INSERT
  WITH CHECK (
    customer_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.customer_id = auth.uid())
  );

-- 10. reviews (only customer from completed_job can review that worker once)
CREATE POLICY "reviews_public_read"
  ON public.reviews FOR SELECT
  USING (TRUE);

CREATE POLICY "reviews_insert_verified_hirer"
  ON public.reviews FOR INSERT
  WITH CHECK (
    reviewer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.completed_jobs cj
      WHERE cj.id = completed_job_id
        AND cj.customer_id = auth.uid()
        AND cj.worker_id = reviews.worker_id
    )
  );

-- 11. notifications
CREATE POLICY "notifications_read_own"
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "notifications_update_own"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "notifications_insert_authenticated"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- 12. verification_requests
CREATE POLICY "verification_read_own_or_admin"
  ON public.verification_requests FOR SELECT
  USING (worker_id = public.current_worker_profile_id() OR public.is_admin());

CREATE POLICY "verification_insert_own_worker"
  ON public.verification_requests FOR INSERT
  WITH CHECK (
    worker_id = public.current_worker_profile_id()
    AND status = 'pending_review'
  );

CREATE POLICY "verification_admin_update"
  ON public.verification_requests FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 13. saved_workers
CREATE POLICY "saved_workers_manage_own"
  ON public.saved_workers FOR ALL
  USING (customer_id = auth.uid() OR public.is_admin())
  WITH CHECK (customer_id = auth.uid() OR public.is_admin());

-- 14. activity_logs
CREATE POLICY "activity_logs_admin_read"
  ON public.activity_logs FOR SELECT
  USING (public.is_admin() OR actor_id = auth.uid());

CREATE POLICY "activity_logs_insert_auth"
  ON public.activity_logs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- 15. content_reports
CREATE POLICY "reports_insert_auth"
  ON public.content_reports FOR INSERT
  WITH CHECK (reporter_id = auth.uid());

CREATE POLICY "reports_read_own_or_admin"
  ON public.content_reports FOR SELECT
  USING (reporter_id = auth.uid() OR public.is_admin());

CREATE POLICY "reports_admin_update"
  ON public.content_reports FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
