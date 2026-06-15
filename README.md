# SignalNest Bot

A Telegram trading and sniper bot built with grammY and MongoDB. It provides wallet onboarding, buy and sell flows, sniper job management, settings, balance and position tracking, and safety checks before simulated execution.

## Features

- Telegram-first command and button UX
- Wallet flows for create, import, connect, and switch
- Buy, sell, snipe, balance, positions, settings, and snipes commands
- Safety rails for max trade percent, max buy, low liquidity, risky tokens, and big-buy confirmation
- MongoDB-backed user state, wallets metadata, settings, positions, sniper jobs, orders, transactions, and memory
- Single-process polling bot with background loops for sniper checks and transaction reconciliation
- Structured logs and graceful startup behavior for deployment

## Architecture overview

- `src/index.js`: guarded startup, env sanity logs, polling runner, restart/backoff loop, process-level error handlers
- `src/bot.js`: grammY bot creation, session middleware, command registration, callback handlers, and text catch-all routing
- `src/commands/*.js`: public Telegram commands
- `src/commands/loader.js`: command auto-loader
- `src/features/callbacks.js`: inline button and confirmation handlers
- `src/features/agent.js`: non-command chat help agent
- `src/lib/*`: config, logging, db, memory, bot profile, crypto, utils
- `src/repositories/*`: Mongo persistence helpers
- `src/services/*`: wallet, pricing, risk, trade, position, sniper services
- `src/jobs/*`: in-process background loops

## Setup

### Prerequisites

- Node.js 18+
- Telegram bot token
- MongoDB connection string recommended
- Optional encryption key for wallet secret protection

### Install

bash
npm install


### Configure

Copy `.env.sample` to `.env` and set values.

Required:

- `TELEGRAM_BOT_TOKEN`: Telegram bot token

Recommended:

- `MONGODB_URI`: MongoDB connection string for durable state and memory
- `WALLET_ENCRYPTION_KEY`: 32+ char secret used to encrypt imported wallet material

Optional:

- `DEFAULT_CHAIN`: chain label shown in UX, default `solana`
- `RPC_URL`: optional RPC endpoint label/reference used by adapter stubs
- `SNIPER_POLL_MS`: sniper loop interval, default `15000`
- `TX_RECONCILE_POLL_MS`: transaction reconcile loop interval, default `20000`
- `MEMORY_LOG_INTERVAL_MS`: memory log interval, default `60000`
- `AI_TIMEOUT_MS`: AI timeout for help-agent mode, default `600000`
- `COOKMYBOTS_AI_ENDPOINT`: optional AI gateway base URL
- `COOKMYBOTS_AI_KEY`: optional AI gateway key

## Run

bash
npm run dev


Production:

bash
npm run build
npm start


## Commands

- `/start` — welcome, menu, and setup shortcuts
- `/help` — concise usage help
- `/wallet` — wallet menu and active wallet status
- `/buy <token> [amount]` — preview and confirm a buy
- `/sell <token> <amount|percent>` — preview and confirm a sell
- `/snipe <token>` — create a snipe job using current defaults
- `/balance` — show wallet balance and holdings summary
- `/positions` — list open positions and PnL
- `/settings` — show current defaults and settings menu
- `/snipes` — list sniper jobs
- `/reset` — clear long-term chat memory for this user

## Integrations

### Telegram

Uses grammY with long polling via `@grammyjs/runner`.

### MongoDB

Collections used:

- `memory_messages`
- `users`
- `wallets`
- `settings`
- `sniperJobs`
- `positions`
- `orders`
- `transactions`
- `riskEvents`
- `tokenCache`

Indexes created on startup only for app fields, never `_id`.

### AI Gateway

Optional help-agent calls use CookMyBots AI Gateway. The code reads normalized responses from `response.output.*` only.

## Database notes

- Updates never overwrite `createdAt`
- Upserts use `$setOnInsert` for `createdAt` and `$set` for mutable fields plus `updatedAt`
- If `MONGODB_URI` is missing, the bot still runs with in-memory fallbacks for memory and some view state, but trading state persistence is limited

## Deployment

Deploy as one Node service.

Required env on Render or similar:

- `TELEGRAM_BOT_TOKEN`

Recommended:

- `MONGODB_URI`
- `WALLET_ENCRYPTION_KEY`

The bot clears Telegram webhooks before polling and retries on deploy overlap conflicts.

## Troubleshooting

- If startup exits immediately, verify `TELEGRAM_BOT_TOKEN`
- If state does not persist, verify `MONGODB_URI`
- If imported wallets cannot be restored, verify `WALLET_ENCRYPTION_KEY`
- Check logs for `[boot]`, `[db]`, `[poll]`, `[job]`, and `[ai]` entries
- Use `/help` to confirm command registration

## Extending

- Add new public commands in `src/commands/`
- Add services in `src/services/`
- Add repositories in `src/repositories/`
- Update `src/lib/botProfile.js`, `/help`, and `DOCS.md` when public features change
