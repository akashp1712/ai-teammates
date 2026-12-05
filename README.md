# Next.js template

This is a Next.js template with shadcn/ui.

## Run locally with Clerk

Use a Clerk development instance and add its API keys to `.env.local` if it
doesn't already contain them. To claim a temporary instance provisioned by the
Clerk CLI, run `npx clerk@latest auth login` from the project root.

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

Run `npm run dev -- --hostname localhost` and open http://localhost:3000. The
home page requires a session. Use `/sign-up` to create an account or `/sign-in`
to sign in. Use the account menu on the home page to sign out.

## Database

The server-side Drizzle client lives in `lib/db/index.ts` and uses the pooled
Neon `DATABASE_URL`. Drizzle Kit uses `DATABASE_URL_UNPOOLED` for schema pushes.
Both variables are available in `.env.local` after linking a Neon branch.

Define tables in `lib/db/schema.ts`. Verify the target Neon branch, then run
`npm run db:push` to sync the schema directly.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
