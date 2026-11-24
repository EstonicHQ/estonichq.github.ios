import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell, FormError } from "@/components/AuthShell";
import { getCurrentProfile, saveProfile, signOut } from "@/lib/auth";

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
  const [username, setUsername] = useState(profile?.username ?? "");
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await saveProfile(user.id, { username, displayName }, profile !== null);
      await queryClient.invalidateQueries({ queryKey: profileQuery.queryKey });
      toast.success("Profile saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  }

  async function onSignOut() {
    await signOut();
    queryClient.clear();
    await navigate({ to: "/auth" });
  }

  return (
    <AuthShell
      title={profile ? `Hi, ${profile.display_name}` : "Finish your profile"}
      subtitle={user.email ?? undefined}
    >
      <form onSubmit={onSave} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="acc-username">Username</Label>
          <Input id="acc-username" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="acc-display">Display name</Label>
          <Input id="acc-display" maxLength={60} value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
        </div>
        <FormError message={error} />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </Button>
      </form>
      <Button type="button" variant="outline" className="mt-3 w-full" onClick={onSignOut}>
        Sign out
      </Button>
    </AuthShell>
  );
}
