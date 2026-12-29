ALTER TABLE loan_products ADD COLUMN IF NOT EXISTS interest_method TEXT
  CHECK (interest_method IN ('flat','reducing'));
