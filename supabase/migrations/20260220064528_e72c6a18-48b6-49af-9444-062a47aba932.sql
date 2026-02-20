
-- Fix security definer view - recreate as security invoker
CREATE OR REPLACE VIEW public.attendance_summary
WITH (security_invoker = true)
AS
SELECT
  a.user_id,
  a.employee_id,
  e.name AS employee_name,
  COUNT(*) FILTER (WHERE a.status = 'P') AS days_present,
  COUNT(*) FILTER (WHERE a.status = 'A') AS days_absent,
  COUNT(*) FILTER (WHERE a.status = 'L') AS days_leave,
  COUNT(*) FILTER (WHERE a.status = 'H') AS days_holiday,
  COUNT(*) FILTER (WHERE a.status = 'HD') AS days_half_day,
  COUNT(*) AS total_records,
  MIN(a.date) AS first_record,
  MAX(a.date) AS last_record
FROM public.attendance a
JOIN public.employees e ON e.id = a.employee_id
GROUP BY a.user_id, a.employee_id, e.name;
