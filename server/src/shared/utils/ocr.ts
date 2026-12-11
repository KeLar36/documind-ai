import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { createWorker } from "tesseract.js";

const execFileAsync = promisify(execFile);

const MAX_OCR_PAGES = 15;
const MAX_IMAGE_DIMENSION = 1600;

let cachedFreeVisionModel: string | null = null;

async function resolveOpenRouterVisionModel(): Promise<string> {
  if (process.env.OPENROUTER_VISION_MODEL) {
    return process.env.OPENROUTER_VISION_MODEL;
  }
  if (cachedFreeVisionModel) {
    return cachedFreeVisionModel;
  }

  try {
    const res = await fetch("https://openrouter.ai/api/v1/models");
    if (res.ok) {
      const json = (await res.json()) as {
        data?: Array<{
          id: string;
          architecture?: { input_modalities?: string[] };
        }>;
      };

      const freeVisionModels = (json.data ?? []).filter(
        (m) =>
          m.id.endsWith(":free") &&
          Array.isArray(m.architecture?.input_modalities) &&
          m.architecture.input_modalities.includes("image"),
      );

      const preferred =
        freeVisionModels.find((m) => /gemini/i.test(m.id)) ||
        freeVisionModels.find((m) => /qwen.*vl/i.test(m.id)) ||
        freeVisionModels.find((m) => /llama.*vision|llama-4/i.test(m.id)) ||
        freeVisionModels[0];

      if (preferred) {
        cachedFreeVisionModel = preferred.id;
        return cachedFreeVisionModel;
      }
    }
  } catch (err) {
    console.warn("⚠️ Не вдалося отримати список моделей OpenRouter:", err);
  }

  return "google/gemini-2.0-flash-exp:free";
}

async function compressPngToJpegBase64(pngBuffer: Buffer): Promise<string> {
  const img = await loadImage(pngBuffer);
  let width = img.width;
  let height = img.height;

  if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
    const ratio = Math.min(
      MAX_IMAGE_DIMENSION / width,
      MAX_IMAGE_DIMENSION / height,
    );
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  return canvas.toBuffer("image/jpeg", 80).toString("base64");
}

async function transcribeWithOpenRouter(
  pngBuffer: Buffer,
  pageNumber: number,
  apiKey: string,
  modelId: string,
): Promise<string> {
  const base64Jpeg = await compressPngToJpegBase64(pngBuffer);

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: modelId,
        temperature: 0.1,
        max_tokens: 2048,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: [
                  "Ти — високоточна система розпізнавання рукописного та друкованого тексту (OCR).",
                  "Перепиши ВЕСЬ текст зі сторінки документа дослівно (українською, англійською та іншими мовами).",
                  "Зберігай абзаци, списки, таблиці у форматі Markdown. Не додавай власних коментарів.",
                ].join("\n"),
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${base64Jpeg}`,
                },
              },
            ],
          },
        ],
      }),
    },
  );

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`OpenRouter HTTP ${response.status}: ${errBody}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const extracted = data.choices?.[0]?.message?.content?.trim() ?? "";
  return extracted ? `--- Сторінка ${pageNumber} ---\n${extracted}` : "";
}

async function transcribeWithTesseract(
  pages: Array<{ pageNumber: number; path: string }>,
): Promise<string[]> {
  console.log("Запускаю локальний Tesseract OCR для розпізнавання тексту...");
  const worker = await createWorker(["ukr", "eng"]);
  const pagesText: string[] = [];

  try {
    for (const page of pages) {
      const {
        data: { text },
      } = await worker.recognize(page.path);
      const cleaned = text.trim();
      if (cleaned) {
        pagesText.push(`--- Сторінка ${page.pageNumber} ---\n${cleaned}`);
      }
    }
  } finally {
    await worker.terminate();
  }

  return pagesText;
}

export async function extractTextWithVisionOcr(
  pdfBuffer: Buffer,
): Promise<string> {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "documind-ocr-"));
  const tempPdfPath = path.join(tempDir, "input.pdf");

  try {
    await fs.writeFile(tempPdfPath, pdfBuffer);

    const scriptPath = path.join(__dirname, "renderPdfPages.mjs");
    const { stdout } = await execFileAsync(
      process.execPath,
      [scriptPath, tempPdfPath, tempDir, String(MAX_OCR_PAGES)],
      { maxBuffer: 10 * 1024 * 1024 },
    );

    const renderedPages = JSON.parse(stdout) as Array<{
      pageNumber: number;
      path: string;
    }>;

    if (renderedPages.length === 0) return "";

    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();

    if (openRouterKey) {
      const visionModel = await resolveOpenRouterVisionModel();
      console.log(`Використовую OpenRouter Vision (${visionModel})...`);
      const pagesText: string[] = [];

      for (const page of renderedPages) {
        try {
          const pngBuffer = await fs.readFile(page.path);
          const content = await transcribeWithOpenRouter(
            pngBuffer,
            page.pageNumber,
            openRouterKey,
            visionModel,
          );
          if (content) pagesText.push(content);
        } catch (err) {
          console.error(
            `❌ OpenRouter OCR помилка на сторінці ${page.pageNumber}:`,
            err,
          );
          if (page.pageNumber === 1) {
            cachedFreeVisionModel = null;
            break;
          }
        }
      }

      if (pagesText.length > 0) {
        return pagesText.join("\n\n");
      }
      console.warn("OpenRouter не повернув текст, перемикаюсь на Tesseract...");
    }

    const tesseractPages = await transcribeWithTesseract(renderedPages);
    return tesseractPages.join("\n\n");
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
