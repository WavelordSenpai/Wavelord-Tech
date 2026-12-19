import { GoogleGenAI } from "@google/genai";

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return cachedClient;
}

export interface PhotoCheckResult {
  isBlurry: boolean;
  blurMessage: string;
  itemName: string;
  deviceType: string;
  specs: string[];
  score: number;
  tier: "green" | "yellow" | "red";
  pros: string[];
  cons: string[];
  ttPriceRange: string;
  questionsForSeller: string[];
  verdict: "BUY" | "NEGOTIATE" | "DON'T BUY" | "RETAKE";
  summary: string;
}

export const PHOTO_CHECK_SCHEMA = {
  type: "object",
  properties: {
    isBlurry: {
      type: "boolean",
      description:
        "True if the image is too blurry, dark, cropped, or unreadable to identify specs or item condition reliably.",
    },
    blurMessage: {
      type: "string",
      description:
        "Short tip if blurry, e.g. 'Photo blurry, take again closer to sticker'. Empty string if clear.",
    },
    itemName: {
      type: "string",
      description: "Best identified brand/model/item name (e.g. 'Dell Latitude 5520' or 'Unknown Laptop').",
    },
    deviceType: {
      type: "string",
      description: "Category such as Laptop, Spec Sticker, Phone, Router, GPU/CPU, TV, Console, Printer, or Other.",
    },
    specs: {
      type: "array",
      items: { type: "string" },
      description: "Up to 5 readable or visible specs (CPU, RAM, Storage, Screen, Ports, Model). Note if estimated.",
    },
    score: {
      type: "integer",
      description: "0 to 100 suitability score for everyday Trinidad work (Forex, Coding, GeForce NOW, or device value). Use 0 if blurry.",
    },
    tier: {
      type: "string",
      enum: ["green", "yellow", "red"],
      description: "green (75-100), yellow (45-74), red (0-44).",
    },
    pros: {
      type: "array",
      items: { type: "string" },
      description: "Up to 3 short plain-English good points.",
    },
    cons: {
      type: "array",
      items: { type: "string" },
      description: "Up to 3 short plain-English warnings or bad points.",
    },
    ttPriceRange: {
      type: "string",
      description: "Fair used or street price range in Trinidad & Tobago dollars (TT$), e.g. 'TT$2,400 – TT$3,200', or 'Retake photo to price'.",
    },
    questionsForSeller: {
      type: "array",
      items: { type: "string" },
      description: "Exactly 3 short practical questions to ask the seller before paying.",
    },
    verdict: {
      type: "string",
      enum: ["BUY", "NEGOTIATE", "DON'T BUY", "RETAKE"],
      description: "Final recommendation.",
    },
    summary: {
      type: "string",
      description: "One plain-English friendly sentence summarizing the check.",
    },
  },
  required: [
    "isBlurry",
    "blurMessage",
    "itemName",
    "deviceType",
    "specs",
    "score",
    "tier",
    "pros",
    "cons",
    "ttPriceRange",
    "questionsForSeller",
    "verdict",
    "summary",
  ],
};

export async function analyzeTechPhoto(
  imageBase64: string,
  mimeType: string,
  userNote?: string
): Promise<PhotoCheckResult> {
  const ai = getGeminiClient();

  const cleanBase64 = imageBase64.includes(",")
    ? imageBase64.split(",")[1]
    : imageBase64;

  const systemInstruction = [
    "You are Wave Buddy's Hardware Photo Detective helping everyday buyers in Trinidad & Tobago avoid getting scammed.",
    "Be strictly honest, accurate, and plain-English. Never invent specs that are not visible or clearly inferable from a readable model label.",
    "If the photo is too blurry, glare-covered, far away, or unreadable to verify specs/stickers/model, set isBlurry=true, verdict='RETAKE', score=0, tier='yellow', blurMessage='Photo blurry, take again closer to sticker'.",
    "For laptops, judge against Forex + Coding + GeForce NOW (DOTA 2): ideal is Intel i5 11th/12th/13th Gen U OR Ryzen 5 5500U/5600U/7530U / Ryzen 7 5700U/7730U, 16GB DDR4 (2x8GB), 512GB NVMe SSD, 1080p IPS. Avoid Celeron, Pentium, N100/N200, Atom, Athlon, i3 10th gen or older, 8GB RAM, HDD/eMMC/128GB.",
    "Do NOT recommend RTX gaming laptops as required because GeForce NOW runs games in the cloud.",
    "Do NOT include any trading/forex strategy advice. Keep prices in realistic TT$ (Trinidad & Tobago Dollars) ranges for used/local street market.",
    "Never accuse any named person of fraud — only evaluate the visible listing/device.",
  ].join(" ");

  const prompt = userNote?.trim()
    ? `Analyze this tech/listing photo and answer: Is this good or not? Buyer note: ${userNote.trim()}`
    : "Analyze this tech/listing photo. Read any visible model number, sticker, Task Manager/About PC text, or listing details and tell the buyer if it is good or not.";

  const interaction = await ai.interactions.create({
    model: "gemini-helium",
    system_instruction: systemInstruction,
    input: [
      {
        type: "image",
        mime_type: mimeType || "image/jpeg",
        data: cleanBase64,
      },
      {
        type: "text",
        text: prompt,
      },
    ],
    store: false,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: PHOTO_CHECK_SCHEMA,
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error("Empty response from vision analyzer.");
  }

  const parsed = JSON.parse(rawText) as PhotoCheckResult;
  return parsed;
}
