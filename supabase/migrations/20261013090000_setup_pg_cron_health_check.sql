-- Migration: 20261013090000_setup_pg_cron_health_check.sql
-- Purpose: Safe Supabase Free-Plan Activity Health Check
-- Schedules a harmless, read-only query (SELECT 1) once daily at 09:00 UTC

-- 1. Enable pg_cron extension in pg_catalog
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;

-- 2. Idempotently remove existing job if present
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'daily-database-health-check') THEN
    PERFORM cron.unschedule('daily-database-health-check');
  END IF;
END $$;

-- 3. Schedule the daily health check once daily at 09:00 UTC (12:00 PM KSA time)
SELECT cron.schedule(
  'daily-database-health-check',
  '0 9 * * *',
  'SELECT 1;'
);
