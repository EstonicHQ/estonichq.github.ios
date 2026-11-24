import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const inputSchema = z.object({
  username: z.string().regex(/^[a-z0-9_]{3,24}$/),
  password: z.string().min(1).max(512),
});

/**
 * Signs in with a username + password. The username -> email lookup happens
 * here on the server so email addresses are never exposed to the browser.
 * Returns session tokens the browser then installs with supabase.auth.setSession.
 */
export const signInWithUsername = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("username", data.username)
      .maybeSingle();
    if (profileError) {
      console.error("username lookup failed", profileError.message);
      return { ok: false as const, error: "Could not sign in right now. Try again." };
    }
    if (!profile) return { ok: false as const, error: "No account found with that username." };

    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(
      profile.id,
    );
    const email = userData?.user?.email;
    if (userError || !email) return { ok: false as const, error: "No account found with that username." };

    const url = process.env["SUPABASE_URL"]!;
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const authClient = createClient(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
            h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });

    const { data: signIn, error } = await authClient.auth.signInWithPassword({
      email,
      password: data.password,
    });
    if (error || !signIn.session) {
      if (!error || error.message.includes("Invalid login credentials")) {
        return { ok: false as const, error: "Incorrect email/username or password." };
      }
      return { ok: false as const, error: error.message };
    }

    return {
      ok: true as const,
      access_token: signIn.session.access_token,
      refresh_token: signIn.session.refresh_token,
    };
  });
