export interface QaMemoryRow {
  id: string;
  team_id: string;
  channel_id: string;
  root_message_id: string;
  reply_message_id: string;
  user_question: string;
  answer_text: string;
  embedding: string;
  teams_message_link: string;
  created_at: string;
}

export interface SimilarMatch {
  match: QaMemoryRow;
  score: number;
}