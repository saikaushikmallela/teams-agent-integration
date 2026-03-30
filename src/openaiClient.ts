import OpenAI from "openai";
import dotenv from "dotenv";

console.log("OpenAI key loaded:", process.env.OPENAI_API_KEY?.slice(0, 12) + "...");
dotenv.config();

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function createEmbedding(text: string): Promise<number[]> {
  const model = process.env.OPENAI_EMBED_MODEL || "text-embedding-3-small";

  const response = await openai.embeddings.create({
    model,
    input: text
  });

  return response.data[0].embedding;
}

export async function generateAnswer(args: {
  question: string;
  recentContext: string;
  previousMatches: string;
}): Promise<string> {
  const model = process.env.OPENAI_CHAT_MODEL || "gpt-5.4";

  const prompt = `
You are a Microsoft Teams channel assistant.

Your job:
- answer clearly and helpfully
- keep the response concise
- use the supplied context
- do not invent facts
- if earlier similar answers are shown, avoid repeating them unnecessarily

Recent channel memory:
${args.recentContext || "None"}

Similar earlier Q&A:
${args.previousMatches || "None"}

User question:
${args.question}
`;

  const response = await openai.responses.create({
    model,
    input: prompt
  });

  return response.output_text?.trim() || "I couldn't generate a response.";
}