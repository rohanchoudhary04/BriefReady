-- ============================================================================
-- BriefReady Initial Supabase PostgreSQL Schema & Row Level Security Migration
-- Migration: 202612120001_initial_briefready_schema.sql
-- Safe, non-destructive initial migration aligned with BriefReady client models.
-- ============================================================================

BEGIN;

-- Ensure pgcrypto is available for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Shared Trigger Function: Maintain updated_at timestamps automatically
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles
--    Linked 1:1 with Supabase Auth users (auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  avatar_initials text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision a profile row when a new Supabase Auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_display_name text;
BEGIN
  v_display_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
    split_part(COALESCE(NEW.email, ''), '@', 1),
    'BriefReady User'
  );

  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, v_display_name)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- 2. projects
--    Core project entity (client message, category, status, overview fields)
--    Owned strictly by an authenticated Supabase user (guest demo stays local)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_project_key text,
  project_name text NOT NULL,
  raw_client_message text,
  optional_project_name text,
  category text NOT NULL CHECK (
    category IN (
      'Web Application',
      'Mobile Application',
      'AI / Machine Learning',
      'E-commerce',
      'SaaS Platform',
      'Other'
    )
  ),
  timeline text NOT NULL DEFAULT 'Not decided' CHECK (
    timeline IN (
      'Less than 1 month',
      '1–3 months',
      '3–6 months',
      'More than 6 months',
      'Not decided'
    )
  ),
  status text NOT NULL DEFAULT 'Needs Clarification' CHECK (
    status IN ('Completed', 'In Progress', 'Needs Clarification')
  ),
  description text NOT NULL DEFAULT '',
  target_audience text NOT NULL DEFAULT '',
  main_objectives text NOT NULL DEFAULT '',
  expected_features jsonb NOT NULL DEFAULT '[]'::jsonb,
  additional_info text NOT NULL DEFAULT '',
  is_sample_demo boolean NOT NULL DEFAULT false,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT projects_id_user_id_key UNIQUE (id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_projects_user_updated
  ON public.projects (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_projects_user_status
  ON public.projects (user_id, status);

CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_user_client_key
  ON public.projects (user_id, client_project_key)
  WHERE client_project_key IS NOT NULL;

CREATE OR REPLACE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. analyses
--    Stores AI client message extraction & requirement completeness analysis
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  completeness_score integer NOT NULL DEFAULT 0 CHECK (
    completeness_score >= 0 AND completeness_score <= 100
  ),
  category_breakdown jsonb NOT NULL DEFAULT '[]'::jsonb,
  extracted_requirements jsonb NOT NULL DEFAULT '{}'::jsonb,
  confirmed_requirements jsonb NOT NULL DEFAULT '[]'::jsonb,
  inferred_information jsonb NOT NULL DEFAULT '[]'::jsonb,
  unclear_requirements jsonb NOT NULL DEFAULT '[]'::jsonb,
  missing_information jsonb NOT NULL DEFAULT '[]'::jsonb,
  potential_risks jsonb NOT NULL DEFAULT '[]'::jsonb,
  important_assumptions jsonb NOT NULL DEFAULT '[]'::jsonb,
  description_suggestions jsonb NOT NULL DEFAULT '[]'::jsonb,
  engine_label text NOT NULL DEFAULT 'Demo Rule-Based Engine' CHECK (
    engine_label IN ('Gemini AI', 'Demo Rule-Based Engine')
  ),
  ai_mode text CHECK (ai_mode IN ('gemini', 'fallback')),
  ai_model text,
  fallback_reason text,
  analyzed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT analyses_project_owner_fkey
    FOREIGN KEY (project_id, user_id)
    REFERENCES public.projects (id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_analyses_user_id
  ON public.analyses (user_id);

CREATE OR REPLACE TRIGGER trg_analyses_updated_at
  BEFORE UPDATE ON public.analyses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. clarification_questions
--    Dynamic clarification questions linked to a project
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clarification_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  user_id uuid NOT NULL,
  client_question_key text,
  sort_order integer NOT NULL DEFAULT 0,
  question_text text NOT NULL,
  why_it_matters text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (
    category IN (
      'User & Audience',
      'Core Features',
      'Authentication & Security',
      'Integrations',
      'Design & Experience',
      'Performance & Deployment'
    )
  ),
  priority text NOT NULL DEFAULT 'Medium' CHECK (
    priority IN ('High', 'Medium', 'Low')
  ),
  answer_type text NOT NULL CHECK (
    answer_type IN (
      'multiple_choice',
      'single_select',
      'multiple_select',
      'text',
      'yes_no'
    )
  ),
  options jsonb,
  is_required boolean NOT NULL DEFAULT false,
  allow_custom_answer boolean NOT NULL DEFAULT true,
  placeholder text,
  source_tag text NOT NULL DEFAULT '',
  engine_label text NOT NULL DEFAULT 'Demo Rule-Based Engine' CHECK (
    engine_label IN ('Gemini AI', 'Demo Rule-Based Engine')
  ),
  ai_mode text CHECK (ai_mode IN ('gemini', 'fallback')),
  ai_model text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT clarification_questions_project_owner_fkey
    FOREIGN KEY (project_id, user_id)
    REFERENCES public.projects (id, user_id)
    ON DELETE CASCADE,
  CONSTRAINT clarification_questions_id_project_user_key
    UNIQUE (id, project_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_clarification_questions_project_order
  ON public.clarification_questions (project_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_clarification_questions_user_id
  ON public.clarification_questions (user_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_clarification_questions_client_key
  ON public.clarification_questions (project_id, client_question_key)
  WHERE client_question_key IS NOT NULL;

CREATE OR REPLACE TRIGGER trg_clarification_questions_updated_at
  BEFORE UPDATE ON public.clarification_questions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. clarification_answers
--    User responses to clarification questions (1 answer record per question)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clarification_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL UNIQUE,
  project_id uuid NOT NULL,
  user_id uuid NOT NULL,
  selected_values jsonb NOT NULL DEFAULT '[]'::jsonb,
  custom_text text NOT NULL DEFAULT '',
  answer_value jsonb NOT NULL DEFAULT '{}'::jsonb,
  answer_status text NOT NULL DEFAULT 'unanswered' CHECK (
    answer_status IN ('answered', 'skipped', 'unanswered')
  ),
  is_skipped boolean NOT NULL DEFAULT false,
  answered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT clarification_answers_project_owner_fkey
    FOREIGN KEY (project_id, user_id)
    REFERENCES public.projects (id, user_id)
    ON DELETE CASCADE,
  CONSTRAINT clarification_answers_question_project_owner_fkey
    FOREIGN KEY (question_id, project_id, user_id)
    REFERENCES public.clarification_questions (id, project_id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_clarification_answers_project_id
  ON public.clarification_answers (project_id);

CREATE INDEX IF NOT EXISTS idx_clarification_answers_user_id
  ON public.clarification_answers (user_id);

CREATE OR REPLACE TRIGGER trg_clarification_answers_updated_at
  BEFORE UPDATE ON public.clarification_answers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. project_briefs
--    Generated & user-editable structured project briefs + deliverables checklist
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_briefs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  generator_label text NOT NULL DEFAULT 'Demo Rule-Based Engine' CHECK (
    generator_label IN ('Gemini AI', 'Demo Rule-Based Engine')
  ),
  ai_mode text CHECK (ai_mode IN ('gemini', 'fallback')),
  ai_model text,
  fallback_reason text,
  overview jsonb NOT NULL DEFAULT '{}'::jsonb,
  in_scope jsonb NOT NULL DEFAULT '[]'::jsonb,
  out_of_scope jsonb NOT NULL DEFAULT '[]'::jsonb,
  functional_requirements jsonb NOT NULL DEFAULT '[]'::jsonb,
  non_functional_requirements jsonb NOT NULL DEFAULT '[]'::jsonb,
  user_roles jsonb NOT NULL DEFAULT '{}'::jsonb,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  technical_requirements jsonb NOT NULL DEFAULT '[]'::jsonb,
  timeline_section jsonb NOT NULL DEFAULT '{}'::jsonb,
  risks_and_open_questions jsonb NOT NULL DEFAULT '{}'::jsonb,
  deliverables jsonb NOT NULL DEFAULT '[]'::jsonb,
  brief_content jsonb NOT NULL DEFAULT '{}'::jsonb,
  generated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_briefs_project_owner_fkey
    FOREIGN KEY (project_id, user_id)
    REFERENCES public.projects (id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_project_briefs_user_id
  ON public.project_briefs (user_id);

CREATE OR REPLACE TRIGGER trg_project_briefs_updated_at
  BEFORE UPDATE ON public.project_briefs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- Row Level Security (RLS)
-- Strictly isolate all tables to authenticated owners via auth.uid().
-- Anonymous (anon) callers have zero table access; Guest Demo uses localStorage.
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clarification_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clarification_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_briefs ENABLE ROW LEVEL SECURITY;

-- Prevent anonymous role from accessing any private project tables directly
REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.projects FROM anon;
REVOKE ALL ON TABLE public.analyses FROM anon;
REVOKE ALL ON TABLE public.clarification_questions FROM anon;
REVOKE ALL ON TABLE public.clarification_answers FROM anon;
REVOKE ALL ON TABLE public.project_briefs FROM anon;

GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.projects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.analyses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.clarification_questions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.clarification_answers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.project_briefs TO authenticated;

-- Helper block creates policies idempotently without destructive DROP statements
DO $$
BEGIN
  -- profiles policies
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_select_own'
  ) THEN
    CREATE POLICY profiles_select_own
      ON public.profiles FOR SELECT TO authenticated
      USING (auth.uid() = id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_insert_own'
  ) THEN
    CREATE POLICY profiles_insert_own
      ON public.profiles FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_update_own'
  ) THEN
    CREATE POLICY profiles_update_own
      ON public.profiles FOR UPDATE TO authenticated
      USING (auth.uid() = id)
      WITH CHECK (auth.uid() = id);
  END IF;

  -- projects policies
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_select_own'
  ) THEN
    CREATE POLICY projects_select_own
      ON public.projects FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_insert_own'
  ) THEN
    CREATE POLICY projects_insert_own
      ON public.projects FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_update_own'
  ) THEN
    CREATE POLICY projects_update_own
      ON public.projects FOR UPDATE TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_delete_own'
  ) THEN
    CREATE POLICY projects_delete_own
      ON public.projects FOR DELETE TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  -- analyses policies
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'analyses' AND policyname = 'analyses_select_own'
  ) THEN
    CREATE POLICY analyses_select_own
      ON public.analyses FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'analyses' AND policyname = 'analyses_insert_own'
  ) THEN
    CREATE POLICY analyses_insert_own
      ON public.analyses FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'analyses' AND policyname = 'analyses_update_own'
  ) THEN
    CREATE POLICY analyses_update_own
      ON public.analyses FOR UPDATE TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'analyses' AND policyname = 'analyses_delete_own'
  ) THEN
    CREATE POLICY analyses_delete_own
      ON public.analyses FOR DELETE TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  -- clarification_questions policies
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_questions' AND policyname = 'clarification_questions_select_own'
  ) THEN
    CREATE POLICY clarification_questions_select_own
      ON public.clarification_questions FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_questions' AND policyname = 'clarification_questions_insert_own'
  ) THEN
    CREATE POLICY clarification_questions_insert_own
      ON public.clarification_questions FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_questions' AND policyname = 'clarification_questions_update_own'
  ) THEN
    CREATE POLICY clarification_questions_update_own
      ON public.clarification_questions FOR UPDATE TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_questions' AND policyname = 'clarification_questions_delete_own'
  ) THEN
    CREATE POLICY clarification_questions_delete_own
      ON public.clarification_questions FOR DELETE TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  -- clarification_answers policies
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_answers' AND policyname = 'clarification_answers_select_own'
  ) THEN
    CREATE POLICY clarification_answers_select_own
      ON public.clarification_answers FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_answers' AND policyname = 'clarification_answers_insert_own'
  ) THEN
    CREATE POLICY clarification_answers_insert_own
      ON public.clarification_answers FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_answers' AND policyname = 'clarification_answers_update_own'
  ) THEN
    CREATE POLICY clarification_answers_update_own
      ON public.clarification_answers FOR UPDATE TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_answers' AND policyname = 'clarification_answers_delete_own'
  ) THEN
    CREATE POLICY clarification_answers_delete_own
      ON public.clarification_answers FOR DELETE TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  -- project_briefs policies
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'project_briefs' AND policyname = 'project_briefs_select_own'
  ) THEN
    CREATE POLICY project_briefs_select_own
      ON public.project_briefs FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'project_briefs' AND policyname = 'project_briefs_insert_own'
  ) THEN
    CREATE POLICY project_briefs_insert_own
      ON public.project_briefs FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'project_briefs' AND policyname = 'project_briefs_update_own'
  ) THEN
    CREATE POLICY project_briefs_update_own
      ON public.project_briefs FOR UPDATE TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'project_briefs' AND policyname = 'project_briefs_delete_own'
  ) THEN
    CREATE POLICY project_briefs_delete_own
      ON public.project_briefs FOR DELETE TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END
$$;

COMMIT;
