-- ============================================================================
-- BriefReady Migration: Shareable Client Clarification Portal
-- Migration: 202612180001_clarification_share_portal.sql
--
-- Security design:
-- - Stores ONLY SHA-256 token_hash (never raw access tokens).
-- - Keeps private project tables locked behind RLS (anon has zero table access).
-- - Exposes ONLY two parameterized SECURITY DEFINER RPC functions that accept
--   p_token_hash, enforce expiration + revocation, scope strictly to one
--   project_id, never return private project internals or token_hash, and
--   validate all submitted question IDs against that single project.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. clarification_share_links
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clarification_share_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  user_id uuid NOT NULL,
  token_hash text NOT NULL UNIQUE,
  token_hint text NOT NULL DEFAULT '',
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  last_accessed_at timestamptz,
  submitted_at timestamptz,
  submission_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT clarification_share_links_project_owner_fkey
    FOREIGN KEY (project_id, user_id)
    REFERENCES public.projects (id, user_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_share_links_project_user
  ON public.clarification_share_links (project_id, user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_share_links_expires_at
  ON public.clarification_share_links (expires_at);

CREATE OR REPLACE TRIGGER trg_clarification_share_links_updated_at
  BEFORE UPDATE ON public.clarification_share_links
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Row Level Security on clarification_share_links
-- ----------------------------------------------------------------------------
ALTER TABLE public.clarification_share_links ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.clarification_share_links FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.clarification_share_links TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_share_links' AND policyname = 'share_links_select_own'
  ) THEN
    CREATE POLICY share_links_select_own
      ON public.clarification_share_links FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_share_links' AND policyname = 'share_links_insert_own'
  ) THEN
    CREATE POLICY share_links_insert_own
      ON public.clarification_share_links FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_share_links' AND policyname = 'share_links_update_own'
  ) THEN
    CREATE POLICY share_links_update_own
      ON public.clarification_share_links FOR UPDATE TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clarification_share_links' AND policyname = 'share_links_delete_own'
  ) THEN
    CREATE POLICY share_links_delete_own
      ON public.clarification_share_links FOR DELETE TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END
$$;

