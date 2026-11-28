<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- AuthShell's optional branded layout serves sign-in and creation only and positions their shared ProgressHeader at the box's top; other account views retain their existing layout. Why: presentation changes must not alter password recovery or profile screens.

- Username sign-in resolves the email inside the `signInWithUsername` server function and returns only session tokens; never add a browser-callable username→email lookup. Why: it would let anyone harvest account emails.
- Profiles (`public.profiles`) are created by the `on_auth_user_created` trigger from sign-up metadata (`username`, `display_name`), not by client inserts. Why: the client has no session until email confirmation, so client-side creation silently fails.
- Signed-in-only pages live under `src/routes/_authenticated/`; shared account rules (username format, password length) live in `src/lib/auth-types.ts` and are covered by `src/test/auth-rules.test.ts`.
- Three-step sign-up verifies email with the built-in Cloud Auth confirmation link (`supabase.auth.signUp`, redirect to `/auth`), chosen by the owner because no owned sender domain exists. Why: the built-in sender needs no domain; a code-based email needs one.
- The cropped picture waits in browser storage until the confirmation link signs the user in, then the account page uploads it to the user's private storage folder; account pictures use signed URLs. Why: pending accounts have no session and pictures should not be public.
- Keep pending pictures until both upload and profile update succeed, and allow only one upload at a time. Why: failed or repeated account loads must not lose the selected picture.
