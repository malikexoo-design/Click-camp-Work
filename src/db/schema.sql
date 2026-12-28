-- Add to Click-Camp-Business-main/src/db/schema.sql
CREATE TABLE IF NOT EXISTS public.hr_onboarding_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id TEXT UNIQUE NOT NULL,            -- e.g., CC-2026-0841
  reference_code TEXT UNIQUE NOT NULL,         -- e.g., CC/HR/2026/OFF-841
  full_name TEXT NOT NULL,
  personal_email TEXT NOT NULL,
  corporate_email TEXT UNIQUE NOT NULL,        -- e.g., name@clickcamp.site
  phone TEXT,
  designation TEXT NOT NULL,
  department TEXT NOT NULL,
  reporting_manager TEXT,
  work_location TEXT DEFAULT 'Bengaluru HQ / Telangana Hybrid',
  employment_type TEXT DEFAULT 'Full-Time Permanent',
  joining_date DATE NOT NULL,
  offer_valid_until DATE,
  probation_months INTEGER DEFAULT 3,
  notice_days INTEGER DEFAULT 60,
  annual_ctc NUMERIC NOT NULL DEFAULT 0,
  employee_pf_monthly NUMERIC NOT NULL DEFAULT 1800,
  employer_pf_monthly NUMERIC NOT NULL DEFAULT 1800,
  include_gratuity BOOLEAN DEFAULT FALSE,
  commission_slab TEXT,
  quota_target TEXT,
  payout_cadence TEXT DEFAULT 'Quarterly',
  commission_clause TEXT,
  temp_password TEXT NOT NULL,
  slack_handle TEXT,
  two_factor_key TEXT,
  sso_portal_url TEXT DEFAULT 'https://business.clickcamp.site/login',
  access_groups TEXT[] DEFAULT ARRAY['ClickCamp Workspace', 'Zoho Webmail'],
  pan_verified BOOLEAN DEFAULT FALSE,
  aadhaar_verified BOOLEAN DEFAULT FALSE,
  uan_verified BOOLEAN DEFAULT FALSE,
  stage SMALLINT NOT NULL DEFAULT 1 CHECK (stage IN (1, 2, 3)),
  signatory_name TEXT DEFAULT 'Umama Sheikh',
  signatory_title TEXT DEFAULT 'Head of People Operations & HR',
  synced_to_workspace BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Realtime so HRWorkspace.tsx and AdminWorkspace.tsx update live
ALTER PUBLICATION supabase_realtime ADD TABLE public.hr_onboarding_candidates;
