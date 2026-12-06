import "server-only"

import {
  DaytonaConflictError,
  DaytonaGoneError,
  DaytonaNotFoundError,
} from "@daytona/sdk"

import { botMemoryFile } from "@/lib/bot-memory"
import {
  daytona,
  openMeteredSandbox,
  sandboxIdleMinutes,
} from "@/lib/sandbox-access"
import type { SubscriptionPeriod } from "@/lib/subscription"

const noVncPort = 6080

export async function getDesktopWebSocketUrl(
  userId: string,
  period: SubscriptionPeriod,
  sandboxId: string
) {
  const { sandbox, expiresAt } = await openMeteredSandbox(
    userId,
    period,
    sandboxId
  )
  if (!(await sandbox.computerUse.getProcessStatus("novnc")).running) {
    await sandbox.computerUse.start()
  }

  const seconds = Math.min(
    300,
    Math.floor((expiresAt.getTime() - Date.now()) / 1000)
  )
  if (seconds <= 0) throw new Error("This sandbox session has ended.")
  const { url } = await sandbox.getSignedPreviewUrl(noVncPort, seconds)
  const socket = new URL("/websockify", url)
  socket.protocol = "wss:"
  return socket.toString()
}

export class SandboxProvisionError extends Error {
  constructor(
    readonly cleanedUp: boolean,
    cause: unknown
  ) {
    super("Could not provision the sandbox.", { cause })
  }
}

export async function createBotSandbox(botId: string) {
  const client = daytona.v0
  const name = `bot-${Buffer.from(botId).toString("hex")}`
  let sandboxId: string | undefined

  try {
    const sandbox = await client.create(
      {
        name,
        snapshot: "daytona-small",
        autoStopInterval: sandboxIdleMinutes,
        networkBlockAll: true,
        autoDeleteInterval: -1,
      },
      { timeout: 60 }
    )
    sandboxId = sandbox.id
    await sandbox.fs.uploadFile(Buffer.alloc(0), botMemoryFile, 10)
    await sandbox.stop(60)
    return sandboxId
  } catch (error) {
    // The create request can time out after Daytona has allocated the sandbox.
    let cleanedUp = false
    if (sandboxId || !(error instanceof DaytonaConflictError)) {
      try {
        await deleteBotSandbox(sandboxId ?? name)
        cleanedUp = true
      } catch {
        console.error("Could not clean up the failed Daytona sandbox.", {
          botId,
        })
      }
    }
    throw new SandboxProvisionError(cleanedUp, error)
  }
}

export async function deleteBotSandbox(sandboxId: string) {
  try {
    const sandbox = await daytona.v0.get(sandboxId)
    await sandbox.delete(60, true)
  } catch (error) {
    if (
      error instanceof DaytonaNotFoundError ||
      error instanceof DaytonaGoneError
    ) {
      return
    }
    throw error
  }
}
