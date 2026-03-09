
-- Sales transactions table
CREATE TABLE public.sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  sale_number text NOT NULL DEFAULT '',
  sale_date timestamp with time zone NOT NULL DEFAULT now(),
  subtotal numeric NOT NULL DEFAULT 0,
  discount_total numeric NOT NULL DEFAULT 0,
  tax numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'Cash',
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Sale line items
CREATE TABLE public.sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES public.sales(id) ON DELETE CASCADE NOT NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric NOT NULL DEFAULT 0,
  discount numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0
);

-- RLS
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own sales" ON public.sales
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own sale items" ON public.sale_items
  FOR ALL TO authenticated
  USING (sale_id IN (SELECT id FROM public.sales WHERE user_id = auth.uid()))
  WITH CHECK (sale_id IN (SELECT id FROM public.sales WHERE user_id = auth.uid()));

-- Enable realtime for sales
ALTER PUBLICATION supabase_realtime ADD TABLE public.sales;
