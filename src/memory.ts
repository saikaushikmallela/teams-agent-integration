import { v4 as uuidv4 } from "uuid";
import { getDb } from "./db.js";
import { cosineSimilarity } from "./similarity.js";
import type { QaMemoryRow, SimilarMatch } from "./types.js";

export async function saveQaMemory(params: {
  teamId: string;
  channelId: string;
  rootMessageId: string;
  replyMessageId: string;
  userQuestion: string;
  answerText: string;
  embedding: number[];
  teamsMessageLink: string;
}): Promise<void> {
  const db = getDb();

  await db.run(
    `
    INSERT INTO qa_memory (
      id,
      team_id,
      channel_id,
      root_message_id,
      reply_message_id,
      user_question,
      answer_text,
      embedding,
      teams_message_link,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `,
    [
      uuidv4(),
      params.teamId,
      params.channelId,
      params.rootMessageId,
      params.replyMessageId,
      params.userQuestion,
      params.answerText,
      JSON.stringify(params.embedding),
      params.teamsMessageLink
    ]
  );
}

export async function findSimilarQuestion(params: {
  teamId: string;
  channelId: string;
  embedding: number[];
  threshold: number;
}): Promise<SimilarMatch | null> {
  const db = getDb();

  const rows = await db.all<QaMemoryRow[]>(
    `
    SELECT *
    FROM qa_memory
    WHERE team_id = ? AND channel_id = ?
    ORDER BY created_at DESC
    LIMIT 250
    `,
    [params.teamId, params.channelId]
  );

  let best: QaMemoryRow | null = null;
  let bestScore = 0;

  for (const row of rows) {
    const existingEmbedding = JSON.parse(row.embedding) as number[];
    const score = cosineSimilarity(params.embedding, existingEmbedding);

    if (score > bestScore) {
      best = row;
      bestScore = score;
    }
  }

  if (!best || bestScore < params.threshold) {
    return null;
  }

  return { match: best, score: bestScore };
}

export async function getRecentChannelMemory(params: {
  teamId: string;
  channelId: string;
  limit?: number;
}): Promise<QaMemoryRow[]> {
  const db = getDb();

  return db.all<QaMemoryRow[]>(
    `
    SELECT *
    FROM qa_memory
    WHERE team_id = ? AND channel_id = ?
    ORDER BY created_at DESC
    LIMIT ?
    `,
    [params.teamId, params.channelId, params.limit ?? 10]
  );
}