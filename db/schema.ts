import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
export const reports = sqliteTable("reports", {
  id: text().primaryKey(),
  payload: text().notNull(),
  created: integer().notNull(),
});
export const leads = sqliteTable("leads", {
  id: text().primaryKey(),
  report: text().notNull(),
  email: text().notNull(),
  company: text(),
  role: text(),
  band: text(),
  intent: text().notNull(),
  created: integer().notNull(),
  sent: integer().default(0).notNull(),
});
export const quotas = sqliteTable("quotas", {
  bucket: text().primaryKey(),
  hits: integer().notNull(),
  expires: integer().notNull(),
});
