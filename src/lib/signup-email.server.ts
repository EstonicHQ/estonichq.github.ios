// Domain setup is required before Lovable can scaffold sendTemplateEmail.
// Keep this boundary fail-closed: never create an account or claim an email was
// sent while the project's sender domain is missing.
export function assertSignupEmailReady(): void {
  throw new Error('Verification emails are not available yet. Estonic needs to set up its sender domain.');
}

export async function sendSignupCode(_email: string, _code: string, _eventId: string): Promise<void> {
  assertSignupEmailReady();
}