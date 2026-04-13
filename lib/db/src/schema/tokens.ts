import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const tokensTable = pgTable("tokens", {
  id: serial("id").primaryKey(),
  mintAddress: text("mint_address").notNull().unique(),
  name: text("name").notNull(),
  symbol: text("symbol").notNull(),
  totalSupply: text("total_supply").notNull(),
  description: text("description").notNull(),
  logoUrl: text("logo_url"),
  launchPlatform: text("launch_platform").notNull(),
  initialLiquidity: text("initial_liquidity").notNull(),
  creatorWallet: text("creator_wallet").notNull(),
  isLive: boolean("is_live").notNull().default(false),
  mintRevoked: boolean("mint_revoked").notNull().default(false),
  freezeRevoked: boolean("freeze_revoked").notNull().default(false),
  telegramChatId: text("telegram_chat_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTokenSchema = createInsertSchema(tokensTable).omit({ id: true, createdAt: true });
export type InsertToken = z.infer<typeof insertTokenSchema>;
export type Token = typeof tokensTable.$inferSelect;
