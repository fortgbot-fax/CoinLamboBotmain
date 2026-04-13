import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const tokenActionsTable = pgTable("token_actions", {
  id: serial("id").primaryKey(),
  mintAddress: text("mint_address").notNull(),
  actionType: text("action_type").notNull(),
  details: text("details").notNull(),
  txSignature: text("tx_signature"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTokenActionSchema = createInsertSchema(tokenActionsTable).omit({ id: true, createdAt: true });
export type InsertTokenAction = z.infer<typeof insertTokenActionSchema>;
export type TokenAction = typeof tokenActionsTable.$inferSelect;
