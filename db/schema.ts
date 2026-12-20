import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
export const workspace = sqliteTable("workspace", {
  id: integer("id").primaryKey(),
  rev: integer("rev").notNull(),
  data: text("data").notNull(),
});
export const watch = sqliteTable("watch", {
  id: text("id").primaryKey(),
  body: text("body").notNull(),
});
