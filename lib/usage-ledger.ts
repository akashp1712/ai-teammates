import { and, eq, isNull, sql } from "drizzle-orm"
import { nanoid } from "nanoid"

import { db } from "@/lib/db/client"
import { bots, usageAccounts, usageEntries } from "@/lib/db/schema"
import type { SubscriptionPeriod } from "@/lib/subscription"
import {
  sandboxLeaseSeconds,
  sandboxProvisionSeconds,
  sandboxStopAllowanceSeconds,
  UsageLimitError,
  usageErrors,
  usageLimits,
} from "@/lib/usage-limits"

type UsageEntry = typeof usageEntries.$inferSelect
type SandboxLease = { id: string; expiresAt: Date }

function lockAccount(userId: string) {
  return db.insert(usageAccounts).values({ userId }).onConflictDoUpdate({
    target: usageAccounts.userId,
    set: { userId },
  })
}

function usedInPeriod(userId: string, start: Date, kind: "ai" | "sandbox") {
  const kinds =
    kind === "ai" ? sql`kind = 'ai'` : sql`kind in ('sandbox', 'provision')`
  return sql`(select coalesce(sum(amount), 0) from ${usageEntries}
    where user_id = ${userId} and period_start = ${start.toISOString()}::timestamptz and ${kinds})`
}

function usedSandboxSlots(userId: string) {
  return sql`(
    (select count(*) from ${bots} where user_id = ${userId} and sandbox_id is not null)
    + (select count(*) from ${usageEntries} p
       where p.user_id = ${userId} and p.kind = 'provision' and p.settled_at is null
       and not exists (select 1 from ${bots} b where b.id = p.resource_id))
  )`
}

export async function reserveAiUsage(
  userId: string,
  period: SubscriptionPeriod,
  amount: number
) {
  const id = nanoid()
  const [, result] = await db.batch([
    lockAccount(userId),
    db.execute<{ id: string }>(sql`
      insert into ${usageEntries} (id, user_id, period_start, kind, amount)
      select ${id}, ${userId}, ${period.start.toISOString()}::timestamptz, 'ai', ${amount}
      where now() < ${period.end.toISOString()}::timestamptz
        and ${usedInPeriod(userId, period.start, "ai")} + ${amount} <= ${usageLimits.aiMicros}
      returning id
    `),
  ])
  if (!result.rows.length) throw new UsageLimitError(usageErrors.ai)
  return id
}

export async function settleAiUsage(id: string, amount: number) {
  await db
    .update(usageEntries)
    .set({ amount, settledAt: new Date() })
    .where(
      and(
        eq(usageEntries.id, id),
        eq(usageEntries.kind, "ai"),
        isNull(usageEntries.settledAt)
      )
    )
}

export async function reserveSandboxProvision(
  userId: string,
  period: SubscriptionPeriod,
  botId: string
) {
  const id = nanoid()
  const [, result] = await db.batch([
    lockAccount(userId),
    db.execute<{ id: string | null; slots: number }>(sql`
      with capacity as (
        select ${usedSandboxSlots(userId)}::int as slots
      ), reservation as (
        insert into ${usageEntries} (id, user_id, period_start, kind, amount, resource_id)
        select ${id}, ${userId}, ${period.start.toISOString()}::timestamptz, 'provision', ${sandboxProvisionSeconds}, ${botId}
        from capacity
        where slots < ${usageLimits.sandboxSlots}
          and now() + interval '3 minutes' <= ${period.end.toISOString()}::timestamptz
          and ${usedInPeriod(userId, period.start, "sandbox")} + ${sandboxProvisionSeconds} <= ${usageLimits.sandboxSeconds}
        returning id
      )
      select (select id from reservation) as id, slots from capacity
    `),
  ])
  const row = result.rows[0]
  if (!row?.id)
    throw new UsageLimitError(
      row?.slots >= usageLimits.sandboxSlots
        ? usageErrors.slots
        : usageErrors.sandbox
    )
  return id
}

export async function reserveSandboxLease(
  userId: string,
  period: SubscriptionPeriod,
  sandboxId: string
): Promise<SandboxLease> {
  const id = nanoid()
  const [, result] = await db.batch([
    lockAccount(userId),
    db.execute<{ id: string; expires_at: string }>(sql`
      with current_lease as (
        select id, expires_at from ${usageEntries}
        where user_id = ${userId} and kind = 'sandbox' and resource_id = ${sandboxId} and settled_at is null
      ), reservation as (
        insert into ${usageEntries} (id, user_id, period_start, kind, amount, resource_id, expires_at)
        select ${id}, ${userId}, ${period.start.toISOString()}::timestamptz, 'sandbox',
          ${sandboxLeaseSeconds + sandboxStopAllowanceSeconds}, ${sandboxId}, now() + ${sandboxLeaseSeconds} * interval '1 second'
        where not exists (select 1 from current_lease)
          and now() + ${sandboxLeaseSeconds + sandboxStopAllowanceSeconds} * interval '1 second' <= ${period.end.toISOString()}::timestamptz
          and ${usedInPeriod(userId, period.start, "sandbox")} + ${sandboxLeaseSeconds + sandboxStopAllowanceSeconds} <= ${usageLimits.sandboxSeconds}
        returning id, expires_at
      )
      select * from current_lease union all select * from reservation
    `),
  ])
  const row = result.rows[0]
  if (!row) throw new UsageLimitError(usageErrors.sandbox)
  return { id: row.id, expiresAt: new Date(row.expires_at) }
}

export async function getOpenSandboxLease(id: string) {
  const [entry] = await db
    .select()
    .from(usageEntries)
    .where(
      and(
        eq(usageEntries.id, id),
        eq(usageEntries.kind, "sandbox"),
        isNull(usageEntries.settledAt)
      )
    )
  return entry
}

export function finishSandboxUsage(
  id: string,
  kind: Extract<UsageEntry["kind"], "sandbox" | "provision">
) {
  return db
    .update(usageEntries)
    .set({ settledAt: new Date() })
    .where(
      and(
        eq(usageEntries.id, id),
        eq(usageEntries.kind, kind),
        isNull(usageEntries.settledAt)
      )
    )
}

export async function readUsage(
  userId: string,
  period: SubscriptionPeriod | null
) {
  const totals = await db.execute<{
    ai: string
    sandbox: string
    slots: string
    now_ms: string
  }>(sql`
    select
      ${period ? usedInPeriod(userId, period.start, "ai") : sql`0`} as ai,
      ${period ? usedInPeriod(userId, period.start, "sandbox") : sql`0`} as sandbox,
      ${usedSandboxSlots(userId)} as slots,
      (extract(epoch from now()) * 1000)::bigint as now_ms
  `)
  const row = totals.rows[0]
  return {
    aiMicros: Number(row.ai),
    sandboxSeconds: Number(row.sandbox),
    sandboxSlots: Number(row.slots),
    now: Number(row.now_ms),
  }
}
