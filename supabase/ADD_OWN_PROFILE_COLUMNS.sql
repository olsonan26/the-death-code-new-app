-- ================================================================
-- ADD OWN PROFILE COLUMNS TO user_settings
-- Run this in: Supabase > SQL Editor > New Query
-- This adds columns to store the logged-in user's own name/DOB
-- so the home screen auto-populates on return visits.
-- ================================================================

-- Add columns if they don't already exist
ALTER TABLE user_settings
  ADD COLUMN IF NOT EXISTS own_first_name  TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS own_middle_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS own_last_name   TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS own_dob         TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS own_email       TEXT NOT NULL DEFAULT '';

-- ================================================================
-- DONE! The home screen will now auto-populate for returning users.
-- ================================================================
