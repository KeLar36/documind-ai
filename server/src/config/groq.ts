import Groq from "groq-sdk";
import { env } from "./env";

export const groqClient = new Groq({
  apiKey: env.GROQ_API_KEY,
});

export const GROQ_CHAT_MODEL = "openai/gpt-oss-120b";
