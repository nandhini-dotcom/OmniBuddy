import env from "../../config/env.js";
import { getMe, getUpdates, deleteWebhook, setMyCommands, setWebhook } from "./telegramApi.js";
import { handleTelegramUpdate } from "./telegramService.js";

let botInfo = null; // { username, name } once the bot has logged in
let stopRequested = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const getBotInfo = () => botInfo;

const pollLoop = async () => {
  let offset = 0;
  let failures = 0;

  while (!stopRequested) {
    try {
      const updates = await getUpdates({ offset, timeout: 25 });
      failures = 0;

      for (const update of updates) {
        offset = update.update_id + 1; // tells Telegram this update is received
        // Not awaited: a slow AI answer must never block the next message
        handleTelegramUpdate(update).catch((error) => {
          console.error(`[telegram] Update failed: ${error.message}`);
        });
      }
    } catch (error) {
      if (stopRequested) break;

      if (error.code === 401) {
        console.error("[telegram] The bot token was rejected. Polling stopped.");
        break;
      }

      failures += 1;
      if (failures === 1 || failures % 10 === 0) {
        console.warn(
          error.code === 409
            ? "[telegram] Another copy of this bot is polling (this is normal for a few seconds after a restart). Retrying..."
            : `[telegram] Polling problem: ${error.message}. Retrying...`
        );
      }
      await sleep(Math.min(30000, 1000 * 2 ** Math.min(failures, 5)));
    }
  }
};

export const startTelegram = async () => {
  const { telegram } = env;

  if (!telegram.token) {
    console.log("[telegram] Not configured (no TELEGRAM_BOT_TOKEN). Telegram is off.");
    return;
  }
  if (!telegram.enabled) {
    console.warn(`[telegram] Turned off: ${telegram.problem}`);
    return;
  }

  try {
    const me = await getMe();
    botInfo = { username: me.username, name: me.first_name };
  } catch (error) {
    console.error(`[telegram] Could not log in (${error.message}). Check TELEGRAM_BOT_TOKEN.`);
    return;
  }

  if (telegram.mode === "webhook") {
    await setWebhook({
      url: telegram.webhookUrl,
      secret_token: telegram.webhookSecret,
      allowed_updates: ["message"],
    });
    console.log(`[telegram] Connected as @${botInfo.username} (webhook mode).`);
  } else {
    // Webhook and polling cannot run together, so any old webhook is removed first
    await deleteWebhook();
    console.log(`[telegram] Connected as @${botInfo.username} (polling mode).`);
    pollLoop().catch((error) => console.error(`[telegram] Polling stopped: ${error.message}`));
  }

  // The menu that appears when someone taps "/" in the chat (nice to have)
  setMyCommands([
    { command: "new", description: "Start a new conversation" },
    { command: "help", description: "Show help" },
    { command: "unlink", description: "Disconnect this Telegram account" },
  ]).catch(() => {});
};

export const stopTelegram = () => {
  stopRequested = true;
};