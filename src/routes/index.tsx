import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Estonic ID" },
      { name: "description", content: "Estonic ID — one account for every Estonic website, app and product." },
      { property: "og:title", content: "Estonic ID" },
      { property: "og:description", content: "One account for every Estonic website, app and product." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">Estonic ID</h1>
      <p className="mt-2 max-w-sm text-muted-foreground">One account for every Estonic website, app and product.</p>
      <div className="mt-8 flex gap-3">
        <Button asChild>
          <Link to="/auth">Sign in</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/account">Your account</Link>
        </Button>
      </div>
    </main>
  );
}
