-- Add unique index to prevent duplicate holidays per company/date/name
CREATE UNIQUE INDEX IF NOT EXISTS idx_public_holidays_company_holiday_date_holiday_name
  ON public.public_holidays(company_id, holiday_date, holiday_name);

-- Seed 2026 Lesotho public holidays (idempotent)
CREATE OR REPLACE FUNCTION public.seed_2026_lesotho_holidays(p_company_id uuid)
RETURNS void AS $$
BEGIN
  INSERT INTO public.public_holidays
    (company_id, country, holiday_name, holiday_date, year, is_recurring, is_working_day, holiday_type, description, is_active)
  VALUES
    (p_company_id, 'LS', 'New Year''s Day', '2026-01-01', 2026, true, false, 'public', 'Official 2026 Lesotho public holiday', true),
    (p_company_id, 'LS', 'Moshoeshoe I Day', '2026-03-11', 2026, true, false, 'national', 'Official 2026 Lesotho public holiday', true),
    (p_company_id, 'LS', 'Good Friday', '2026-04-03', 2026, false, false, 'religious', 'Official 2026 Lesotho public holiday', true),
    (p_company_id, 'LS', 'Easter Monday', '2026-04-06', 2026, false, false, 'religious', 'Official 2026 Lesotho public holiday', true),
    (p_company_id, 'LS', 'Workers'' Day', '2026-05-01', 2026, true, false, 'public', 'Official 2026 Lesotho public holiday', true),
    (p_company_id, 'LS', 'Ascension Day', '2026-05-14', 2026, false, false, 'religious', 'Official 2026 Lesotho public holiday', true),
    (p_company_id, 'LS', 'Africa Day', '2026-05-25', 2026, true, false, 'observance', 'Official 2026 Lesotho public holiday', true),
    (p_company_id, 'LS', 'King''s Birthday', '2026-07-17', 2026, true, false, 'national', 'Official 2026 Lesotho public holiday', true),
    (p_company_id, 'LS', 'Independence Day', '2026-10-04', 2026, true, false, 'national', 'Official 2026 Lesotho public holiday', true),
    (p_company_id, 'LS', 'Christmas Day', '2026-12-25', 2026, true, false, 'public', 'Official 2026 Lesotho public holiday', true),
    (p_company_id, 'LS', 'Boxing Day', '2026-12-26', 2026, true, false, 'public', 'Official 2026 Lesotho public holiday', true)
  ON CONFLICT (company_id, holiday_date, holiday_name) DO NOTHING;
END;
$$ LANGUAGE plpgsql;
