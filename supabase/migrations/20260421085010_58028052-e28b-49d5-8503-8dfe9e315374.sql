
-- VIP customers table
CREATE TABLE public.vip_customers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  phone TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  points INTEGER NOT NULL DEFAULT 0,
  total_spent NUMERIC NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, phone)
);

ALTER TABLE public.vip_customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own vip customers"
ON public.vip_customers FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_vip_customers_updated_at
BEFORE UPDATE ON public.vip_customers
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- VIP transactions (points history)
CREATE TABLE public.vip_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  vip_customer_id UUID NOT NULL REFERENCES public.vip_customers(id) ON DELETE CASCADE,
  sale_id UUID REFERENCES public.sales(id) ON DELETE SET NULL,
  points_change INTEGER NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'earn',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.vip_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own vip transactions"
ON public.vip_transactions FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Add expiry tracking to products
ALTER TABLE public.products
  ADD COLUMN manufacturing_date DATE,
  ADD COLUMN expiry_date DATE;

-- Link sales to VIP
ALTER TABLE public.sales
  ADD COLUMN vip_customer_id UUID REFERENCES public.vip_customers(id) ON DELETE SET NULL,
  ADD COLUMN points_earned INTEGER NOT NULL DEFAULT 0;
