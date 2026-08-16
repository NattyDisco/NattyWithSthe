-- ============================================================
-- FIX leave_requests columns and leave_audit_logs schema
-- ============================================================

-- Add missing columns to leave_requests
ALTER TABLE public.leave_requests
  ADD COLUMN IF NOT EXISTS working_days integer,
  ADD COLUMN IF NOT EXISTS calendar_days integer,
  ADD COLUMN IF NOT EXISTS department text,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS comment text;

-- Fix leave_audit_logs: remove entity column if it exists (not in original schema)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leave_audit_logs' AND column_name = 'entity') THEN
    ALTER TABLE public.leave_audit_logs DROP COLUMN entity;
  END IF;
END $$;

-- Add indexes for new columns
CREATE INDEX IF NOT EXISTS idx_leave_requests_reviewed_by ON public.leave_requests(reviewed_by);
CREATE INDEX IF NOT EXISTS idx_leave_requests_department ON public.leave_requests(department);
