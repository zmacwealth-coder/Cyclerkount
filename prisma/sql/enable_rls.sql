-- CyclerKount PostgreSQL Row-Level Security (RLS) Migration
-- Enforces strict per-user isolation at the database engine level.
-- Application queries set `app.current_user_id` per transaction via `withUserContext`.

-- 1. Enable RLS on user-owned tables
ALTER TABLE "cycle_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "daily_notes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "accounts" ENABLE ROW LEVEL SECURITY;

-- 2. cycle_logs policies
DROP POLICY IF EXISTS "cycle_logs_select_own" ON "cycle_logs";
CREATE POLICY "cycle_logs_select_own" ON "cycle_logs"
  FOR SELECT
  USING ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "cycle_logs_insert_own" ON "cycle_logs";
CREATE POLICY "cycle_logs_insert_own" ON "cycle_logs"
  FOR INSERT
  WITH CHECK ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "cycle_logs_update_own" ON "cycle_logs";
CREATE POLICY "cycle_logs_update_own" ON "cycle_logs"
  FOR UPDATE
  USING ("userId" = current_setting('app.current_user_id', true))
  WITH CHECK ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "cycle_logs_delete_own" ON "cycle_logs";
CREATE POLICY "cycle_logs_delete_own" ON "cycle_logs"
  FOR DELETE
  USING ("userId" = current_setting('app.current_user_id', true));

-- 3. daily_notes policies
DROP POLICY IF EXISTS "daily_notes_select_own" ON "daily_notes";
CREATE POLICY "daily_notes_select_own" ON "daily_notes"
  FOR SELECT
  USING ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "daily_notes_insert_own" ON "daily_notes";
CREATE POLICY "daily_notes_insert_own" ON "daily_notes"
  FOR INSERT
  WITH CHECK ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "daily_notes_update_own" ON "daily_notes";
CREATE POLICY "daily_notes_update_own" ON "daily_notes"
  FOR UPDATE
  USING ("userId" = current_setting('app.current_user_id', true))
  WITH CHECK ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "daily_notes_delete_own" ON "daily_notes";
CREATE POLICY "daily_notes_delete_own" ON "daily_notes"
  FOR DELETE
  USING ("userId" = current_setting('app.current_user_id', true));

-- 4. sessions policies
DROP POLICY IF EXISTS "sessions_select_own" ON "sessions";
CREATE POLICY "sessions_select_own" ON "sessions"
  FOR SELECT
  USING ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "sessions_insert_own" ON "sessions";
CREATE POLICY "sessions_insert_own" ON "sessions"
  FOR INSERT
  WITH CHECK ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "sessions_update_own" ON "sessions";
CREATE POLICY "sessions_update_own" ON "sessions"
  FOR UPDATE
  USING ("userId" = current_setting('app.current_user_id', true))
  WITH CHECK ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "sessions_delete_own" ON "sessions";
CREATE POLICY "sessions_delete_own" ON "sessions"
  FOR DELETE
  USING ("userId" = current_setting('app.current_user_id', true));

-- 5. accounts policies
DROP POLICY IF EXISTS "accounts_select_own" ON "accounts";
CREATE POLICY "accounts_select_own" ON "accounts"
  FOR SELECT
  USING ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "accounts_insert_own" ON "accounts";
CREATE POLICY "accounts_insert_own" ON "accounts"
  FOR INSERT
  WITH CHECK ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "accounts_update_own" ON "accounts";
CREATE POLICY "accounts_update_own" ON "accounts"
  FOR UPDATE
  USING ("userId" = current_setting('app.current_user_id', true))
  WITH CHECK ("userId" = current_setting('app.current_user_id', true));

DROP POLICY IF EXISTS "accounts_delete_own" ON "accounts";
CREATE POLICY "accounts_delete_own" ON "accounts"
  FOR DELETE
  USING ("userId" = current_setting('app.current_user_id', true));
