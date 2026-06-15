SignalNest is a Telegram trading and sniper bot with wallet setup, simulated trade execution, sniper job management, settings, positions, and balance tracking.

Public commands:

1) /start
What it does: Shows the welcome message, active wallet status, and main action buttons.
Arguments: none.

2) /help
What it does: Shows concise usage help and examples.
Arguments: none.

3) /wallet
What it does: Opens the wallet menu to create, import, connect, or switch wallets.
Arguments: none.

4) /buy <token> [amount]
What it does: Builds a buy preview, runs safety checks, and lets the user confirm.
Arguments: token is required, amount is optional and falls back to user default.

5) /sell <token> <amount|percent>
What it does: Builds a sell preview using current position and lets the user confirm.
Arguments: token and amount or percent are required.

6) /snipe <token>
What it does: Creates an active sniper job using current defaults.
Arguments: token is required.

7) /balance
What it does: Shows the active wallet balance and a compact holdings summary.
Arguments: none.

8) /positions
What it does: Lists open positions with entry, size, last price, and PnL.
Arguments: none.

9) /settings
What it does: Shows current trading defaults and opens buttons to adjust them.
Arguments: none.

10) /snipes
What it does: Lists active and paused sniper jobs with quick controls.
Arguments: none.

11) /reset
What it does: Clears stored chat memory for the current user.
Arguments: none.

Environment variables:

1) TELEGRAM_BOT_TOKEN
Used for Telegram bot authentication. Required.

2) MONGODB_URI
Used for durable storage of users, wallets, settings, positions, sniper jobs, orders, transactions, and memory. Recommended.

3) WALLET_ENCRYPTION_KEY
Used to encrypt imported wallet secret material at rest. Optional, but strongly recommended for wallet flows.

4) DEFAULT_CHAIN
Display chain label for wallet and trade previews. Optional. Defaults to solana.

5) RPC_URL
Optional RPC endpoint reference for adapter stubs.

6) SNIPER_POLL_MS
Controls sniper polling loop interval. Optional.

7) TX_RECONCILE_POLL_MS
Controls transaction reconcile loop interval. Optional.

8) MEMORY_LOG_INTERVAL_MS
Controls periodic memory usage logging. Optional.

9) COOKMYBOTS_AI_ENDPOINT
Optional CookMyBots AI Gateway base URL for help-agent chat.

10) COOKMYBOTS_AI_KEY
Optional CookMyBots AI Gateway auth key for help-agent chat.

11) AI_TIMEOUT_MS
Optional timeout for AI calls. Defaults to 600000.

Basic setup:

1) Install dependencies with npm install.
2) Copy .env.sample to .env.
3) Set TELEGRAM_BOT_TOKEN.
4) Optionally set MONGODB_URI and WALLET_ENCRYPTION_KEY.
5) Run npm run dev for local development.
6) Run npm start in production.
