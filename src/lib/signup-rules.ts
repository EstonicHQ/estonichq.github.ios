import { isEmail } from './auth-types';

export const CODE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
export function avatarInitial(username: string): string {
  return username.trim().charAt(0).toUpperCase() || 'E';
}
export function validateCredentials(email: string, password: string, confirmation: string) {
  if (!isEmail(email)) throw new Error('Please enter a valid email address.');
  if (password.length < 8) throw new Error('Passwords must be at least 8 characters.');
  if (password !== confirmation) throw new Error('Passwords do not match.');
}
export function normalizeCode(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}
export function generateSignupCode(): string {
  let code = '';
  // Rejection sampling avoids modulo bias. Run only inside a request or event.
  while (code.length < 6) {
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    for (const byte of bytes) {
      if (byte < 252 && code.length < 6) code += CODE_ALPHABET.charAt(byte % 36);
    }
  }
  return code;
}