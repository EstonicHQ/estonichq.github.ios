ALTER TABLE public.email_verifications ADD COLUMN signup_token_hash text;
ALTER TABLE public.email_verifications ADD COLUMN consumed_at timestamptz;
CREATE OR REPLACE FUNCTION public.consume_signup_code(p_user_id uuid, p_code_hash text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v public.email_verifications%ROWTYPE;
BEGIN
  SELECT * INTO v FROM public.email_verifications WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND OR v.consumed_at IS NOT NULL OR v.expires_at <= now() OR v.attempts >= 5 THEN RETURN NULL; END IF;
  UPDATE public.email_verifications SET attempts = attempts + 1 WHERE user_id = p_user_id;
  IF v.code_hash <> p_code_hash THEN RETURN NULL; END IF;
  UPDATE public.email_verifications SET consumed_at = now() WHERE user_id = p_user_id;
  RETURN v.signup_token_hash;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_signup_code(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_signup_code(uuid, text) TO service_role;