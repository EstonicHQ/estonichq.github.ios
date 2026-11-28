import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import estonicLogo from "@/assets/estonic-logo.png.asset.json";

export function AuthShell({ title, subtitle, branded = false, children }: { title: string; subtitle?: string | undefined; branded?: boolean; children: ReactNode }) {
  return (
    <main className={`flex min-h-screen flex-col items-center justify-center bg-background px-4 ${branded ? "py-6 sm:px-8 sm:py-8" : "pb-10 pt-28"}`}>
      {!branded ? <Link to="/" className="mb-8 text-sm font-semibold tracking-tight text-foreground">
        Estonic ID
      </Link> : null}
      <div className={`relative w-full overflow-hidden rounded-xl border border-border bg-card shadow-sm ${branded ? "flex min-h-[calc(100svh-3rem)] max-w-4xl flex-col justify-center px-6 py-12 sm:min-h-[calc(100svh-4rem)] sm:px-12" : "max-w-sm p-6"}`}>
        {branded ? <Link to="/" aria-label="Estonic home" className="mx-auto mb-6 block w-36">
          <img src={estonicLogo.url} alt="Estonic" width={677} height={181} className="h-auto w-full" />
        </Link> : null}
        <h1 className={`text-xl font-semibold text-card-foreground ${branded ? "text-center" : "tracking-tight"}`}>{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
        <div className={`mt-6 ${branded ? "mx-auto w-full max-w-sm" : ""}`}>{children}</div>
      </div>
    </main>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  );
}
