import { loadEnvConfig } from "@next/env"
import { defineConfig } from "drizzle-kit"

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production")

const databaseUrl = process.env.DATABASE_URL_UNPOOLED

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  dbCredentials: databaseUrl ? { url: databaseUrl } : undefined,
})
