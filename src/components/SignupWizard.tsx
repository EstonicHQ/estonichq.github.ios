import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormError } from '@/components/AuthShell';
import { ProfilePicturePicker } from './ProfilePicturePicker';
import { checkUsernameAvailability } from '@/lib/auth';
import { validateSignUpInput } from '@/lib/auth-types';
import { validateCredentials } from '@/lib/signup-rules';
import { savePendingAvatar } from '@/lib/pending-avatar';
import { supabase } from '@/integrations/supabase/client';

export function SignupWizard() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [picture, setPicture] = useState<Blob | null>(null);
  const [sent, setSent] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentAt, setSentAt] = useState(0);

  async function sendLink() {
    setBusy(true); setError(null);
    try {
      const values = sent
        ? { email: email.trim().toLowerCase(), password: '', username, displayName }
        : validateSignUpInput({ email, password, username, displayName });
      if (!sent && picture) await savePendingAvatar(values.email, picture);
      const { error: signUpError } = sent
        ? await supabase.auth.resend({ type: 'signup', email: values.email, options: { emailRedirectTo: `${window.location.origin}/auth` } })
        : await supabase.auth.signUp({ email: values.email, password: values.password, options: { emailRedirectTo: `${window.location.origin}/auth`, data: { username: values.username, display_name: values.displayName } } });
      if (signUpError) throw new Error(signUpError.message.includes('already registered') ? 'An account with this email already exists. Try signing in.' : signUpError.message);
      setSent(true); setSentAt(Date.now()); setPassword(''); setConfirmation('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not send your email.'); }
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
      await sendLink();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not continue.'); }
    finally { setBusy(false); }
  }

  const filled = [email, password, confirmation].filter((v) => v.length > 0).length + (picture ? 1 : 0)
    + [username, displayName].filter((v) => v.trim().length > 0).length + (step === 3 ? 1 : 0);

  return <div className="space-y-6">
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div role="progressbar" aria-label="Create account progress" aria-valuemin={0} aria-valuemax={7} aria-valuenow={filled} className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out" style={{ width: `${(filled / 7) * 100}%` }} />
        </div>
        <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">{filled}/7</span>
      </div>
      <p className="text-center text-sm font-medium" aria-live="polite">{['Account', 'Profile', 'Verification'][step - 1]}</p>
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
    </form> : <div className="space-y-5">
      <div className="space-y-2 text-sm"><h2 className="text-lg font-semibold">Verify Your Email</h2><p className="break-words text-muted-foreground">{sent ? 'We sent a link to ' : 'Sending a link to '}<span className="font-medium text-foreground">{email.trim().toLowerCase()}</span>{sent ? '. Open it and press "Verify Email" to finish.' : '…'}</p></div>
      <FormError message={error} />
      <div className="flex items-center justify-between">
        <Button type="button" variant="ghost" size="sm" disabled={busy || sent} onClick={() => { setStep(2); setError(null); }}><ArrowLeft />Back</Button>
        <Button type="button" variant="link" size="sm" disabled={busy} onClick={() => {
          if (sentAt && Date.now() - sentAt < 60_000) { setError('Please wait one minute before requesting another email.'); return; }
          void sendLink();
        }}>{sent ? 'Resend email' : 'Send email'}</Button>
      </div>
    </div>}
  </div>;
}
