import { PricingTable } from "@clerk/nextjs"
import { auth } from "@clerk/nextjs/server"

export default async function PricingPage() {
  await auth.protect()

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 py-16 sm:py-24">
      <header className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-medium tracking-tight">Pricing</h1>
        <p className="text-muted-foreground">
          Standard includes bot creation, chats, and dedicated sandboxes.
        </p>
      </header>
      <PricingTable for="user" newSubscriptionRedirectUrl="/" />
    </section>
  )
}
