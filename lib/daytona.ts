import "server-only"

import {
  Daytona,
  DaytonaConflictError,
  DaytonaGoneError,
  DaytonaNotFoundError,
} from "@daytona/sdk"

const daytona = new Daytona()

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
