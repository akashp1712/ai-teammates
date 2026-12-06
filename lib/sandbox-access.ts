import { Daytona, DaytonaConflictError } from "@daytona/sdk"
import { idempotencyKeys, tasks } from "@trigger.dev/sdk"

import type { SubscriptionPeriod } from "@/lib/subscription"
import { reserveSandboxLease } from "@/lib/usage-ledger"
import type { stopSandboxLease } from "@/trigger/sandbox-lease"

export const sandboxIdleMinutes = 2
export const daytona = new Daytona()

export async function openMeteredSandbox(
  userId: string,
  period: SubscriptionPeriod,
  sandboxId: string
) {
  const sandbox = await daytona.v0.get(sandboxId)
  if (
    sandbox.cpu > 1 ||
    sandbox.memory > 1 ||
    sandbox.disk > 3 ||
    sandbox.gpu > 0 ||
    sandbox.sandboxClass !== "container"
  ) {
    throw new Error("This sandbox exceeds the Standard plan resource limits.")
  }

  const { id, expiresAt } = await reserveSandboxLease(userId, period, sandboxId)
  const stopKey = await idempotencyKeys.create(`sandbox-lease-${id}`, {
    scope: "global",
  })
  // Schedule the stop before handing out access or starting compute.
  await tasks.trigger<typeof stopSandboxLease>(
    "stop-sandbox-lease",
    { id },
    {
      idempotencyKey: stopKey,
      delay: expiresAt.getTime() > Date.now() ? expiresAt : undefined,
    }
  )
  if (expiresAt.getTime() - Date.now() < 90_000) {
    throw new Error("This sandbox session is ending. Try again after it stops.")
  }

  if (sandbox.autoStopInterval !== sandboxIdleMinutes) {
    await sandbox.setAutostopInterval(sandboxIdleMinutes)
  }
  if (!sandbox.networkBlockAll) {
    await sandbox.updateNetworkSettings({ networkBlockAll: true })
  }
  if (sandbox.state !== "started") {
    try {
      await sandbox.start(60)
    } catch (error) {
      if (!(error instanceof DaytonaConflictError)) throw error
      await sandbox.waitUntilStarted(60)
    }
  }
  return { sandbox, expiresAt }
}
