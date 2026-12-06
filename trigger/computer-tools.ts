import { randomUUID } from "node:crypto"

import { Daytona, DaytonaNotFoundError } from "@daytona/sdk"
import { tool } from "ai"
import { z } from "zod"

import { botMemoryFile } from "@/lib/bot-memory"
import { getChatBot } from "@/queries/chat-bot"

const coordinates = {
  x: z.number().int().nonnegative(),
  y: z.number().int().nonnegative(),
}
const path = z.string().min(1).max(1024)
const textLimit = 16_384

type Sandbox = Awaited<ReturnType<Daytona["v0"]["get"]>>

async function readTextFile(fs: Sandbox["fs"], path: string) {
  const info = await fs.getFileDetails(path)
  if (info.isDir || info.size > textLimit) {
    throw new Error("Choose a text file up to 16 KB.")
  }
  if (info.size === 0) return ""
  const stream = await fs.downloadFileStream(path, 10)
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of stream) {
    const bytes = Buffer.from(chunk)
    size += bytes.length
    if (size > textLimit) throw new Error("Choose a text file up to 16 KB.")
    chunks.push(bytes)
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks))
}

export function recallMemory(getSandboxId: () => string | null | undefined) {
  let memory: { id: string; text: string } | undefined

  return tool({
    description:
      "Privately recall saved notes from your own sandbox's MEMORY.md.",
    inputSchema: z.object({}),
    execute: async () => {
      const sandboxId = getSandboxId()
      if (!sandboxId) throw new Error("This bot has no sandbox.")

      const sandbox = await new Daytona().v0.get(sandboxId)
      if (sandbox.state !== "started") await sandbox.start(60)

      const text = await readTextFile(sandbox.fs, botMemoryFile).catch(
        (error) => {
          if (error instanceof DaytonaNotFoundError) return ""
          throw error
        }
      )
      memory = { id: randomUUID(), text }
      return { id: memory.id }
    },
    toModelOutput: ({ output }) => ({
      type: "text",
      value:
        memory && memory.id === output.id
          ? memory.text || "There are no saved notes."
          : "Earlier memory lookup expired. Recall again if needed.",
    }),
  })
}

const localCommands = {
  pwd: "pwd",
  whoami: "whoami",
  date: "date",
  ls: "ls -la",
  df: "df -h .",
} as const

