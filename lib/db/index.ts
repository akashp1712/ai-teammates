import "server-only"

import { drizzle } from "drizzle-orm/neon-http"

import * as schema from "@/lib/db/schema"

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error("DATABASE_URL is required to connect to Neon")
}

export const db = drizzle(connectionString, { schema })
