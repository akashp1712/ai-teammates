import { openai } from "@ai-sdk/openai"
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
} from "ai"
import { z } from "zod"

import { chatPromptSchema } from "@/lib/chat-validation"
import { getChat } from "@/queries/chat"

const chatRequestSchema = z.object({
  messages: z.array(
    z.object({
      id: z.string(),
      role: z.enum(["user", "assistant"]),
      parts: z.array(
        z.discriminatedUnion("type", [
          z.object({ type: z.literal("text"), text: z.string() }),
          z.object({ type: z.literal("step-start") }),
        ])
      ),
    })
  ),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ chatId: string }> }
) {
  const { chatId } = await params
  const chat = await getChat(chatId)
  if (!chat) return new Response("Chat not found.", { status: 404 })

  const parsed = chatRequestSchema.safeParse(
    await request.json().catch(() => null)
  )
  if (!parsed.success) {
    return new Response("Invalid chat messages.", { status: 400 })
  }

  const lastMessage = parsed.data.messages.at(-1)
  const text = lastMessage?.parts
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("")
  if (
    lastMessage?.role !== "user" ||
    !chatPromptSchema.safeParse({ text }).success
  ) {
    return new Response("Enter a message.", { status: 400 })
  }

  const { bot } = chat
  const instructions = bot
    ? [`You are ${bot.name}. Your job: ${bot.job}.`, bot.instructions]
        .filter(Boolean)
        .join("\n\n")
    : "You are a helpful assistant."

  const result = streamText({
    model: openai.chat("gpt-4.1-mini"),
    instructions,
    messages: await convertToModelMessages(parsed.data.messages),
    providerOptions: { openai: { store: false } },
    abortSignal: request.signal,
  })

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  })
}
