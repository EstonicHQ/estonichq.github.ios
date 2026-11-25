import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { generateSignupCode } from './signup-rules';
import { validateSignUpInput } from './auth-types';

async function hashCode(id: string, code: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${id}:${code}`));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export const beginSignup = createServerFn({ method: 'POST' })
  .inputValidator((value: unknown) => z.object({
    email: z.string().max(254), password: z.string().min(8).max(512),
    username: z.string().max(24), displayName: z.string().max(60),
  }).parse(value))
  .handler(async ({ data }) => {
    const values = validateSignUpInput(data);
    const emailSender = await import('./signup-email.server');
    // Check before any account mutation; the old link-based signup is not used.
    try { emailSender.assertSignupEmailReady(); }
    catch (error) { return { ok: false as const, error: error instanceof Error ? error.message : 'Verification email is unavailable.' }; }

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: recent, error: recentError } = await supabaseAdmin.from('email_verifications')
      .select('sent_at').eq('email', values.email).maybeSingle();
    if (recentError) return { ok: false as const, error: 'Could not create your account. Try again.' };
    if (recent && Date.now() - Date.parse(recent.sent_at) < 60_000)
      return { ok: false as const, error: 'Please wait one minute before requesting another code.' };
    const { data: available, error: availabilityError } = await supabaseAdmin.rpc('is_username_available', { p_username: values.username });
    if (availabilityError || !available) return { ok: false as const, error: 'That username is already taken.' };
    const { data: generated, error } = await supabaseAdmin.auth.admin.generateLink({
      type: 'signup', email: values.email, password: values.password,
      options: { data: { username: values.username, display_name: values.displayName } },
    });
    if (error || !generated.user || !generated.properties.hashed_token)
      return { ok: false as const, error: 'Could not create your account. If you already have an account, sign in.' };
    const id = generated.user.id;
    const code = generateSignupCode();
    const { error: writeError } = await supabaseAdmin.from('email_verifications').upsert({
      user_id: id, email: values.email, code_hash: await hashCode(id, code),
      signup_token_hash: generated.properties.hashed_token,
      expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
      attempts: 0, consumed_at: null, sent_at: new Date().toISOString(),
    });
    if (writeError) return { ok: false as const, error: 'Could not prepare your verification code. Try again.' };
    try { await emailSender.sendSignupCode(values.email, code, crypto.randomUUID()); }
    catch { return { ok: false as const, error: 'Could not send your verification code. Please try again later.' }; }
    return { ok: true as const, pendingId: id };
  });

export const verifySignup = createServerFn({ method: 'POST' })
  .inputValidator((value: unknown) => z.object({ pendingId: z.string().uuid(), code: z.string().regex(/^[A-Z0-9]{6}$/) }).parse(value))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: tokenHash, error } = await supabaseAdmin.rpc('consume_signup_code', {
      p_user_id: data.pendingId, p_code_hash: await hashCode(data.pendingId, data.code),
    });
    if (error || !tokenHash) return { ok: false as const, error: 'Incorrect or expired code. Please try again or request a new code.' };
    const url = process.env['SUPABASE_URL'];
    const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    if (!url || !key) return { ok: false as const, error: 'Verification is unavailable. Please try again later.' };
    const auth = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
        headers.set('apikey', key);
        return fetch(input, { ...init, headers });
      } },
    });
    const { data: verified, error: verifyError } = await auth.auth.verifyOtp({ token_hash: tokenHash, type: 'signup' });
    if (verifyError || !verified.session) return { ok: false as const, error: 'This code has expired. Request a new code.' };
    return { ok: true as const, access_token: verified.session.access_token, refresh_token: verified.session.refresh_token };
  });