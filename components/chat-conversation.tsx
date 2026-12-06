"use client"

import { useChat } from "@ai-sdk/react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  useLoadTranscript,
  useTriggerChatTransport,
} from "@trigger.dev/sdk/chat/react"
import type { UIMessage } from "ai"
import { useId } from "react"
import { useForm } from "react-hook-form"
import type { z } from "zod"

import {
  loadChatTranscript,
  mintChatAccessToken,
  startChatSession,
} from "@/actions/chat"
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation"
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { chatPromptSchema } from "@/lib/chat-validation"
import type { chatAgent } from "@/trigger/chat"

type ChatConversationProps = {
  chatId: string
  name: string
}

export function ChatConversation({ chatId, name }: ChatConversationProps) {
  const transport = useTriggerChatTransport<typeof chatAgent>({
    task: "chat",
    accessToken: ({ chatId }) => mintChatAccessToken(chatId),
    startSession: ({ chatId }) => startChatSession(chatId),
  })
  const { messages, isLoading, error } = useLoadTranscript(
    chatId,
    loadChatTranscript,
    { transport }
  )

  if (isLoading) {
    return <p className="p-4 text-sm text-muted-foreground">Loading chat…</p>
  }

  if (error) {
    return <FieldError className="p-4">Could not load this chat.</FieldError>
  }

  return (
    <ChatView
      chatId={chatId}
      name={name}
      initialMessages={messages}
      transport={transport}
    />
  )
}

function ChatView({
  chatId,
  name,
  initialMessages,
  transport,
}: ChatConversationProps & {
  initialMessages: UIMessage[]
  transport: ReturnType<typeof useTriggerChatTransport>
}) {
  const inputId = useId()
  const form = useForm<z.infer<typeof chatPromptSchema>>({
    resolver: zodResolver(chatPromptSchema),
    defaultValues: { text: "" },
  })
  const { messages, sendMessage, status, error, stop } = useChat({
    id: chatId,
    messages: initialMessages,
    transport,
    onFinish: ({ isError, isDisconnect }) => {
      if (!isError && !isDisconnect) form.reset()
    },
  })
  const { errors, isSubmitting } = form.formState
  const isPending = status === "submitted" || status === "streaming"
  const isBusy = isPending || isSubmitting
  const errorId = `${inputId}-error`

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
      <Conversation className="min-h-0" aria-label="Chat messages">
        <ConversationContent>
          {messages.length === 0 && (
            <ConversationEmptyState
              title={`Chat with ${name}`}
              description=""
            />
          )}
          {messages.map((message) => (
            <Message key={message.id} from={message.role}>
              <span className="sr-only">
                {message.role === "user" ? "You" : name}
              </span>
              <MessageContent>
                {message.parts.map((part, index) => {
                  if (part.type !== "text") return null

                  return message.role === "assistant" ? (
                    <MessageResponse key={index}>{part.text}</MessageResponse>
                  ) : (
                    <p
                      key={index}
                      className="wrap-anywhere whitespace-pre-wrap"
                    >
                      {part.text}
                    </p>
                  )
                })}
              </MessageContent>
            </Message>
          ))}
          {status === "submitted" && (
            <p className="text-sm text-muted-foreground">
              Waiting for a reply…
            </p>
          )}
        </ConversationContent>
        <ConversationScrollButton aria-label="Scroll to latest message" />
      </Conversation>

      <form
        className="shrink-0 p-4"
        noValidate
        onSubmit={form.handleSubmit(async ({ text }) => {
          if (isPending) return

          const failedMessage = error
            ? messages.findLast((message) => message.role === "user")
            : undefined
          await sendMessage({ text, messageId: failedMessage?.id })
        })}
      >
        <FieldGroup className="gap-2">
          <div className="flex items-start gap-2">
            <Field data-invalid={!!errors.text} data-disabled={isBusy}>
              <FieldLabel htmlFor={inputId} className="sr-only">
                Message
              </FieldLabel>
              <Input
                id={inputId}
                placeholder={`Message ${name}`}
                disabled={isBusy}
                aria-invalid={!!errors.text}
                aria-describedby={errors.text ? errorId : undefined}
                {...form.register("text")}
              />
              <FieldError id={errorId} errors={[errors.text]} />
            </Field>
            {isPending ? (
              <Button
                variant="outline"
                type="button"
                onClick={() => void stop()}
              >
                Stop
              </Button>
            ) : (
              <Button type="submit" disabled={isBusy}>
                Send
              </Button>
            )}
          </div>
          {error && <FieldError>Could not get a reply. Try again.</FieldError>}
        </FieldGroup>
      </form>
    </div>
  )
}
