import { openai } from "@ai-sdk/openai"
import { chat } from "@trigger.dev/sdk/ai"
import { z } from "zod"

import { getChatBot } from "@/queries/chat-bot"

const incomingMessages = z.array(
  z.object({
    id: z.string(),
    role: z.literal("user"),
    parts: z
      .array(z.object({ type: z.literal("text"), text: z.string() }))
      .refine((parts) => parts.some((part) => part.text.trim())),
  })
)

export const chatAgent = chat.agent({
  id: "chat",
  onValidateMessages: ({ messages }) => incomingMessages.parse(messages),
  uiMessageStreamOptions: { onError: () => "Could not get a reply." },
  run: async ({ chatId, messages, signal, streamText }) => {
    const conversation = await getChatBot(chatId)
    if (!conversation) throw new Error("Chat not found.")

    const { bot } = conversation
    const instructions = bot
      ? [`You are ${bot.name}. Your job: ${bot.job}.`, bot.instructions]
          .filter(Boolean)
          .join("\n\n")
      : "You are a helpful assistant."

    return streamText({
      model: openai.chat("gpt-4.1-mini"),
      instructions,
      messages,
      providerOptions: { openai: { store: false } },
      abortSignal: signal,
    })
  },
})
