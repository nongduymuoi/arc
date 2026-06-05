# Arc Stablechain BTC Alert Bot

A lightweight Node.js Telegram bot demo for the **Arc: The Stablechain by Circle** ecosystem. The bot checks the latest BTC/USD price and sends a Telegram alert every 10 minutes.

This repository is intentionally simple so it can be reviewed quickly as a portfolio-style dapp/bot submission.

## Features

- Fetches BTC/USD spot price from CoinGecko.
- Formats a clean Telegram alert with price, 24h change, and timestamp.
- Sends alerts every 10 minutes by default.
- Supports `DRY_RUN=true` for safe demos without real Telegram credentials.
- Uses Node.js built-in `fetch`, so no runtime dependencies are required.

## Quick Start

```bash
npm install
cp .env.example .env
npm run demo
```

`npm run demo` starts the bot in dry-run mode and prints the Telegram message preview to the terminal.

## Environment

Create a `.env` file based on `.env.example`.

```bash
TELEGRAM_BOT_TOKEN=replace_with_your_telegram_bot_token
TELEGRAM_CHAT_ID=replace_with_your_telegram_chat_id
DRY_RUN=true
ALERT_INTERVAL_MS=600000
```

To send live Telegram messages, set `DRY_RUN=false` and provide a real bot token plus chat ID.

## Commands

```bash
npm start
```

Runs the scheduled bot with the current environment.

```bash
npm run demo
```

Runs the scheduled bot in dry-run mode.

```bash
npm run check
```

Checks JavaScript syntax without running the scheduler.

## Project Structure

```text
src/bot.js       Bot config, BTC price fetcher, Telegram sender, scheduler
.env.example    Safe environment template
README.md       Project notes and usage
```

## Notes

This demo does not commit real API keys or Telegram tokens. Keep live secrets in a local `.env` file or a deployment secret manager.
