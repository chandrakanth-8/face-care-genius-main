
CREATE TABLE public.products (
  id SERIAL PRIMARY KEY,
  product_name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL,
  skin_type TEXT NOT NULL,
  skin_concerns TEXT NOT NULL,
  key_ingredients TEXT NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  rating NUMERIC(3,1) NOT NULL
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read products" ON public.products FOR SELECT USING (true);
