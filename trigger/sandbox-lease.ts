import { DaytonaGoneError, DaytonaNotFoundError } from "@daytona/sdk"
import { schemaTask, wait } from "@trigger.dev/sdk"
import { z } from "zod"

import { daytona } from "@/lib/sandbox-access"
import { finishSandboxUsage, getOpenSandboxLease } from "@/lib/usage-ledger"

export const stopSandboxLease = schemaTask({
  id: "stop-sandbox-lease",
  schema: z.object({ id: z.string() }),
  retry: { maxAttempts: 8, minTimeoutInMs: 1000, maxTimeoutInMs: 30_000 },
  run: async ({ id }) => {
    const entry = await getOpenSandboxLease(id)
    if (!entry?.resourceId || !entry.expiresAt) return
    if (entry.expiresAt.getTime() > Date.now())
      await wait.until({ date: entry.expiresAt })

    try {
      const sandbox = await daytona.v0.get(entry.resourceId)
      if (sandbox.state !== "stopped" && sandbox.state !== "archived")
        await sandbox.stop(60)
    } catch (error) {
      if (!(
        error instanceof DaytonaNotFoundError ||
        error instanceof DaytonaGoneError
      ))
        throw error
    }
    await finishSandboxUsage(id, "sandbox")
  },
})
