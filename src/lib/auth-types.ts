export type Profile = {
  id: string;
  username: string;
  display_name: string;
  created_at: string;
  updated_at: string;
  avatar_path: string | null;
};

export type AuthResult = {
  needsEmailVerification: boolean;
};

export type UsernameAvailability = {
  available: boolean;
  error: string | null;
};

export const USERNAME_RULE_MESSAGE =
  "Usernames must be 3-24 characters using lowercase letters, numbers, and underscores.";

export function isEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9_]{3,24}$/.test(username);
}

export type SignUpInput = {
  email: string;
  username: string;
  displayName: string;
  password: string;
};

export type NormalizedSignUp = {
  email: string;
  username: string;
  displayName: string;
  password: string;
};

/** Normalizes and validates sign-up input. Throws an Error with a user-facing message. */
export function validateSignUpInput(input: SignUpInput): NormalizedSignUp {
  const email = input.email.trim().toLowerCase();
  const username = input.username.trim().toLowerCase();
  const displayName = input.displayName.trim();

  if (!isEmail(email)) throw new Error("Please enter a valid email address.");
  if (!isValidUsername(username)) throw new Error(USERNAME_RULE_MESSAGE);
  if (displayName.length < 1 || displayName.length > 60)
    throw new Error("Please enter a display name (up to 60 characters).");
  if (input.password.length < 8) throw new Error("Passwords must be at least 8 characters.");

  return { email, username, displayName, password: input.password };
}

export type AuthError = { message: string };
