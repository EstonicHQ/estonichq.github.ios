import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { AuthShell, FormError } from "@/components/AuthShell";
import { getCurrentProfile, signOut } from "@/lib/auth";

import { supabase } from "@/integrations/supabase/client";
import { avatarInitial } from "@/lib/signup-rules";
import { clearPendingAvatar, readPendingAvatar } from "@/lib/pending-avatar";

const profileQuery = queryOptions({ queryKey: ["profile"], queryFn: getCurrentProfile });

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "Your account — Estonic ID" },
      { name: "description", content: "Manage your Estonic ID profile." },
      { property: "og:title", content: "Your account — Estonic ID" },
      { property: "og:description", content: "Manage your Estonic ID profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  component: AccountPage,
});

function AccountPage() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const uploadingAvatar = useRef(false);

  useEffect(() => {
    let active = true;
    setAvatarUrl(null);
    if (profile?.avatar_path) {
      void supabase.storage.from("avatars").createSignedUrl(profile.avatar_path, 3600).then(({ data }) => {
        if (active) setAvatarUrl(data?.signedUrl ?? null);
      });
    }
    return () => { active = false; };
  }, [profile?.avatar_path]);

  useEffect(() => {
    const email = user.email;
    if (!profile || profile.avatar_path || !email || uploadingAvatar.current) return;
    uploadingAvatar.current = true;
    void (async () => {
      try {
        const picture = await readPendingAvatar(email);
        if (!picture) return;
        const path = `${profile.id}/${crypto.randomUUID()}.webp`;
        const { error: uploadError } = await supabase.storage.from("avatars").upload(path, picture, { contentType: "image/webp" });
        if (uploadError) throw uploadError;
        const { error: profileError } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", profile.id);
        if (profileError) { await supabase.storage.from("avatars").remove([path]); throw profileError; }
        clearPendingAvatar(email);
        await queryClient.invalidateQueries({ queryKey: ["profile"] });
      } catch { setError("Your picture could not be saved. Refresh this page to try again."); }
      finally { uploadingAvatar.current = false; }
    })();
  }, [profile, user.email, queryClient]);

  async function onSignOut() {
    setBusy(true); setError(null);
    try {
      await signOut();
      queryClient.clear();
      await navigate({ to: "/auth" });
    } catch { setError("Could not sign out. Please try again."); }
    finally { setBusy(false); }
  }

  return (
    <AuthShell title={profile ? `Hi ${profile.display_name}` : "Your account"}>
      <div className="mb-6 flex justify-center">
        <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-secondary text-2xl font-medium text-secondary-foreground">
          {avatarUrl ? <img src={avatarUrl} alt="Your profile picture" className="h-full w-full object-cover" onError={() => setAvatarUrl(null)} /> : avatarInitial(profile?.username ?? "")}
        </div>
      </div>
      <dl className="space-y-4 text-sm">
        <div><dt className="text-muted-foreground">Email</dt><dd className="mt-1 break-words font-medium">{user.email}</dd></div>
        <div><dt className="text-muted-foreground">Username</dt><dd className="mt-1 break-words font-medium">{profile?.username ?? "—"}</dd></div>
        <div><dt className="text-muted-foreground">Display name</dt><dd className="mt-1 break-words font-medium">{profile?.display_name ?? "—"}</dd></div>
      </dl>
      <div className="mt-5"><FormError message={error} /></div>
      <Button type="button" variant="destructive" className="mt-3 w-full" disabled={busy} onClick={onSignOut}>
        {busy ? "Signing out…" : "Sign out"}
      </Button>
    </AuthShell>
  );
}
