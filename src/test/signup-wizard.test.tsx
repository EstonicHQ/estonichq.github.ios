import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SignupWizard } from '@/components/SignupWizard';

const auth = vi.hoisted(() => ({
  signUp: vi.fn().mockResolvedValue({ error: null }),
  resend: vi.fn().mockResolvedValue({ error: null }),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth } }));
vi.mock('@/lib/auth', () => ({ checkUsernameAvailability: vi.fn().mockResolvedValue({ available: true, error: null }) }));
vi.mock('@/components/ProfilePicturePicker', () => ({ ProfilePicturePicker: () => null }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks(); });

describe('Verification-link signup', () => {
  it('resends confirmation after signup has cleared the password', async () => {
    render(<SignupWizard />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'new@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'TestPassword123' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'TestPassword123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'new_account' } });
    fireEvent.change(screen.getByLabelText('Display name'), { target: { value: 'New Account' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(auth.signUp).toHaveBeenCalledOnce());
    const resend = await screen.findByRole('button', { name: 'Resend email' });
    await waitFor(() => expect(resend).toBeEnabled());
    fireEvent.click(resend);
    expect(auth.resend).not.toHaveBeenCalled();
    const later = Date.now() + 61_000;
    vi.spyOn(Date, 'now').mockReturnValue(later);
    fireEvent.click(resend);
    await waitFor(() => expect(auth.resend).toHaveBeenCalledWith({
      type: 'signup', email: 'new@example.com',
      options: { emailRedirectTo: `${window.location.origin}/auth` },
    }));
    expect(auth.signUp).toHaveBeenCalledOnce();
  });
});