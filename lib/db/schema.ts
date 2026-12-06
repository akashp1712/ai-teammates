import { relations, sql } from "drizzle-orm"
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core"
import { nanoid } from "nanoid"

export const bots = pgTable(
  "bots",
  {
    id: text("id").primaryKey().$defaultFn(nanoid),
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
    avatar: text("avatar").notNull().$defaultFn(nanoid),
    job: text("job").notNull(),
    instructions: text("instructions"),
    sandboxId: text("sandbox_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("bots_user_id_idx").on(table.userId)]
)

export const chatKind = pgEnum("chat_kind", ["direct", "group"])

export const chats = pgTable(
  "chats",
  {
    id: text("id").primaryKey().$defaultFn(nanoid),
    userId: text("user_id").notNull(),
    kind: chatKind("kind").notNull().default("direct"),
    directBotId: text("direct_bot_id").references(() => bots.id, {
      onDelete: "cascade",
    }),
    name: text("name"),
    lastMessagePreview: text("last_message_preview"),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("chats_user_id_idx").on(table.userId),
    index("chats_direct_bot_id_idx").on(table.directBotId),
    check(
      "chats_direct_bot_check",
      sql`(${table.kind} = 'direct') = (${table.directBotId} IS NOT NULL)`
    ),
    check(
      "chats_direct_name_check",
      sql`${table.kind} <> 'direct' OR ${table.name} IS NULL`
    ),
  ]
)

export const chatMembers = pgTable(
  "chat_members",
  {
    chatId: text("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    botId: text("bot_id")
      .notNull()
      .references(() => bots.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.chatId, table.botId] }),
    index("chat_members_bot_id_idx").on(table.botId),
  ]
)

// Reservations lock one row per account before checking the ledger.
export const usageAccounts = pgTable("usage_accounts", {
  userId: text("user_id").primaryKey(),
})

export const usageKind = pgEnum("usage_kind", ["ai", "sandbox", "provision"])

export const usageEntries = pgTable(
  "usage_entries",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => usageAccounts.userId),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    kind: usageKind("kind").notNull(),
    amount: integer("amount").notNull(),
    resourceId: text("resource_id"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    settledAt: timestamp("settled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("usage_entries_period_idx").on(
      table.userId,
      table.periodStart,
      table.kind
    ),
    index("usage_entries_open_idx")
      .on(table.userId, table.kind)
      .where(sql`${table.settledAt} is null`),
    uniqueIndex("usage_entries_open_sandbox_idx")
      .on(table.resourceId)
      .where(sql`${table.kind} = 'sandbox' and ${table.settledAt} is null`),
    check("usage_entries_amount_nonnegative", sql`${table.amount} >= 0`),
  ]
)

export const chatsRelations = relations(chats, ({ many, one }) => ({
  directBot: one(bots, {
    fields: [chats.directBotId],
    references: [bots.id],
  }),
  members: many(chatMembers),
}))

export const botsRelations = relations(bots, ({ many }) => ({
  directChats: many(chats),
  chatMemberships: many(chatMembers),
}))

export const chatMembersRelations = relations(chatMembers, ({ one }) => ({
  chat: one(chats, {
    fields: [chatMembers.chatId],
    references: [chats.id],
  }),
  bot: one(bots, {
    fields: [chatMembers.botId],
    references: [bots.id],
  }),
}))
