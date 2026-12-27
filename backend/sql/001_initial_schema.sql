CREATE TABLE IF NOT EXISTS client_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('ADMIN', 'ASSOCIATE', 'TRAINER')),
  password_hash text NOT NULL,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  account_id uuid REFERENCES client_accounts(id) ON DELETE SET NULL,
  trainer_id uuid REFERENCES users(id) ON DELETE SET NULL,
  phone text NOT NULL DEFAULT '',
  availability text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique ON users (lower(email));
CREATE INDEX IF NOT EXISTS users_role_status_idx ON users (role, status);
CREATE INDEX IF NOT EXISTS users_account_id_idx ON users (account_id);
CREATE INDEX IF NOT EXISTS users_trainer_id_idx ON users (trainer_id);

CREATE TABLE IF NOT EXISTS auth_sessions (
  session_id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_sessions_user_idx ON auth_sessions (user_id);

CREATE TABLE IF NOT EXISTS account_skill_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES client_accounts(id) ON DELETE CASCADE,
  skill_name text NOT NULL,
  required_level smallint NOT NULL CHECK (required_level BETWEEN 1 AND 5),
  is_critical boolean NOT NULL DEFAULT false,
  UNIQUE (account_id, skill_name)
);

CREATE TABLE IF NOT EXISTS associate_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill_name text NOT NULL,
  verified_level smallint CHECK (verified_level BETWEEN 1 AND 5),
  self_assessed_level smallint CHECK (self_assessed_level BETWEEN 1 AND 5),
  UNIQUE (user_id, skill_name)
);

CREATE TABLE IF NOT EXISTS assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  duration_minutes integer NOT NULL DEFAULT 30 CHECK (duration_minutes > 0),
  questions jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(questions) = 'array'),
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assessment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  score_percent numeric(5,2),
  status text NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'COMPLETED')),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS assessment_attempts_user_assessment_idx
  ON assessment_attempts (user_id, assessment_id, started_at DESC);

CREATE TABLE IF NOT EXISTS learning_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  skill_name text NOT NULL DEFAULT '',
  type text NOT NULL DEFAULT 'Articles',
  difficulty text NOT NULL DEFAULT 'BEGINNER'
    CHECK (difficulty IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  url text NOT NULL DEFAULT '',
  estimated_minutes integer,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS learning_progress (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_id uuid NOT NULL REFERENCES learning_resources(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'NOT_STARTED'
    CHECK (status IN ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, resource_id)
);

CREATE TABLE IF NOT EXISTS interviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id uuid NOT NULL REFERENCES users(id),
  associate_id uuid NOT NULL REFERENCES users(id),
  scheduled_at timestamptz NOT NULL,
  interview_type text NOT NULL
    CHECK (interview_type IN ('TECHNICAL', 'SYSTEM_DESIGN', 'BEHAVIORAL', 'CLIENT_MOCK')),
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'COMPLETED', 'CANCELLED')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS interviews_trainer_date_idx ON interviews (trainer_id, scheduled_at);
CREATE INDEX IF NOT EXISTS interviews_associate_idx ON interviews (associate_id);

CREATE TABLE IF NOT EXISTS interview_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  interview_id uuid NOT NULL UNIQUE REFERENCES interviews(id) ON DELETE CASCADE,
  technical_rating numeric(4,2) CHECK (technical_rating BETWEEN 1 AND 5),
  communication_rating numeric(4,2) CHECK (communication_rating BETWEEN 1 AND 5),
  problem_solving_rating numeric(4,2) CHECK (problem_solving_rating BETWEEN 1 AND 5),
  overall_rating numeric(4,2) CHECK (overall_rating BETWEEN 1 AND 5),
  strengths text NOT NULL DEFAULT '',
  improvements text NOT NULL DEFAULT '',
  feedback text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS platform_activities (
  id bigserial PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  activity_type text NOT NULL DEFAULT 'GENERAL',
  created_at timestamptz NOT NULL DEFAULT now()
);
