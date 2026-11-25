import { useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { FormError } from '@/components/AuthShell';
import { ProfilePicturePicker } from './ProfilePicturePicker';
import { checkUsernameAvailability } from '@/lib/auth';
import { validateSignUpInput } from '@/lib/auth-types';
import { normalizeCode, validateCredentials } from '@/lib/signup-rules';
import { beginSignup, verifySignup } from '@/lib/signup.functions';
import { supabase } from '@/integrations/supabase/client';

export function SignupWizard() {
  const navigate = useNavigate();
  const begin = useServerFn(beginSignup);
  const verify = useServerFn(verifySignup);
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [picture, setPicture] = useState<Blob | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [shake, setShake] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentAt, setSentAt] = useState(0);

  async function sendCode() {
    setBusy(true); setError(null);
    try {
      const result = await begin({ data: { email, password, username, displayName } });
      if (!result.ok) throw new Error(result.error);
      setPendingId(result.pendingId); setSentAt(Date.now()); setCode('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not send your code.'); }
    finally { setBusy(false); }
  }

  async function next(event: FormEvent) {
    event.preventDefault(); setError(null);
    try {
      if (step === 1) { validateCredentials(email, password, confirmation); setStep(2); return; }
      validateSignUpInput({ email, password, username, displayName });
      setBusy(true);
      const available = await checkUsernameAvailability(username);
      if (available.error) throw new Error(available.error);
      if (!available.available) throw new Error('That username is already taken.');
      setStep(3);
      await sendCode();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not continue.'); }
    finally { setBusy(false); }
  }

  async function onVerify(event: FormEvent) {
    event.preventDefault();
    if (!pendingId || code.length !== 6) return;
    setBusy(true); setError(null);
    try {
      const result = await verify({ data: { pendingId, code } });
      if (!result.ok) { setCode(''); setShake((value) => value + 1); throw new Error(result.error); }
      const { error: sessionError } = await supabase.auth.setSession({ access_token: result.access_token, refresh_token: result.refresh_token });
      if (sessionError) throw new Error('Your email was verified, but sign-in failed. Please sign in again.');
      if (picture) {
        const path = `${pendingId}/${crypto.randomUUID()}.webp`;
        const { error: uploadError } = await supabase.storage.from('avatars').upload(path, picture, { contentType: 'image/webp' });
        if (!uploadError) {
          const { error: profileError } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', pendingId);
          if (profileError) await supabase.storage.from('avatars').remove([path]);
          if (profileError) setError('Your account is ready, but your picture could not be saved.');
        } else setError('Your account is ready, but your picture could not be saved.');
        if (uploadError) {
          // Account is verified even if optional storage is temporarily unavailable.
          const { toast } = await import('sonner'); toast.error('Your account is ready, but your picture could not be saved.');
        }
      }
      setPassword(''); setConfirmation('');
      await navigate({ to: '/account' });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not verify your code.'); }
    finally { setBusy(false); }
  }

  return <div className="space-y-6">
    <div className="grid grid-cols-3 gap-3" aria-label="Create account progress">
      {['Account', 'Profile', 'Verify'].map((title, index) => <div key={title} className="space-y-2" aria-current={step === index + 1 ? 'step' : undefined}>
        <div role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={step > index ? 100 : 0} className={`h-1 rounded-full ${step > index ? 'bg-primary' : 'bg-muted'}`} />
        <p className={`text-xs ${step === index + 1 ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>{index + 1}. {title}</p>
      </div>)}
    </div>
    {step < 3 ? <form onSubmit={next} className="space-y-4">
      {step === 1 ? <>
        <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div className="space-y-2"><Label htmlFor="signup-password">Password</Label><Input id="signup-password" type="password" autoComplete="new-password" minLength={8} maxLength={512} value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        <div className="space-y-2"><Label htmlFor="confirm-password">Confirm password</Label><Input id="confirm-password" type="password" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} required /></div>
      </> : <>
        <ProfilePicturePicker username={username} picture={picture} onChange={setPicture} />
        <div className="space-y-2"><Label htmlFor="username">Username</Label><Input id="username" autoComplete="username" maxLength={24} value={username} onChange={(e) => { setUsername(e.target.value.toLowerCase()); setHint(null); }} onBlur={async () => {
          if (!username) return;
          const result = await checkUsernameAvailability(username);
          setHint(result.error ?? (result.available ? 'Username is available.' : 'That username is already taken.'));
        }} required /><p className="text-xs text-muted-foreground">{hint ?? '3–24 lowercase letters, numbers or underscores.'}</p></div>
        <div className="space-y-2"><Label htmlFor="display-name">Display name</Label><Input id="display-name" autoComplete="name" maxLength={60} value={displayName} onChange={(e) => setDisplayName(e.target.value)} required /></div>
      </>}
      <FormError message={error} />
      <div className="flex gap-2">
        {step === 2 ? <Button type="button" variant="outline" size="icon" aria-label="Back to account details" disabled={busy} onClick={() => { setStep(1); setError(null); }}><ArrowLeft /></Button> : null}
        <Button type="submit" className="flex-1" disabled={busy}>{busy ? 'Sending…' : 'Next'}<ArrowRight /></Button>
      </div>
    </form> : <form onSubmit={onVerify} className="space-y-5">
      <div className="space-y-2 text-sm"><h2 className="text-lg font-semibold">Verify your email</h2><p className="break-words text-muted-foreground">{pendingId ? 'Enter the code sent to ' : 'Send a verification code to '}<span className="font-medium text-foreground">{email.trim().toLowerCase()}</span></p></div>
      <div key={shake} className={shake ? 'code-shake' : ''}>
        <Label htmlFor="verification-code" className="sr-only">Verification code</Label>
        <InputOTP id="verification-code" maxLength={6} inputMode="text" pattern="[A-Za-z0-9]*" autoComplete="one-time-code" value={code} onChange={(value) => setCode(normalizeCode(value))} disabled={busy} containerClassName="justify-center">
          <InputOTPGroup className="gap-2">{Array.from({ length: 6 }, (_, index) => <InputOTPSlot key={index} index={index} className="h-11 w-10 rounded-md border text-lg first:rounded-md last:rounded-md" />)}</InputOTPGroup>
        </InputOTP>
      </div>
      <FormError message={error} />
      <Button type="submit" className="w-full" disabled={busy || !pendingId || code.length !== 6}>{busy ? 'Please wait…' : 'Verify'}</Button>
      <div className="flex items-center justify-between">
        <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => { setStep(2); setPendingId(null); setCode(''); setError(null); }}><ArrowLeft />Back</Button>
        <Button type="button" variant="link" size="sm" disabled={busy} onClick={() => {
          if (sentAt && Date.now() - sentAt < 60_000) { setError('Please wait one minute before requesting another code.'); return; }
          void sendCode();
        }}>{pendingId ? 'Resend code' : 'Send code'}</Button>
      </div>
    </form>}
  </div>;
}