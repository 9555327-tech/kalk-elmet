CREATE TABLE IF NOT EXISTS utility_months (
  id SERIAL PRIMARY KEY,
  month_key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  is_skipped BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS readings (
  id SERIAL PRIMARY KEY,
  month_id INTEGER NOT NULL REFERENCES utility_months(id) ON DELETE CASCADE,
  service_key TEXT NOT NULL,
  service_name TEXT NOT NULL,
  reading_value NUMERIC(10,2) NOT NULL,
  reading_date DATE NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(month_id, service_key)
);

CREATE TABLE IF NOT EXISTS bills (
  id SERIAL PRIMARY KEY,
  month_id INTEGER NOT NULL REFERENCES utility_months(id) ON DELETE CASCADE,
  source_name TEXT NOT NULL,
  charge_amount NUMERIC(10,2) NOT NULL,
  payment_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
