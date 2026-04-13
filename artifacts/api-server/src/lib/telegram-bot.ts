import TelegramBot from "node-telegram-bot-api";
import { logger } from "./logger";

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const WEBAPP_URL = process.env.REPLIT_DOMAINS
  ? `https://${process.env.REPLIT_DOMAINS.split(",")[0]}`
  : "https://localhost";

let bot: TelegramBot | null = null;

export function startBot() {
  if (!BOT_TOKEN) {
    logger.warn("TELEGRAM_BOT_TOKEN not set, bot will not start");
    return;
  }

  bot = new TelegramBot(BOT_TOKEN, { polling: true });

  bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    bot!.sendMessage(
      chatId,
      "Welcome to CoinLamboBot!\n\nCreate and manage Solana tokens directly from Telegram. Launch your token, track live market data, and manage liquidity — all in one place.\n\nTap \"Start App\" to begin!",
      {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "Start App",
                web_app: { url: WEBAPP_URL },
              },
            ],
            [
              {
                text: "How to Buy SOL",
                callback_data: "how_to_buy_sol",
              },
            ],
            [
              {
                text: "Help",
                callback_data: "help",
              },
            ],
          ],
        },
      }
    );
  });

  bot.on("callback_query", async (query) => {
    const chatId = query.message?.chat.id;
    if (!chatId) return;

    if (query.data === "how_to_buy_sol") {
      await bot!.sendMessage(
        chatId,
        "How to Buy SOL:\n\n1. Download a Solana wallet (Phantom, Solflare, or Trust Wallet)\n2. Create a new wallet and save your seed phrase\n3. Buy SOL from an exchange (Coinbase, Binance, Kraken)\n4. Send SOL to your wallet address\n5. You need minimum 0.3 SOL to create a token\n\nOnce you have SOL, tap Start App to create your token!",
        {
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "Start App",
                  web_app: { url: WEBAPP_URL },
                },
              ],
            ],
          },
        }
      );
    }

    if (query.data === "help") {
      await bot!.sendMessage(
        chatId,
        "CoinLamboBot Help:\n\nWhat can CoinLamboBot do?\n- Create Solana tokens instantly\n- Launch on Pump.fun or Raydium\n- Track live price, market cap, holders\n- Manage liquidity, burn tokens\n- Buy and sell your token\n- Revoke mint/freeze authority\n\nCommands (available after token launch):\n/addliquidity - Add liquidity to your token\n/removeliquidity - Remove liquidity\n/buy - Buy your token\n/sell - Sell your token\n/burn - Burn tokens\n/manage - Manage token settings\n/dashboard - View token stats",
        {
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "Start App",
                  web_app: { url: WEBAPP_URL },
                },
              ],
            ],
          },
        }
      );
    }

    if (query.data === "manage_revoke_mint") {
      await bot!.sendMessage(chatId, "To revoke mint authority, open the Mini App and go to Manage > Revoke Mint Authority.\n\nThis action is irreversible — no new tokens can ever be minted.", {
        reply_markup: {
          inline_keyboard: [
            [{ text: "Open Mini App", web_app: { url: `${WEBAPP_URL}/#/manage` } }],
          ],
        },
      });
    }

    if (query.data === "manage_revoke_freeze") {
      await bot!.sendMessage(chatId, "To revoke freeze authority, open the Mini App and go to Manage > Revoke Freeze Authority.\n\nThis action is irreversible — token accounts can never be frozen.", {
        reply_markup: {
          inline_keyboard: [
            [{ text: "Open Mini App", web_app: { url: `${WEBAPP_URL}/#/manage` } }],
          ],
        },
      });
    }

    if (query.data === "manage_update_metadata") {
      await bot!.sendMessage(chatId, "To update token metadata, open the Mini App:", {
        reply_markup: {
          inline_keyboard: [
            [{ text: "Open Mini App", web_app: { url: `${WEBAPP_URL}/#/manage` } }],
          ],
        },
      });
    }

    await bot!.answerCallbackQuery(query.id);
  });

  bot.onText(/\/addliquidity/, (msg) => {
    const chatId = msg.chat.id;
    bot!.sendMessage(chatId, "Add Liquidity\n\nChoose an option:", {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "Do It Here", callback_data: "add_liq_here" },
            { text: "Open Mini App", web_app: { url: `${WEBAPP_URL}/#/manage` } },
          ],
        ],
      },
    });
  });

  bot.onText(/\/removeliquidity/, (msg) => {
    const chatId = msg.chat.id;
    bot!.sendMessage(chatId, "Remove Liquidity\n\nChoose an option:", {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "Do It Here", callback_data: "remove_liq_here" },
            { text: "Open Mini App", web_app: { url: `${WEBAPP_URL}/#/manage` } },
          ],
        ],
      },
    });
  });

  bot.onText(/\/buy/, (msg) => {
    const chatId = msg.chat.id;
    bot!.sendMessage(chatId, "Buy Token\n\nChoose an option:", {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "Do It Here", callback_data: "buy_here" },
            { text: "Open Mini App", web_app: { url: `${WEBAPP_URL}/#/dashboard` } },
          ],
        ],
      },
    });
  });

  bot.onText(/\/sell/, (msg) => {
    const chatId = msg.chat.id;
    bot!.sendMessage(chatId, "Sell Token\n\nChoose an option:", {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "Do It Here", callback_data: "sell_here" },
            { text: "Open Mini App", web_app: { url: `${WEBAPP_URL}/#/dashboard` } },
          ],
        ],
      },
    });
  });

  bot.onText(/\/burn/, (msg) => {
    const chatId = msg.chat.id;
    bot!.sendMessage(chatId, "Burn Tokens\n\nChoose an option:", {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "Do It Here", callback_data: "burn_here" },
            { text: "Open Mini App", web_app: { url: `${WEBAPP_URL}/#/manage` } },
          ],
        ],
      },
    });
  });

  bot.onText(/\/manage/, (msg) => {
    const chatId = msg.chat.id;
    bot!.sendMessage(chatId, "Manage Token\n\nChoose an option:", {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "Revoke Mint Authority", callback_data: "manage_revoke_mint" },
          ],
          [
            { text: "Revoke Freeze Authority", callback_data: "manage_revoke_freeze" },
          ],
          [
            { text: "Update Metadata", callback_data: "manage_update_metadata" },
          ],
          [
            { text: "Open Mini App", web_app: { url: `${WEBAPP_URL}/#/manage` } },
          ],
        ],
      },
    });
  });

  bot.onText(/\/dashboard/, (msg) => {
    const chatId = msg.chat.id;
    bot!.sendMessage(chatId, "View your token dashboard:", {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "Open Dashboard", web_app: { url: `${WEBAPP_URL}/#/dashboard` } },
          ],
        ],
      },
    });
  });

  bot.on("callback_query", async (query) => {
    const chatId = query.message?.chat.id;
    if (!chatId) return;

    if (query.data === "add_liq_here") {
      await bot!.sendMessage(chatId, "How much SOL would you like to add as liquidity?\n\nReply with an amount (e.g., 1.5)");
    }
    if (query.data === "remove_liq_here") {
      await bot!.sendMessage(chatId, "What percentage of liquidity would you like to remove?\n\nReply with a percentage (e.g., 50)");
    }
    if (query.data === "buy_here") {
      await bot!.sendMessage(chatId, "How much SOL would you like to spend?\n\nReply with an amount (e.g., 0.5)");
    }
    if (query.data === "sell_here") {
      await bot!.sendMessage(chatId, "What percentage of your tokens would you like to sell?\n\nReply with a percentage (e.g., 25)");
    }
    if (query.data === "burn_here") {
      await bot!.sendMessage(chatId, "How many tokens would you like to burn?\n\nReply with an amount (e.g., 1000000)");
    }
  });

  logger.info("Telegram bot started");
}

export function getBot() {
  return bot;
}