-- ----------------------------------------------------------------------------
-- 3. Public Portal RPC: Fetch minimal project context + questions by token hash
--    NEVER accepts arbitrary project_id; NEVER returns token_hash or private fields.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_shared_clarification_portal(p_token_hash text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_link public.clarification_share_links%ROWTYPE;
  v_project public.projects%ROWTYPE;
  v_questions jsonb;
  v_answers jsonb;
BEGIN
  IF p_token_hash IS NULL OR length(trim(p_token_hash)) < 32 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_TOKEN_INVALID');
  END IF;

  SELECT *
  INTO v_link
  FROM public.clarification_share_links
  WHERE token_hash = trim(p_token_hash)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_TOKEN_INVALID');
  END IF;

  IF v_link.revoked_at IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_TOKEN_REVOKED');
  END IF;

  IF v_link.expires_at <= now() THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_TOKEN_EXPIRED');
  END IF;

  SELECT *
  INTO v_project
  FROM public.projects
  WHERE id = v_link.project_id
    AND user_id = v_link.user_id
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_TOKEN_INVALID');
  END IF;

  UPDATE public.clarification_share_links
  SET last_accessed_at = now()
  WHERE id = v_link.id;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'projectId', q.project_id,
        'category', q.category,
        'title', q.question_text,
        'whyItMatters', q.why_it_matters,
        'priority', q.priority,
        'required', q.is_required,
        'answerType', q.answer_type,
        'options', q.options,
        'allowCustomAnswer', q.allow_custom_answer,
        'placeholder', q.placeholder,
        'sourceTag', q.source_tag
      )
      ORDER BY q.sort_order ASC
    ),
    '[]'::jsonb
  )
  INTO v_questions
  FROM public.clarification_questions q
  WHERE q.project_id = v_link.project_id
    AND q.user_id = v_link.user_id;

  SELECT COALESCE(
    jsonb_object_agg(
      a.question_id::text,
      jsonb_build_object(
        'questionId', a.question_id,
        'selectedValues', a.selected_values,
        'customText', a.custom_text,
        'skipped', a.is_skipped,
        'updatedAt', COALESCE(a.answered_at, a.updated_at)
      )
    ),
    '{}'::jsonb
  )
  INTO v_answers
  FROM public.clarification_answers a
  WHERE a.project_id = v_link.project_id
    AND a.user_id = v_link.user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'portal', jsonb_build_object(
      'projectName', v_project.project_name,
      'category', v_project.category,
      'timeline', v_project.timeline,
      'expiresAt', v_link.expires_at,
      'submittedAt', v_link.submitted_at,
      'questions', v_questions,
      'answers', v_answers
    )
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Public Portal RPC: Validate & persist client answers strictly for token's project
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_shared_clarification_answers(
  p_token_hash text,
  p_answers jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_link public.clarification_share_links%ROWTYPE;
  v_item jsonb;
  v_question_id uuid;
  v_question public.clarification_questions%ROWTYPE;
  v_selected jsonb;
  v_custom text;
  v_skipped boolean;
  v_status text;
  v_now timestamptz := now();
  v_saved_count integer := 0;
  v_missing_required integer := 0;
BEGIN
  IF p_token_hash IS NULL OR length(trim(p_token_hash)) < 32 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_TOKEN_INVALID');
  END IF;

  IF p_answers IS NULL OR jsonb_typeof(p_answers) <> 'array' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_INVALID_SUBMISSION');
  END IF;

  SELECT *
  INTO v_link
  FROM public.clarification_share_links
  WHERE token_hash = trim(p_token_hash)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_TOKEN_INVALID');
  END IF;

  IF v_link.revoked_at IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_TOKEN_REVOKED');
  END IF;

  IF v_link.expires_at <= v_now THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_TOKEN_EXPIRED');
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_answers)
  LOOP
    BEGIN
      v_question_id := (v_item ->> 'questionId')::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
      RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_INVALID_QUESTION');
    END;

    -- Strictly ensure this question belongs to this single token's project + owner
    SELECT *
    INTO v_question
    FROM public.clarification_questions
    WHERE id = v_question_id
      AND project_id = v_link.project_id
      AND user_id = v_link.user_id
    LIMIT 1;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_INVALID_QUESTION');
    END IF;

    v_selected := COALESCE(v_item -> 'selectedValues', '[]'::jsonb);
    IF jsonb_typeof(v_selected) <> 'array' THEN
      v_selected := '[]'::jsonb;
    END IF;

    v_custom := COALESCE(v_item ->> 'customText', '');
    v_skipped := COALESCE((v_item ->> 'skipped')::boolean, false);

    IF v_question.is_required AND v_skipped THEN
      RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_REQUIRED_MISSING');
    END IF;

    IF v_skipped THEN
      v_status := 'skipped';
    ELSIF jsonb_array_length(v_selected) > 0 OR length(trim(v_custom)) > 0 THEN
      v_status := 'answered';
    ELSE
      v_status := 'unanswered';
    END IF;

    INSERT INTO public.clarification_answers (
      question_id,
      project_id,
      user_id,
      selected_values,
      custom_text,
      answer_value,
      answer_status,
      is_skipped,
      answered_at
    )
    VALUES (
      v_question_id,
      v_link.project_id,
      v_link.user_id,
      v_selected,
      v_custom,
      jsonb_build_object('selectedValues', v_selected, 'customText', v_custom),
      v_status,
      v_skipped,
      v_now
    )
    ON CONFLICT (question_id) DO UPDATE SET
      selected_values = EXCLUDED.selected_values,
      custom_text = EXCLUDED.custom_text,
      answer_value = EXCLUDED.answer_value,
      answer_status = EXCLUDED.answer_status,
      is_skipped = EXCLUDED.is_skipped,
      answered_at = EXCLUDED.answered_at,
      updated_at = v_now;

    v_saved_count := v_saved_count + 1;
  END LOOP;

  -- Verify no required questions remain unanswered after upsert
  SELECT count(*)
  INTO v_missing_required
  FROM public.clarification_questions q
  LEFT JOIN public.clarification_answers a
    ON a.question_id = q.id
   AND a.project_id = v_link.project_id
   AND a.user_id = v_link.user_id
  WHERE q.project_id = v_link.project_id
    AND q.user_id = v_link.user_id
    AND q.is_required = true
    AND (
      a.id IS NULL
      OR a.is_skipped = true
      OR a.answer_status <> 'answered'
    );

  IF v_missing_required > 0 THEN
    RAISE EXCEPTION 'PORTAL_REQUIRED_MISSING';
  END IF;

  UPDATE public.clarification_share_links
  SET
    submitted_at = v_now,
    submission_count = submission_count + 1,
    last_accessed_at = v_now
  WHERE id = v_link.id;

  UPDATE public.projects
  SET status = CASE WHEN status = 'Needs Clarification' THEN 'In Progress' ELSE status END
  WHERE id = v_link.project_id
    AND user_id = v_link.user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'submittedAt', v_now,
    'savedCount', v_saved_count
  );
EXCEPTION
  WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM = 'PORTAL_REQUIRED_MISSING' THEN
      RETURN jsonb_build_object('ok', false, 'code', 'PORTAL_REQUIRED_MISSING');
    END IF;
    RAISE;
END;
$$;

REVOKE ALL ON FUNCTION public.get_shared_clarification_portal(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_shared_clarification_answers(text, jsonb) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_shared_clarification_portal(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_shared_clarification_answers(text, jsonb) TO anon, authenticated;

COMMIT;
