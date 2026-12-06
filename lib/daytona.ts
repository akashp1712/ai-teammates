import "server-only"

import {
  Daytona,
  DaytonaConflictError,
  DaytonaGoneError,
  DaytonaNotFoundError,
} from "@daytona/sdk"

import { botMemoryFile } from "@/lib/bot-memory"

const daytona = new Daytona()
const noVncPort = 6080

export async function getDesktopWebSocketUrl(sandboxId: string) {
  const sandbox = await daytona.v0.get(sandboxId)
  if (sandbox.state !== "started") await sandbox.start(60)
  if (!(await sandbox.computerUse.getProcessStatus("novnc")).running) {
    await sandbox.computerUse.start()
  }

  const { url } = await sandbox.getSignedPreviewUrl(noVncPort, 3600)
  const socket = new URL("/websockify", url)
  socket.protocol = "wss:"
  return socket.toString()
}

export async function createBotSandbox(botId: string) {
  const client = daytona.v0
  const name = `bot-${Buffer.from(botId).toString("hex")}`
  let sandboxId: string | undefined

  try {
    const sandbox = await client.create({
      name,
      autoDeleteInterval: -1,
    })
    sandboxId = sandbox.id
    await sandbox.fs.uploadFile(Buffer.alloc(0), botMemoryFile, 10)
    await sandbox.stop()
    return sandboxId
  } catch (error) {
    // The create request can time out after Daytona has allocated the sandbox.
    if (sandboxId || !(error instanceof DaytonaConflictError)) {
      await deleteBotSandbox(sandboxId ?? name).catch(() => {
        console.error("Could not clean up the failed Daytona sandbox.", {
          botId,
        })
      })
    }
    throw error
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
