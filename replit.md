# CoinLamboBot

## Overview

A Telegram bot + Solana Mini App for creating and managing Solana tokens. The bot acts as the door, the Mini App acts as the room.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite (artifacts/miniapp)
- **Telegram bot**: node-telegram-bot-api
- **Blockchain**: @solana/web3.js, @solana/wallet-adapter-react

## Architecture

- `artifacts/api-server` — Express API server + Telegram bot (node-telegram-bot-api, polling mode)
- `artifacts/miniapp` — React + Vite Mini App (dark crypto trading terminal)
- `lib/db` — PostgreSQL schema: `tokens`, `token_actions` tables
- `lib/api-spec` — OpenAPI spec (source of truth)
- `lib/api-client-react` — Generated React Query hooks
- `lib/api-zod` — Generated Zod validation schemas

## Mini App Pages

- `/` (Connect) — Wallet connection, 0.3 SOL requirement, shows existing tokens
- `/create` (Create Token) — Token creation form
- `/dashboard` (Dashboard) — Live price chart, market cap, holders, 24h volume, 2x/5x/10x tracker, tx feed
- `/manage` (Manage Token) — Revoke mint/freeze, update metadata, burn, add/remove liquidity, buy/sell

## Bot Commands

- `/start` — Welcome message with Start App, How to Buy SOL, Help buttons
- `/addliquidity`, `/removeliquidity`, `/buy`, `/sell`, `/burn`, `/manage`, `/dashboard` — Each offers "Do It Here" or "Open Mini App"

## Key Environment Variables

- `TELEGRAM_BOT_TOKEN` — Telegram bot token from BotFather
- `HELIUS_API_KEY` — Helius RPC + data API key
- `DATABASE_URL` — PostgreSQL connection string
- `SESSION_SECRET` — Session secret

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server + bot locally

## Live Data Sources

- **DexScreener API** — price, market cap, volume (no key needed)
- **Helius RPC** — holders count, transaction history
