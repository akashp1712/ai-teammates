"use client"

import { useChat } from "@ai-sdk/react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  useLoadTranscript,
  useTriggerChatTransport,
} from "@trigger.dev/sdk/chat/react"
import {
  getToolName,
  isToolUIPart,
  type ToolUIPart,
  type DynamicToolUIPart,
  type UIMessage,
} from "ai"
import { ArrowRightLeftIcon, ChevronDownIcon, TerminalIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useId, useState } from "react"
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
import {
  PromptInputSelect,
  PromptInputSelectContent,
  PromptInputSelectItem,
  PromptInputSelectTrigger,
  PromptInputSelectValue,
} from "@/components/ai-elements/prompt-input-select"
import { ChatAvatar } from "@/components/chat-avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SelectGroup } from "@/components/ui/select"
import { usePaidAccess } from "@/hooks/use-paid-access"
import { upgradeRequired } from "@/lib/billing"
import { isUsageError } from "@/lib/usage-limits"
import {
  chatPromptSchema,
  chatTurnDataSchema,
  type ChatBotOption,
} from "@/lib/chat-validation"
import type { chatAgent } from "@/trigger/chat"

type ChatConversationProps = {
  chatId: string
  name: string
  groupMembers?: ChatBotOption[]
  groupBots?: ChatBotOption[]
}

const toolLabels: Record<string, string> = {
  bash: "Run command",
  read_file: "Read file",
  write_file: "Write file",
  list_files: "List files",
  mouse_click: "Click",
  mouse_move: "Move pointer",
  mouse_scroll: "Scroll",
  keyboard_type: "Type text",
  keyboard_press: "Press key",
  show_screen: "Show screen",
  hand_off: "Hand off",
}

function MessageBotBadge({ bot }: { bot: ChatBotOption }) {
  return (
    <Badge
      variant="secondary"
      className="mr-1.5 max-w-32 align-baseline"
      title={bot.name}
    >
      <ChatAvatar seed={bot.avatar} className="size-3.5 shrink-0" />
      <span className="min-w-0 truncate">{bot.name}</span>
    </Badge>
  )
}

function ChatTool({ part }: { part: ToolUIPart | DynamicToolUIPart }) {
  const name = getToolName(part)
  if (part.state === "output-error" && isUsageError(part.errorText)) {
    return (
      <FieldError>
        {part.errorText}{" "}
        <Link className="underline" href="/usage">
          View usage
        </Link>
      </FieldError>
    )
  }
  if (name === "view_screen" || name === "recall_memory") return null

  const output = part.state === "output-available" ? part.output : undefined
  if (
    name === "hand_off" &&
    output !== null &&
    typeof output === "object" &&
    "from" in output &&
    "to" in output &&
    typeof output.from === "string" &&
    typeof output.to === "string"
  ) {
    return (
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <ArrowRightLeftIcon aria-hidden="true" className="size-3 shrink-0" />
        <span>
          {output.from} handed off to {output.to}
        </span>
      </p>
    )
  }
  const screenshot =
    name === "show_screen" &&
    typeof output === "object" &&
    output !== null &&
    "screenshot" in output &&
    typeof output.screenshot === "string" &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(output.screenshot)
      ? output.screenshot
      : undefined
  const failed = part.state === "output-error" || part.state === "output-denied"
  const status = failed
    ? "Failed"
    : part.state === "output-available"
      ? "Done"
      : part.state === "input-streaming"
        ? "Preparing"
        : "Running"

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Collapsible className="min-w-0 rounded-lg border">
        <CollapsibleTrigger
          render={<Button variant="ghost" size="sm" />}
          className="w-full justify-start"
        >
          <TerminalIcon data-icon="inline-start" />
          {toolLabels[name] ?? name}
          <Badge variant="secondary" className="ml-auto">
            {status}
          </Badge>
          <ChevronDownIcon data-icon="inline-end" />
        </CollapsibleTrigger>
        <CollapsibleContent className="flex flex-col gap-2 px-3 pb-3 text-xs">
          {part.input !== undefined && part.state !== "input-streaming" && (
            <div className="flex flex-col gap-1">
              <p className="font-medium">Input</p>
              <pre className="max-h-48 overflow-auto wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                {JSON.stringify(part.input, null, 2)}
              </pre>
            </div>
          )}
          {output !== undefined && name !== "show_screen" && (
            <div className="flex flex-col gap-1">
              <p className="font-medium">Result</p>
              <pre className="max-h-48 overflow-auto wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                {JSON.stringify(output, null, 2)}
              </pre>
            </div>
          )}
          {failed && (
            <p className="text-destructive">
              The tool could not complete this action.
            </p>
          )}
        </CollapsibleContent>
      </Collapsible>
      {screenshot && (
        <Image
          src={screenshot}
          alt="Screenshot of the bot’s sandbox desktop"
          width={1280}
          height={720}
          unoptimized
          className="h-auto w-full rounded-lg border"
        />
      )}
    </div>
  )
}

