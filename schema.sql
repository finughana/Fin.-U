-- Money is stored in pesewas (GHS x 100). Rates are in basis points.
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL CHECK (email = LOWER(email)),
  phone TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN
    ('customer','loan_officer','verification_officer','finance_officer','admin','super_admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','closed')),
  email_verified_at TIMESTAMPTZ,
  password_changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS auth_tokens (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('verify_email','reset_password')),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS customer_profiles (
  user_id BIGINT PRIMARY KEY REFERENCES users,
  date_of_birth DATE, gender TEXT, address TEXT, id_type TEXT, id_number TEXT
);
CREATE TABLE IF NOT EXISTS student_profiles (
  user_id BIGINT PRIMARY KEY REFERENCES users,
  institution TEXT NOT NULL, programme TEXT NOT NULL, level TEXT,
  student_number TEXT, graduation_date DATE
);
CREATE TABLE IF NOT EXISTS business_profiles (
  user_id BIGINT PRIMARY KEY REFERENCES users,
  business_name TEXT NOT NULL, business_type TEXT, registration_number TEXT,
  location TEXT, industry TEXT, established_on DATE, contact TEXT
);

CREATE TABLE IF NOT EXISTS loan_products (
  id BIGSERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE CHECK (code IN ('STU','BIZ')),
  name TEXT NOT NULL,
  min_amount BIGINT, max_amount BIGINT, interest_bps INT, fee_bps INT, term_months INT,
  active BOOLEAN NOT NULL DEFAULT false,
  CHECK (min_amount > 0 AND max_amount >= min_amount)
);
INSERT INTO loan_products (code, name) VALUES ('STU','Student Loan'), ('BIZ','Business Loan')
  ON CONFLICT (code) DO NOTHING;

CREATE SEQUENCE IF NOT EXISTS application_ref_seq;
CREATE TABLE IF NOT EXISTS applications (
  id BIGSERIAL PRIMARY KEY,
  reference TEXT UNIQUE,
  user_id BIGINT NOT NULL REFERENCES users,
  product_id BIGINT NOT NULL REFERENCES loan_products,
  assigned_to BIGINT REFERENCES users,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','under_review',
    'verification_required','info_required','assessment','approved','rejected','withdrawn',
    'awaiting_agreement','awaiting_disbursement','disbursed')),
  amount BIGINT NOT NULL CHECK (amount > 0),
  purpose TEXT NOT NULL,
  financials JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS applications_user_idx ON applications (user_id);
CREATE INDEX IF NOT EXISTS applications_status_idx ON applications (status, created_at);

CREATE TABLE IF NOT EXISTS application_status_history (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT NOT NULL REFERENCES applications,
  status TEXT NOT NULL, note TEXT,
  changed_by BIGINT NOT NULL REFERENCES users,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS documents (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT NOT NULL REFERENCES applications,
  kind TEXT NOT NULL, storage_id TEXT NOT NULL, mime_type TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS verifications (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT NOT NULL REFERENCES applications,
  officer_id BIGINT NOT NULL REFERENCES users,
  outcome TEXT NOT NULL CHECK (outcome IN ('passed','failed','more_info')),
  notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS assessments (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT NOT NULL REFERENCES applications,
  officer_id BIGINT NOT NULL REFERENCES users,
  score INT, risk_notes TEXT, recommendation TEXT, recommended_amount BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS guarantors (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT NOT NULL REFERENCES applications,
  full_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, id_number TEXT,
  address TEXT, relationship TEXT, consented_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS collateral (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT NOT NULL REFERENCES applications,
  description TEXT NOT NULL, ownership TEXT, estimated_value BIGINT,
  verified BOOLEAN NOT NULL DEFAULT false, released_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS agreements (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT NOT NULL UNIQUE REFERENCES applications,
  terms JSONB NOT NULL, accepted_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS loans (
  id BIGSERIAL PRIMARY KEY,
  application_id BIGINT NOT NULL UNIQUE REFERENCES applications,
  principal BIGINT NOT NULL CHECK (principal > 0),
  disbursed_at TIMESTAMPTZ, disbursement_ref TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','rescheduled','defaulted','closed'))
);
CREATE TABLE IF NOT EXISTS repayment_schedules (
  id BIGSERIAL PRIMARY KEY,
  loan_id BIGINT NOT NULL REFERENCES loans,
  instalment INT NOT NULL, due_date DATE NOT NULL,
  principal BIGINT NOT NULL, interest BIGINT NOT NULL, charges BIGINT NOT NULL DEFAULT 0,
  paid BIGINT NOT NULL DEFAULT 0 CHECK (paid >= 0),
  UNIQUE (loan_id, instalment)
);
CREATE TABLE IF NOT EXISTS transactions (
  id BIGSERIAL PRIMARY KEY,
  loan_id BIGINT NOT NULL REFERENCES loans,
  kind TEXT NOT NULL CHECK (kind IN ('disbursement','repayment','adjustment')),
  amount BIGINT NOT NULL, currency TEXT NOT NULL DEFAULT 'GHS',
  reference TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('pending','success','failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users,
  message TEXT NOT NULL, read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS support_tickets (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users,
  assigned_to BIGINT REFERENCES users,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','pending','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ticket_messages (
  id BIGSERIAL PRIMARY KEY,
  ticket_id BIGINT NOT NULL REFERENCES support_tickets,
  author_id BIGINT NOT NULL REFERENCES users,
  body TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_id BIGINT REFERENCES users,
  action TEXT NOT NULL, entity TEXT, entity_id BIGINT, ip INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
