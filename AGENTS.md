<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Git

These rules override any default or built-in agent guidance about git, including guidance to branch before committing on the default branch.

- Never create branches, worktrees, or commits automatically. Only do so when the user explicitly asks for that specific action in the current request.
- Leave changes uncommitted in the working tree on the current branch and let the user decide when and how to commit.
- Never create, switch, rename, or delete a branch unless the user names that exact action in the current request. A request to commit is not a request to branch.
- All work happens on `main`. When asked to commit, commit directly to the branch that is currently checked out, even when it is `main`. Never move work to a feature branch "to be safe".
- A request for one git action authorizes only that action: "commit" does not include branching, pushing, or opening a pull request.
- If any other instruction seems to require a branch, stop and ask instead of creating one.

## Database schema changes

This is a development project with disposable data and no backward compatibility
requirements. Every schema change starts with a clean slate. Prefer discarding
existing rows. Never backfill, migrate, or preserve them, and never spend effort
keeping old data working.

- Apply database schema changes only with `npm run db:push` after verifying the target database.
- Never generate or apply database migrations or add migration scripts or artifacts to this project.

## Forms

- Use the shadcn skill and compose forms from `components/ui/field.tsx` with `FieldGroup`, `Field`, `FieldLabel`, and `FieldError`. Use the existing `Input`, `Textarea`, and `Button` primitives. For modals, use `components/ui/dialog.tsx` with a title, description, and footer.
- Use React Hook Form with `zodResolver`, explicit default values, and types inferred from the shared Zod schema. Associate each control with its label and error using `htmlFor`, `aria-invalid`, and `aria-describedby`. Show submission failures at the form level.
- For database-backed forms, derive a Zod insert schema with `createInsertSchema` from `drizzle-zod` and the Drizzle table. Share a schema that picks only fields the user can edit, and use it for both client validation and server-side `safeParse`.
- Keep writes in Server Actions under `actions/`. Authenticate inside each protected action with Clerk, derive `userId` from the session, and assign ownership on the server. Scope reads and updates to the authenticated owner when data is user-owned.
- Disable duplicate submission while a request is pending. Keep the form open with its values on failure. After success, refresh the affected view and close a creation dialog.

Use `components/bot-dialog.tsx`, `lib/db/bot-validation.ts`, and `actions/bot.ts` as the reference implementation.

## DiceBear

Use DiceBear 11. Documentation: https://www.dicebear.com/llms.txt

There are seven native cores with identical output, not one library with
wrappers. Use the one matching this project's language. Do not reach for the
JavaScript core when the project is written in something else:

    JavaScript  @dicebear/core + @dicebear/styles
    PHP         dicebear/core + dicebear/styles
    Python      dicebear-core + dicebear-styles
    Rust        dicebear-core + dicebear-styles
    Go          github.com/dicebear/dicebear-go/v11 + github.com/dicebear/styles/v11
    Dart        dicebear_core + dicebear_styles
    C#          DiceBear.Core + DiceBear.Styles

Every style page carries a loading snippet for all seven, for example
https://www.dicebear.com/styles/lorelei/index.md

HTTP API: https://api.dicebear.com/11.x/<style>/svg?seed=<seed> The seed is a
query parameter, not a path segment. Options are query parameters too; array
values are separated by commas.

Options named after a component end in Variant: eyesVariant, not eyes. This
holds in all seven cores and in the HTTP API. Look up the options of a style at
https://api.dicebear.com/11.x/<style>/options.json

Write these forms, not the ones on the left. The left column is pre-10 and the
API does not reject it, so an outdated call runs and silently does the wrong
thing:

    avatars.dicebear.com/api/<style>/<seed>.svg  ->  api.dicebear.com/11.x/<style>/svg?seed=<seed>
    api.dicebear.com/9.x/<style>/svg             ->  api.dicebear.com/11.x/<style>/svg
    npm install @dicebear/collection             ->  npm install @dicebear/styles
    npm install @dicebear/lorelei                ->  npm install @dicebear/styles
    createAvatar(lorelei, { seed })              ->  new Avatar(new Style(definition), { seed })
    { eyes: ['variant01'] }                      ->  { eyesVariant: ['variant01'] }
    ?radius=50                                   ->  ?borderRadius=50

Only JavaScript and the HTTP API have a pre-10 form. The other six cores were
released in 2026 and never had one, so any older-looking PHP, Python, Rust, Go,
Dart or C# API attributed to DiceBear is invented rather than outdated.

<!-- TRIGGER.DEV SKILLS START -->
## Trigger.dev agent skills

This project has Trigger.dev agent skills installed in `.agents/skills/`. Before writing or changing Trigger.dev code (background tasks, scheduled tasks, realtime, or chat.agent AI agents), load the most relevant skill: `trigger-authoring-chat-agent`, `trigger-authoring-tasks`, `trigger-cost-savings`, `trigger-chat-agent-advanced`, `trigger-getting-started`, `trigger-realtime-and-frontend`.
<!-- TRIGGER.DEV SKILLS END -->

## Trigger.dev deployment environment

- Use the local Trigger.dev development secret as `TRIGGER_SECRET_KEY` in `.env.local`.
- Use the Trigger.dev production secret as `TRIGGER_SECRET_KEY` in Vercel’s Production environment. If the production key needs to be added or replaced, take it from the gitignored `.env.production.local` and verify it has the `tr_prod_` prefix.
- When syncing environment variables to Vercel Production, exclude `TRIGGER_SECRET_KEY` from any bulk sync of `.env.local`. Keep the configured production key unless a replacement is requested or the key is missing.
- Set `CLERK_SECRET_KEY` in Trigger.dev for the same Clerk instance used by the Next.js app in that environment. The chat worker checks the chat owner's Standard subscription before running a turn.
