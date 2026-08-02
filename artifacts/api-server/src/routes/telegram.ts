import { Router, type IRouter } from "express";
import { GetTelegramEmojiPackResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const SOURCE_PACK = "MlbbEmojiBundle";
const CACHE_TTL_MS = 5 * 60 * 1000;

type TelegramSticker = {
  file_id: string;
  file_unique_id: string;
  emoji?: string;
  is_animated?: boolean;
  is_video?: boolean;
};

type TelegramApiResponse<T> = {
  ok: boolean;
  result?: T;
  description?: string;
};

type TelegramStickerSet = {
  name: string;
  title: string;
  sticker_type: string;
  stickers: TelegramSticker[];
};

let cachedPack:
  | {
      expiresAt: number;
      data: ReturnType<typeof GetTelegramEmojiPackResponse.parse>;
    }
  | undefined;

function telegramUrl(method: string): string {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  }
  return `https://api.telegram.org/bot${token}/${method}`;
}

async function callTelegram<T>(
  method: string,
  params: Record<string, string>,
): Promise<T> {
  const response = await fetch(telegramUrl(method), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
  });

  const payload = (await response.json()) as TelegramApiResponse<T>;
  if (!response.ok || !payload.ok || payload.result === undefined) {
    throw new Error(payload.description ?? `Telegram ${method} failed`);
  }

  return payload.result;
}

async function getPack() {
  if (cachedPack && cachedPack.expiresAt > Date.now()) {
    return cachedPack.data;
  }

  const set = await callTelegram<TelegramStickerSet>("getStickerSet", {
    name: SOURCE_PACK,
  });

  const stickers = await Promise.all(
    set.stickers.map(async (sticker, position) => {
      const file = await callTelegram<{ file_path: string }>("getFile", {
        file_id: sticker.file_id,
      });
      const animation = await fetch(
        `https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${file.file_path}`,
      );

      if (!animation.ok) {
        throw new Error(`Could not download emoji ${position + 1}`);
      }

      const bytes = Buffer.from(await animation.arrayBuffer());
      return {
        index: position + 1,
        emoji: sticker.emoji ?? "",
        fileUniqueId: sticker.file_unique_id,
        contentType: "application/x-tgsticker",
        data: bytes.toString("base64"),
      };
    }),
  );

  const data = GetTelegramEmojiPackResponse.parse({
    name: set.name,
    title: set.title,
    stickerType: set.sticker_type,
    count: stickers.length,
    stickers,
  });

  cachedPack = { data, expiresAt: Date.now() + CACHE_TTL_MS };
  return data;
}

router.get("/telegram/emoji-pack", async (req, res): Promise<void> => {
  try {
    const data = await getPack();
    res.json(data);
  } catch (error) {
    req.log.error({ err: error }, "Could not fetch Telegram emoji pack");
    res.status(502).json({ error: "Could not fetch the Telegram emoji pack." });
  }
});

export default router;