export function computerTools(chatId: string) {
  async function openSandbox() {
    const sandboxId = (await getChatBot(chatId))?.bot?.sandboxId
    if (!sandboxId) throw new Error("This chat has no sandbox.")

    const sandbox = await new Daytona().v0.get(sandboxId)
    if (sandbox.state !== "started") await sandbox.start(60)
    if (!sandbox.networkBlockAll) {
      await sandbox.updateNetworkSettings({ networkBlockAll: true })
    }
    return sandbox
  }

  let sandbox: ReturnType<typeof openSandbox> | undefined
  const getSandbox = () => (sandbox ??= openSandbox())

  async function openDesktop() {
    const { computerUse } = await getSandbox()
    const status = await computerUse.getProcessStatus("xfce4")
    if (!status.running) await computerUse.start()
    return computerUse
  }

  let desktop: ReturnType<typeof openDesktop> | undefined
  const getDesktop = () => (desktop ??= openDesktop())

  async function captureScreen() {
    const { screenshot } = await (
      await getDesktop()
    ).screenshot.takeCompressed({
      format: "jpeg",
      quality: 70,
      showCursor: true,
    })
    const base64 = screenshot?.replace(/^data:image\/jpeg;base64,/, "")
    if (
      !base64 ||
      base64.length > 600_000 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)
    ) {
      throw new Error("The sandbox did not return a usable screenshot.")
    }
    return base64
  }

  // The UI and transcript receive a reference. Only model conversion sees the image.
  const privateScreens = new Map<string, string>()

  return {
    bash: tool({
      description: "Run an available local inspection command in the sandbox.",
      inputSchema: z.object({
        command: z.enum(["pwd", "whoami", "date", "ls", "df"]),
      }),
      execute: async ({ command }) => {
        const { exitCode, result } = await (
          await getSandbox()
        ).process.executeCommand(
          localCommands[command],
          undefined,
          undefined,
          10
        )
        return { exitCode, output: result.slice(0, textLimit) }
      },
    }),
    read_file: tool({
      description: "Read a UTF-8 text file in the sandbox.",
      inputSchema: z.object({ path }),
      execute: async ({ path }) => ({
        text: await readTextFile((await getSandbox()).fs, path),
      }),
    }),
    write_file: tool({
      description: "Create or replace a UTF-8 text file in the sandbox.",
      inputSchema: z.object({
        path,
        text: z
          .string()
          .refine((value) => Buffer.byteLength(value) <= textLimit),
      }),
      execute: async ({ path, text }) => {
        await (await getSandbox()).fs.uploadFile(Buffer.from(text), path, 10)
        return { path }
      },
    }),
    list_files: tool({
      description:
        "List the immediate contents of a sandbox directory. Use . for the working directory.",
      inputSchema: z.object({ path }),
      execute: async ({ path }) => {
        const files = await (await getSandbox()).fs.listFiles(path)
        return {
          entries: files
            .slice(0, 100)
            .map(({ name, isDir }) => ({ name, isDir })),
          truncated: files.length > 100,
        }
      },
    }),
    mouse_click: tool({
      description: "Click the sandbox desktop at screen coordinates.",
      inputSchema: z.object({
        ...coordinates,
        button: z.enum(["left", "middle", "right"]),
        doubleClick: z.boolean(),
      }),
      execute: async ({ x, y, button, doubleClick }) => {
        await (await getDesktop()).mouse.click(x, y, button, doubleClick)
        return { ok: true }
      },
    }),
    mouse_move: tool({
      description: "Move the pointer on the sandbox desktop.",
      inputSchema: z.object(coordinates),
      execute: async ({ x, y }) => (await getDesktop()).mouse.move(x, y),
    }),
    mouse_scroll: tool({
      description: "Scroll the sandbox desktop at screen coordinates.",
      inputSchema: z.object({
        ...coordinates,
        direction: z.enum(["up", "down", "left", "right"]),
        amount: z.number().int().min(1).max(20),
      }),
      execute: async ({ x, y, direction, amount }) => {
        const ok = await (
          await getDesktop()
        ).mouse.scroll(x, y, direction, amount)
        if (!ok) throw new Error("The desktop could not scroll.")
        return { ok }
      },
    }),
    keyboard_type: tool({
      description: "Type text into the focused sandbox desktop application.",
      inputSchema: z.object({ text: z.string().min(1).max(4096) }),
      execute: async ({ text }) => {
        await (await getDesktop()).keyboard.type(text)
        return { ok: true }
      },
    }),
    keyboard_press: tool({
      description:
        "Press a key on the sandbox desktop with optional modifiers. Use an empty array for no modifiers.",
      inputSchema: z.object({
        key: z.string().min(1).max(32),
        modifiers: z.array(z.enum(["ctrl", "alt", "shift", "super"])).max(4),
      }),
      execute: async ({ key, modifiers }) => {
        await (await getDesktop()).keyboard.press(key, modifiers)
        return { ok: true }
      },
    }),
    view_screen: tool({
      description:
        "Inspect the sandbox desktop privately to understand its state and choose coordinates.",
      inputSchema: z.object({}),
      execute: async () => {
        const imageId = randomUUID()
        privateScreens.set(imageId, await captureScreen())
        return { imageId }
      },
      toModelOutput: ({ output }) => {
        const data = privateScreens.get(output.imageId)
        return data
          ? {
              type: "content",
              value: [
                {
                  type: "file",
                  mediaType: "image/jpeg",
                  data: { type: "data", data },
                },
              ],
            }
          : {
              type: "text",
              value:
                "Earlier screen capture expired. Inspect the current screen if needed.",
            }
      },
    }),
    show_screen: tool({
      description:
        "Share a sandbox screenshot in the chat only when the user explicitly asks to see the screen.",
      inputSchema: z.object({}),
      execute: async () => ({
        screenshot: `data:image/jpeg;base64,${await captureScreen()}`,
      }),
      toModelOutput: () => ({
        type: "text",
        value: "A screenshot was shared in chat.",
      }),
    }),
  }
}
