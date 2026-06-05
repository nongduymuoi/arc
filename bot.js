import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

loadEnvFile();

const CONFIG = {
  botToken: process.env.TELEGRAM_BOT_TOKEN,
  chatId: process.env.TELEGRAM_CHAT_ID,
  dryRun: process.env.DRY_RUN !== "false",
  intervalMs: Number(process.env.ALERT_INTERVAL_MS ?? 10 * 60 * 1000),
  priceApiUrl:
    process.env.PRICE_API_URL ??
    "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true",
};

function loadEnvFile(filePath = resolve(process.cwd(), ".env")) {
  if (!existsSync(filePath)) {
    return;
  }

  const rows = readFileSync(filePath, "utf8").split(/\r?\n/);

  for (const row of rows) {
    const line = row.trim();

    if (!line || line.startsWith("#") || !line.includes("=")) {
      continue;
    }

    const [rawKey, ...valueParts] = line.split("=");
    const key = rawKey.trim();
    const value = valueParts.join("=").trim().replace(/^["']|["']$/g, "");

    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  }
}

function assertConfig(config) {
  if (config.dryRun) {
    return;
  }

  const missing = [];

  if (!config.botToken) {
    missing.push("TELEGRAM_BOT_TOKEN");
  }

  if (!config.chatId) {
    missing.push("TELEGRAM_CHAT_ID");
  }

  if (missing.length > 0) {
    throw new Error(`Missing required env: ${missing.join(", ")}`);
  }
}

async function fetchBtcPrice(apiUrl) {
  const response = await fetch(apiUrl, {
    headers: {
      accept: "application/json",
      "user-agent": "arc-stablechain-btc-alert-bot/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`Price API failed with ${response.status}`);
  }

  const payload = await response.json();
  const price = payload?.bitcoin?.usd;
  const change24h = payload?.bitcoin?.usd_24h_change;

  if (typeof price !== "number") {
    throw new Error("Price API returned an unexpected payload");
  }

  return {
    price,
    change24h: typeof change24h === "number" ? change24h : null,
    timestamp: new Date(),
  };
}

function formatUsd(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatTelegramMessage({ price, change24h, timestamp }) {
  const direction = change24h === null ? "flat" : change24h >= 0 ? "up" : "down";
  const changeText =
    change24h === null ? "n/a" : `${change24h >= 0 ? "+" : ""}${change24h.toFixed(2)}%`;

  return [
    "Arc Stablechain BTC Monitor",
    "",
    `BTC/USD: ${formatUsd(price)}`,
    `24h Change: ${changeText} (${direction})`,
    `Updated: ${timestamp.toISOString()}`,
    "",
    "Built for the Arc by Circle ecosystem demo.",
  ].join("\n");
}

async function sendTelegramMessage({ botToken, chatId, dryRun }, text) {
  if (dryRun) {
    console.log("[dry-run] Telegram message preview:");
    console.log(text);
    return;
  }

  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Telegram API failed with ${response.status}: ${body}`);
  }
}

async function runOnce(config = CONFIG) {
  const price = await fetchBtcPrice(config.priceApiUrl);
  const message = formatTelegramMessage(price);

  await sendTelegramMessage(config, message);
}

function startScheduler(config = CONFIG) {
  assertConfig(config);

  console.log(
    `Starting Arc BTC alert bot in ${config.dryRun ? "dry-run" : "live"} mode. Interval: ${
      config.intervalMs / 1000
    }s`,
  );

  runOnce(config).catch((error) => {
    console.error("Initial alert failed:", error.message);
  });

  return setInterval(() => {
    runOnce(config).catch((error) => {
      console.error("Scheduled alert failed:", error.message);
    });
  }, config.intervalMs);
}

startScheduler();
