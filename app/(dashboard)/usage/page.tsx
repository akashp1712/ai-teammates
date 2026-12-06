import { auth } from "@clerk/nextjs/server"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { Progress, ProgressLabel } from "@/components/ui/progress"
import { UsageReset } from "@/components/usage-reset"
import { getSubscriptionPeriod } from "@/lib/subscription"
import { usageLimits } from "@/lib/usage-limits"
import { readUsage } from "@/lib/usage-ledger"

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})
const numbers = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 })
const resetDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
})

export default async function UsagePage() {
  const { userId } = await auth.protect()
  const period = await getSubscriptionPeriod(userId)
  const usage = await readUsage(userId, period)
  const metrics = [
    {
      label: "AI allowance",
      used: usage.aiMicros,
      limit: usageLimits.aiMicros,
      format: (v: number) => dollars.format(v / 1_000_000),
    },
    {
      label: "Reserved sandbox time",
      used: usage.sandboxSeconds,
      limit: usageLimits.sandboxSeconds,
      format: (v: number) => `${numbers.format(v / 60)} min`,
    },
    {
      label: "Stored sandboxes",
      used: usage.sandboxSlots,
      limit: usageLimits.sandboxSlots,
      format: (v: number) => numbers.format(v),
    },
  ]

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-6 py-16 sm:py-24">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-medium tracking-tight">Usage</h1>
        {period ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <UsageReset
              key={period.end.getTime()}
              end={period.end.getTime()}
              now={usage.now}
            />
            <time dateTime={period.end.toISOString()}>
              {resetDate.format(period.end)} UTC
            </time>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">
              Standard includes a monthly usage allowance.
            </p>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/pricing" />}
            >
              View pricing
            </Button>
          </div>
        )}
      </header>
      <div className="flex flex-col gap-6 rounded-xl border p-5 sm:p-6">
        {metrics.map(({ label, used, limit, format }) => (
          <Progress
            key={label}
            value={Math.min(100, (100 * used) / limit)}
            aria-valuetext={`${format(used)} of ${format(limit)}`}
          >
            <ProgressLabel>{label}</ProgressLabel>
            <span className="ml-auto text-sm text-muted-foreground tabular-nums">
              {format(used)} / {format(limit)}
            </span>
          </Progress>
        ))}
        <p className="text-sm text-muted-foreground">
          AI and sandbox time reset each billing period. Delete a bot to free
          its sandbox slot.
        </p>
      </div>
    </section>
  )
}
