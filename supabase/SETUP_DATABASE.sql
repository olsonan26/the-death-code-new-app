-- ================================================================
-- vibrationalidentity.com — Supabase Database Setup
-- Run this entire file once in: Supabase > SQL Editor > New Query
-- ================================================================

-- 1. USER SETTINGS TABLE
--    Stores per-user unlock status and email reference
CREATE TABLE IF NOT EXISTS user_settings (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT,
  is_unlocked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Drop policies if they exist so the script can be run multiple times safely
DROP POLICY IF EXISTS "Select own settings" ON user_settings;
DROP POLICY IF EXISTS "Insert own settings" ON user_settings;
DROP POLICY IF EXISTS "Update own settings" ON user_settings;

-- Users can only access their own row
CREATE POLICY "Select own settings"
  ON user_settings FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Insert own settings"
  ON user_settings FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Update own settings"
  ON user_settings FOR UPDATE
  USING (auth.uid() = id);


-- 2. SAVED PROFILES TABLE
--    Stores profiles the user looks up and saves
CREATE TABLE IF NOT EXISTS saved_profiles (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_name TEXT NOT NULL,
  first_name   TEXT NOT NULL DEFAULT '',
  middle_name  TEXT NOT NULL DEFAULT '',
  last_name    TEXT NOT NULL DEFAULT '',
  dob          TEXT NOT NULL DEFAULT '',
  profile_data JSONB NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE saved_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "All access own profiles" ON saved_profiles;

-- Users can only manage their own saved profiles
CREATE POLICY "All access own profiles"
  ON saved_profiles FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);


-- 3. AUTO-CREATE user_settings ROW ON SIGNUP
--    This trigger fires every time a new user registers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_settings (id, email, is_unlocked)
  VALUES (NEW.id, NEW.email, FALSE)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();


-- ================================================================
-- DONE! Your database is ready for vibrationalidentity.com
-- ================================================================
