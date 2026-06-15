# Changelog

All notable changes to this bot project are recorded here.

## 2026-06-15 13:44:49. UTC
- Request: the name of the dev behind this bot is Thompson Akhat, lets add a command that shows his name and title
- Summary: Added a new /developer command, exposed it in /help, included it in Telegram command registration, and updated the bot profile so the AI context knows about the new public command.
- Files: .env.sample, package.json, src/commands/developer.js, src/commands/help.js, src/index.js, src/lib/botProfile.js

## 2026-06-15 13:37:20. UTC
- Request: Build a Telegram trading/sniper bot with these features: - Wallet: let users create/import/connect a wallet (simple flow). - Trading: /buy, /sell, /snipe, /balance, /positions. - Snipe settings: amount, slippage, max bu…
- Summary: Built the first complete SignalNest version as a real Telegram bot project with grammY, Mongo-backed state, wallet and trading flows, sniper jobs, safety checks, background loops, docs, and deploy-safe startup behavior.
- Files: .env.sample, DOCS.md, README.md, package.json, project.json, src/bot.js, src/commands/balance.js, src/commands/buy.js, src/commands/help.js, src/commands/loader.js, src/commands/positions.js, src/commands/reset.js, src/commands/sell.js, src/commands/settings.…

