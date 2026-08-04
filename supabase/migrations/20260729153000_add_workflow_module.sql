CREATE TABLE IF NOT EXISTS public.workflow_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  request_category text NOT NULL DEFAULT 'general',
  approver_role text NOT NULL DEFAULT 'manager',
  sla_days integer NOT NULL DEFAULT 3 CHECK (sla_days >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.workflow_templates
  ADD CONSTRAINT fk_workflow_templates_company
  FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS public.workflow_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  template_id uuid NULL REFERENCES public.workflow_templates(id) ON DELETE SET NULL,
  title text NOT NULL,
  request_type text NOT NULL DEFAULT 'general',
  description text,
  requested_by_name text,
  requested_by_employee_id text,
  target_department text,
  assigned_role text,
  priority text NOT NULL DEFAULT 'medium',
  status text NOT NULL DEFAULT 'submitted',
  due_date date,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  approved_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT workflow_requests_priority_check CHECK (priority IN ('low', 'medium', 'high')),
  CONSTRAINT workflow_requests_status_check CHECK (status IN ('submitted', 'in_review', 'approved', 'rejected', 'cancelled'))
);

ALTER TABLE public.workflow_requests
  ADD CONSTRAINT fk_workflow_requests_company
  FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_workflow_templates_company ON public.workflow_templates(company_id, is_active);
CREATE INDEX IF NOT EXISTS idx_workflow_requests_company ON public.workflow_requests(company_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_workflow_requests_template ON public.workflow_requests(template_id);

ALTER TABLE public.workflow_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS read_policy ON public.workflow_templates;
DROP POLICY IF EXISTS write_policy ON public.workflow_templates;
DROP POLICY IF EXISTS read_policy ON public.workflow_requests;
DROP POLICY IF EXISTS write_policy ON public.workflow_requests;

CREATE POLICY read_policy ON public.workflow_templates
FOR SELECT TO authenticated
USING (public.can_access_company(company_id));

CREATE POLICY write_policy ON public.workflow_templates
FOR ALL TO authenticated
USING (public.can_write_company(company_id))
WITH CHECK (public.can_write_company(company_id));

CREATE POLICY read_policy ON public.workflow_requests
FOR SELECT TO authenticated
USING (public.can_access_company(company_id));

CREATE POLICY write_policy ON public.workflow_requests
FOR ALL TO authenticated
USING (public.can_write_company(company_id))
WITH CHECK (public.can_write_company(company_id));

CREATE TRIGGER update_workflow_templates_updated_at
  BEFORE UPDATE ON public.workflow_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_workflow_requests_updated_at
  BEFORE UPDATE ON public.workflow_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

GRANT ALL ON public.workflow_templates TO service_role;
GRANT ALL ON public.workflow_requests TO service_role;
