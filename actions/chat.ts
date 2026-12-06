"use server"

import { notFound } from "next/navigation"
import { auth } from "@trigger.dev/sdk"
import { chat, defaultStorage } from "@trigger.dev/sdk/ai"

import { getDesktopWebSocketUrl } from "@/lib/daytona"
import { getChat } from "@/queries/chat"
import type { chatAgent } from "@/trigger/chat"

const startSession = chat.createStartSessionAction<typeof chatAgent>("chat")
const loadTranscript = chat.createLoadTranscriptAction(defaultStorage)

export async function loadChatDesktop(
  chatId: string
): Promise<{ socketUrl: string } | { error: string }> {
  const chat = await getChat(chatId)
  if (!chat?.sandboxId) return { error: "This chat has no desktop." }

  try {
    return { socketUrl: await getDesktopWebSocketUrl(chat.sandboxId) }
  } catch {
    return { error: "Could not connect to the desktop." }
  }
}

export async function startChatSession(chatId: string) {
  if (!(await getChat(chatId))) notFound()

  return startSession({ chatId })
}

export async function mintChatAccessToken(chatId: string) {
  if (!(await getChat(chatId))) notFound()

  return auth.createPublicToken({
    scopes: { read: { sessions: chatId }, write: { sessions: chatId } },
    expirationTime: "1h",
  })
}

export async function loadChatTranscript({ chatId }: { chatId: string }) {
  if (!(await getChat(chatId))) notFound()

  const { messages, cursors } = await loadTranscript({ chatId })
  return { messages, cursors }
}
