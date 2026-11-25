import { supabase } from "@/integrations/supabase/client";
import type { Profile, AuthResult, UsernameAvailability, SignUpInput } from "./auth-types";
import { isEmail, isValidUsername, validateSignUpInput, USERNAME_RULE_MESSAGE } from "./auth-types";
import { signInWithUsername } from "./username-sign-in.functions";

export type { SignUpInput } from "./auth-types";

export type SignInInput = {
  identifier: string;
  password: string;
};

export async function checkUsernameAvailability(username: string): Promise<UsernameAvailability> {
  const normalized = username.trim().toLowerCase();
  if (!isValidUsername(normalized)) {
    return { available: false, error: USERNAME_RULE_MESSAGE };
  }
  const { data, error } = await supabase.rpc("is_username_available", {
    p_username: normalized,
  });
  if (error) return { available: false, error: "Could not check that username. Try again." };
  return { available: data === true, error: null };
}

/**
 * Creates the account. The profile row (username + display name) is created by a
 * database trigger from the sign-up metadata, so it exists even when email
 * confirmation is required.
 */
export async function signUp(input: SignUpInput): Promise<AuthResult> {
  const { email, username, displayName, password } = validateSignUpInput(input);

  const availability = await checkUsernameAvailability(username);
  if (availability.error) throw new Error(availability.error);
  if (!availability.available) throw new Error("That username is already taken.");

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: window.location.origin,
      data: { username, display_name: displayName },
    },
  });

  if (error) {
    if (error.message.includes("already registered")) {
      throw new Error("An account with this email already exists. Try signing in.");
    }
    throw new Error(error.message);
  }

  return { needsEmailVerification: !data.session };
}

export async function signIn({ identifier, password }: SignInInput): Promise<void> {
  const value = identifier.trim();
  const isEmailSignIn = isEmail(value);

  if (!isEmailSignIn && !isValidUsername(value.toLowerCase())) {
    throw new Error("Enter a valid email address or username.");
  }

  if (!isEmailSignIn) {
    const result = await signInWithUsername({
      data: { username: value.toLowerCase(), password },
    });
    if (!result.ok) throw new Error(result.error);
    const { error } = await supabase.auth.setSession({
      access_token: result.access_token,
      refresh_token: result.refresh_token,
    });
    if (error) throw new Error(error.message);
    return;
  }

  const { error } = await supabase.auth.signInWithPassword({ email: value, password });
  if (error) {
    if (error.message.includes("Invalid login credentials")) {
      throw new Error("Incorrect email/username or password.");
    }
    throw new Error(error.message);
  }
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError && userError.name !== "AuthSessionMissingError") throw new Error(userError.message);
  const userId = userData.user?.id;
  if (!userId) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, display_name, created_at, updated_at, avatar_path")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ?? null;
}

export function onAuthStateChange(callback: (profile: Profile | null) => void): () => void {
  let latestUserId: string | null = null;

  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    void (async () => {
      const userId = session?.user?.id ?? null;
      if (userId === latestUserId && event !== "SIGNED_OUT") return;
      latestUserId = userId;
      try {
        const profile = userId ? await getCurrentProfile() : null;
        if ((session?.user?.id ?? null) !== latestUserId) return;
        callback(profile);
      } catch {
        callback(null);
      }
    })();
  });

  return () => data.subscription.unsubscribe();
}

export async function initializeAuth(
  callback: (profile: Profile | null) => void,
): Promise<() => void> {
  const profile = await getCurrentProfile();
  callback(profile);
  return onAuthStateChange(callback);
}

export type ProfileInput = { username: string; displayName: string };

function normalizeProfileInput(input: ProfileInput) {
  const username = input.username.trim().toLowerCase();
  const displayName = input.displayName.trim();
  if (!isValidUsername(username)) throw new Error(USERNAME_RULE_MESSAGE);
  if (displayName.length < 1 || displayName.length > 60)
    throw new Error("Please enter a display name (up to 60 characters).");
  return { username, display_name: displayName };
}

function profileWriteError(message: string): Error {
  if (message.includes("profiles_username_key") || message.includes("duplicate key")) {
    return new Error("That username is already taken.");
  }
  return new Error(message);
}

/** Saves the signed-in user's profile, creating it if it does not exist yet. */
export async function saveProfile(userId: string, input: ProfileInput, exists: boolean): Promise<void> {
  const values = normalizeProfileInput(input);
  const { error } = exists
    ? await supabase.from("profiles").update(values).eq("id", userId)
    : await supabase.from("profiles").insert({ id: userId, ...values });
  if (error) throw profileWriteError(error.message);
}

export async function requestPasswordReset(email: string): Promise<void> {
  const value = email.trim().toLowerCase();
  if (!isEmail(value)) throw new Error("Please enter a valid email address.");
  const { error } = await supabase.auth.resetPasswordForEmail(value, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw new Error(error.message);
}

export async function updatePassword(password: string): Promise<void> {
  if (password.length < 8) throw new Error("Passwords must be at least 8 characters.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(error.message);
}
