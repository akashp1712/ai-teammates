import { createOpenAI, openai } from "@ai-sdk/openai"
import { wrapLanguageModel } from "ai"
import { z } from "zod"

import type { SubscriptionPeriod } from "@/lib/subscription"
import { reserveAiUsage, settleAiUsage } from "@/lib/usage-ledger"

const modelId = "gpt-5.6-sol"
const maxInputTokens = 32_000
const maxOutputTokens = 2_048
// Conservative Standard rates in USD micros per token. Cache discounts are excluded.
const inputMicros = 10
const outputMicros = 30
const countingFields = [
  "model",
  "input",
  "instructions",
  "tools",
  "tool_choice",
  "parallel_tool_calls",
  "reasoning",
  "text",
  "truncation",
  "previous_response_id",
  "conversation",
]
const tokenCount = z.object({ input_tokens: z.number().int().nonnegative() })

export function meteredModel(userId: string, period: SubscriptionPeriod) {
  return wrapLanguageModel({
    model: openai.responses(modelId),
    middleware: {
      specificationVersion: "v4",
      wrapGenerate: async () => {
        throw new Error("This model requires a metered stream.")
      },
      wrapStream: async ({ params }) => {
        let reservationId: string | undefined
        const provider = createOpenAI({
          fetch: async (input, init) => {
            const url = new URL(String(input))
            if (
              reservationId ||
              url.pathname !== "/v1/responses" ||
              typeof init?.body !== "string"
            ) {
              throw new Error("Could not meter the AI request.")
            }

            const body = JSON.parse(init.body) as Record<string, unknown>
            const countBody = Object.fromEntries(
              countingFields.map((key) => [key, body[key]])
            )
            url.pathname += "/input_tokens"
            const count = await fetch(url, {
              ...init,
              body: JSON.stringify(countBody),
            })
            if (!count.ok)
              throw new Error("Could not count the AI request tokens.")
            const { input_tokens: inputTokens } = tokenCount.parse(
              await count.json()
            )
            if (inputTokens > maxInputTokens) {
              throw new Error(
                "This conversation exceeds the AI context limit. Start a fresh chat or shorten the request."
              )
            }

            reservationId = await reserveAiUsage(
              userId,
              period,
              inputTokens * inputMicros + maxOutputTokens * outputMicros
            )
            return fetch(input, init)
          },
        })

        const result = await provider
          .responses(modelId)
          .doStream({ ...params, maxOutputTokens })
        return {
          ...result,
          stream: result.stream.pipeThrough(
            new TransformStream({
              async transform(part, controller) {
                if (part.type === "finish" && reservationId) {
                  const input = part.usage.inputTokens.total
                  const output = part.usage.outputTokens.total
                  if (input !== undefined && output !== undefined) {
                    await settleAiUsage(
                      reservationId,
                      input * inputMicros + output * outputMicros
                    )
                  }
                }
                controller.enqueue(part)
              },
            })
          ),
        }
      },
    },
  })
}
