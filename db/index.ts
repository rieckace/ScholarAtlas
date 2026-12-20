import { env } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export function getDb() {
  const DB = (env as unknown as { DB: D1Database }).DB;
  if (!DB) {
    throw new Error("D1 database binding DB is missing.");
  }

  return drizzle(DB, { schema });
}
