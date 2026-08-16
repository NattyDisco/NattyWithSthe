-- ============================================================
-- SUPABASE STORAGE BUCKET FOR LEAVE DOCUMENTS
-- Run this in the Supabase SQL Editor if you want storage
-- policies in one place. The bucket itself must be created
-- in the Supabase Dashboard or via CLI.
-- ============================================================

-- Storage policies reference the bucket name "leave-documents"
CREATE POLICY "Employees can upload own leave documents"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'leave-documents'
  AND auth.uid() = (SELECT user_id FROM public.employees WHERE id = (storage.objects.name::text)::uuid LIMIT 1)
);

CREATE POLICY "Employees can view own leave documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'leave-documents'
  AND auth.uid() = (SELECT user_id FROM public.employees WHERE id = (storage.objects.name::text)::uuid LIMIT 1)
);

CREATE POLICY "Admins can manage leave documents"
ON storage.objects FOR ALL TO authenticated
USING (
  bucket_id = 'leave-documents'
  AND public.can_write_company((SELECT company_id FROM public.employees WHERE id = (storage.objects.name::text)::uuid LIMIT 1))
);