export function ChatConversation({
  chatId,
  name,
  groupMembers,
  groupBots,
}: ChatConversationProps) {
  const [selectedBotId, setSelectedBotId] = useState<string>()
  const selectedBot =
    groupMembers?.find((bot) => bot.id === selectedBotId) ?? groupMembers?.[0]
  const transport = useTriggerChatTransport<typeof chatAgent>({
    task: "chat",
    accessToken: ({ chatId }) => mintChatAccessToken(chatId),
    startSession: ({ chatId, clientData }) =>
      startChatSession(chatId, clientData),
    clientData: { botId: selectedBot?.id },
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
      groupMembers={groupMembers}
      groupBots={groupBots}
      selectedBot={selectedBot}
      onBotChange={setSelectedBotId}
      initialMessages={messages}
      transport={transport}
    />
  )
}

function ChatView({
  chatId,
  name,
  groupMembers,
  groupBots,
  selectedBot,
  onBotChange,
  initialMessages,
  transport,
}: ChatConversationProps & {
  initialMessages: UIMessage[]
  transport: ReturnType<typeof useTriggerChatTransport>
  selectedBot?: ChatBotOption
  onBotChange: (botId: string) => void
}) {
  const { checkAccess, showUpgrade } = usePaidAccess()
  const inputId = useId()
  const form = useForm<z.infer<typeof chatPromptSchema>>({
    resolver: zodResolver(chatPromptSchema),
    defaultValues: { text: "" },
  })
  const { messages, sendMessage, status, error, stop } = useChat({
    id: chatId,
    messages: initialMessages,
    transport,
    onError: (error) => {
      if (error.message === upgradeRequired.error) showUpgrade()
    },
    onFinish: ({ isError, isDisconnect }) => {
      if (!isError && !isDisconnect) form.reset()
    },
  })
  const { errors, isSubmitting } = form.formState
  const isPending = status === "submitted" || status === "streaming"
  const isBusy = isPending || isSubmitting
  const canSend = !groupMembers || !!selectedBot
  const errorId = `${inputId}-error`

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
      <Conversation className="min-h-0" aria-label="Chat messages">
        <ConversationContent scrollClassName="overscroll-contain">
          {messages.length === 0 && (
            <ConversationEmptyState
              title={`Chat with ${name}`}
              description=""
            />
          )}
          {messages.map((message) => {
            const metadata = chatTurnDataSchema.safeParse(message.metadata)
            const messageBot = metadata.success
              ? (groupBots ?? groupMembers)?.find(
                  (bot) => bot.id === metadata.data.botId
                )
              : undefined
            const firstTextPart = messageBot
              ? message.parts.findIndex(
                  (part) => part.type === "text" && part.text.trim()
                )
              : -1
            return (
              <Message key={message.id} from={message.role}>
                {(message.role === "user" || !messageBot) && (
                  <span className="sr-only">
                    {message.role === "user" ? "You" : name}
                  </span>
                )}
                <MessageContent>
                  {message.parts.map((part, index) => {
                    if (isToolUIPart(part)) {
                      return <ChatTool key={part.toolCallId} part={part} />
                    }
                    if (part.type !== "text") return null

                    if (
                      messageBot &&
                      index === firstTextPart &&
                      message.role === "assistant"
                    ) {
                      return (
                        <div key={index}>
                          <MessageBotBadge bot={messageBot} />
                          <MessageResponse className="contents [&>:is(p,h1,h2,h3,h4,h5,h6):first-child]:inline">
                            {part.text}
                          </MessageResponse>
                        </div>
                      )
                    }

                    return message.role === "assistant" ? (
                      <MessageResponse key={index}>{part.text}</MessageResponse>
                    ) : (
                      <p
                        key={index}
                        className="wrap-anywhere whitespace-pre-wrap"
                      >
                        {messageBot && index === firstTextPart && (
                          <MessageBotBadge bot={messageBot} />
                        )}
                        {part.text}
                      </p>
                    )
                  })}
                </MessageContent>
              </Message>
            )
          })}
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
          if (isPending || !canSend || !checkAccess()) return

          const failedMessage = error
            ? messages.findLast((message) => message.role === "user")
            : undefined
          const metadata = selectedBot ? { botId: selectedBot.id } : undefined
          await sendMessage(
            { text, messageId: failedMessage?.id, metadata },
            metadata ? { metadata } : undefined
          )
        })}
      >
        <FieldGroup className="gap-2">
          <div className="flex items-start gap-2">
            {groupMembers && selectedBot && (
              <PromptInputSelect
                value={selectedBot.id}
                onValueChange={(value) => {
                  if (value) onBotChange(value)
                }}
                disabled={isBusy}
              >
                <PromptInputSelectTrigger
                  aria-label="Choose a bot"
                  className="max-w-32 sm:max-w-44"
                >
                  <PromptInputSelectValue>
                    <ChatAvatar
                      seed={selectedBot.avatar}
                      className="size-4 shrink-0"
                    />
                    <span className="truncate">{selectedBot.name}</span>
                  </PromptInputSelectValue>
                </PromptInputSelectTrigger>
                <PromptInputSelectContent
                  side="top"
                  align="start"
                  alignItemWithTrigger={false}
                >
                  <SelectGroup>
                    {groupMembers.map((bot) => (
                      <PromptInputSelectItem key={bot.id} value={bot.id}>
                        <ChatAvatar
                          seed={bot.avatar}
                          className="size-4 shrink-0"
                        />
                        {bot.name}
                      </PromptInputSelectItem>
                    ))}
                  </SelectGroup>
                </PromptInputSelectContent>
              </PromptInputSelect>
            )}
            <Field data-invalid={!!errors.text} data-disabled={isBusy}>
              <FieldLabel htmlFor={inputId} className="sr-only">
                Message
              </FieldLabel>
              <Input
                id={inputId}
                placeholder={`Message ${selectedBot?.name ?? name}`}
                disabled={isBusy || !canSend}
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
              <Button type="submit" disabled={isBusy || !canSend}>
                Send
              </Button>
            )}
          </div>
          {!canSend && <FieldError>This group has no bots.</FieldError>}
          {error && (
            <FieldError>
              {isUsageError(error.message) ? (
                <>
                  {error.message}{" "}
                  <Link className="underline" href="/usage">
                    View usage
                  </Link>
                </>
              ) : (
                "Could not get a reply. Try again."
              )}
            </FieldError>
          )}
        </FieldGroup>
      </form>
    </div>
  )
}
