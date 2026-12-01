-- ========================================================================
-- PAK ADENIUM NURSERY — PERSISTENT ADMIN LOGIN RATE LIMITER
-- Migration: 20261130_admin_login_rate_limit.sql
-- Thresholds: 5 failed attempts within 15 minutes -> 15 minute lockout.
-- Access: service_role only (RLS enabled, no public/authenticated policies).
-- ========================================================================

CREATE TABLE IF NOT EXISTS public.admin_login_attempts (
    ip_hash TEXT PRIMARY KEY,
    attempts INT NOT NULL DEFAULT 0,
    first_attempt TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    lock_until TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_login_attempts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_login_attempts FROM PUBLIC;
REVOKE ALL ON TABLE public.admin_login_attempts FROM anon;
REVOKE ALL ON TABLE public.admin_login_attempts FROM authenticated;
GRANT ALL ON TABLE public.admin_login_attempts TO service_role;

-- 1. Check current rate-limit status for a hashed client identifier
CREATE OR REPLACE FUNCTION public.check_admin_login_rate_limit(
    p_ip_hash TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_rec RECORD;
    v_retry INT := 0;
BEGIN
    SELECT attempts, first_attempt, lock_until
    INTO v_rec
    FROM public.admin_login_attempts
    WHERE ip_hash = p_ip_hash;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('blocked', false, 'retry_after_seconds', 0, 'attempts', 0);
    END IF;

    IF v_rec.lock_until IS NOT NULL AND v_rec.lock_until > NOW() THEN
        v_retry := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_rec.lock_until - NOW())))::INT);
        RETURN jsonb_build_object('blocked', true, 'retry_after_seconds', v_retry, 'attempts', v_rec.attempts);
    END IF;

    RETURN jsonb_build_object('blocked', false, 'retry_after_seconds', 0, 'attempts', v_rec.attempts);
END;
$$;

-- 2. Atomically record a failed login attempt and compute lockout state
CREATE OR REPLACE FUNCTION public.record_admin_login_failure(
    p_ip_hash TEXT,
    p_max_attempts INT DEFAULT 5,
    p_window_seconds INT DEFAULT 900,
    p_lockout_seconds INT DEFAULT 900
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_attempts INT;
    v_lock_until TIMESTAMPTZ;
    v_now TIMESTAMPTZ := NOW();
    v_retry INT := 0;
BEGIN
    INSERT INTO public.admin_login_attempts (ip_hash, attempts, first_attempt, lock_until, updated_at)
    VALUES (p_ip_hash, 1, v_now, NULL, v_now)
    ON CONFLICT (ip_hash) DO UPDATE
    SET
        attempts = CASE
            WHEN (admin_login_attempts.lock_until IS NOT NULL AND admin_login_attempts.lock_until <= v_now)
              OR (admin_login_attempts.first_attempt + make_interval(secs => p_window_seconds) <= v_now)
            THEN 1
            ELSE admin_login_attempts.attempts + 1
        END,
        first_attempt = CASE
            WHEN (admin_login_attempts.lock_until IS NOT NULL AND admin_login_attempts.lock_until <= v_now)
              OR (admin_login_attempts.first_attempt + make_interval(secs => p_window_seconds) <= v_now)
            THEN v_now
            ELSE admin_login_attempts.first_attempt
        END,
        lock_until = CASE
            WHEN (
                CASE
                    WHEN (admin_login_attempts.lock_until IS NOT NULL AND admin_login_attempts.lock_until <= v_now)
                      OR (admin_login_attempts.first_attempt + make_interval(secs => p_window_seconds) <= v_now)
                    THEN 1
                    ELSE admin_login_attempts.attempts + 1
                END
            ) >= p_max_attempts
            THEN v_now + make_interval(secs => p_lockout_seconds)
            ELSE NULL
        END,
        updated_at = v_now
    RETURNING attempts, lock_until INTO v_attempts, v_lock_until;

    IF v_lock_until IS NOT NULL AND v_lock_until > v_now THEN
        v_retry := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_lock_until - v_now)))::INT);
        RETURN jsonb_build_object(
            'blocked', true,
            'retry_after_seconds', v_retry,
            'remaining_attempts', 0
        );
    END IF;

    RETURN jsonb_build_object(
        'blocked', false,
        'retry_after_seconds', 0,
        'remaining_attempts', GREATEST(0, p_max_attempts - v_attempts)
    );
END;
$$;

-- 3. Clear rate-limit record upon successful authentication
CREATE OR REPLACE FUNCTION public.clear_admin_login_rate_limit(
    p_ip_hash TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    DELETE FROM public.admin_login_attempts WHERE ip_hash = p_ip_hash;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_admin_login_rate_limit(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_admin_login_rate_limit(TEXT) TO service_role;

REVOKE EXECUTE ON FUNCTION public.record_admin_login_failure(TEXT, INT, INT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_admin_login_failure(TEXT, INT, INT, INT) TO service_role;

REVOKE EXECUTE ON FUNCTION public.clear_admin_login_rate_limit(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.clear_admin_login_rate_limit(TEXT) TO service_role;
