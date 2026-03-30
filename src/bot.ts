import {
  TeamsActivityHandler,
  TurnContext,
  MessageFactory
} from "botbuilder";
import { createEmbedding, generateAnswer } from "./openaiClient.js";
import {
  findSimilarQuestion,
  getRecentChannelMemory,
  saveQaMemory
} from "./memory.js";

function stripBotMention(activity: any): string {
  const text = TurnContext.removeRecipientMention(activity);
  return (text || "").trim();
}

function buildStoredMessageLink(baseUrl: string, teamId: string, channelId: string, messageId: string): string {
  return `${baseUrl}/stored-link/${encodeURIComponent(teamId)}/${encodeURIComponent(channelId)}/${encodeURIComponent(messageId)}`;
}

export class MemoryTeamsBot extends TeamsActivityHandler {
  constructor() {
    super();

    this.onMessage(async (context, next) => {
      try {
        const activity = context.activity;

        if (activity.conversation?.conversationType !== "channel") {
          await context.sendActivity("Please use me in a Teams channel.");
          await next();
          return;
        }

        const question = stripBotMention(activity);

        if (!question) {
          await context.sendActivity("Mention me with a question. Example: @MemoryBot how do I deploy this?");
          await next();
          return;
        }

        const teamId = activity.channelData?.team?.id ?? "unknown-team";
        const channelId = activity.channelData?.channel?.id ?? "unknown-channel";
        const rootMessageId = activity.replyToId ?? activity.id ?? "unknown-root";
        const threshold = Number(process.env.SIMILARITY_THRESHOLD ?? "0.90");
        const baseUrl = process.env.BASE_URL ?? "https://example.invalid";

        const embedding = await createEmbedding(question);
        const similar = await findSimilarQuestion({
          teamId,
          channelId,
          embedding,
          threshold
        });

        if (similar) {
          const duplicateReply = [
            `This looks like a question that was already answered earlier.`,
            `Earlier answer: ${similar.match.teams_message_link}`,
            `Similarity: ${similar.score.toFixed(3)}`
          ].join("\n");

          const sent = await context.sendActivity(MessageFactory.text(duplicateReply));

          await saveQaMemory({
            teamId,
            channelId,
            rootMessageId,
            replyMessageId: sent.id ?? "unknown-reply",
            userQuestion: question,
            answerText: `Duplicate redirect to ${similar.match.teams_message_link}`,
            embedding,
            teamsMessageLink: buildStoredMessageLink(
              baseUrl,
              teamId,
              channelId,
              sent.id ?? "unknown-reply"
            )
          });

          await next();
          return;
        }

        const recent = await getRecentChannelMemory({
          teamId,
          channelId,
          limit: 8
        });

        const recentContext = recent
          .map(
            (r, i) =>
              `#${i + 1}\nQ: ${r.user_question}\nA: ${r.answer_text}\nLink: ${r.teams_message_link}`
          )
          .join("\n\n");

        const answer = await generateAnswer({
          question,
          recentContext,
          previousMatches: recentContext
        });

        const sent = await context.sendActivity(MessageFactory.text(answer));

        await saveQaMemory({
          teamId,
          channelId,
          rootMessageId,
          replyMessageId: sent.id ?? "unknown-reply",
          userQuestion: question,
          answerText: answer,
          embedding,
          teamsMessageLink: buildStoredMessageLink(
            baseUrl,
            teamId,
            channelId,
            sent.id ?? "unknown-reply"
          )
        });
      } catch (error) {
        console.error("Bot error:", error);
        await context.sendActivity("I hit an internal error while processing that message.");
      }

      await next();
    });

    // this.onMessage(async (context, next) => {
    //   const text = TurnContext.removeRecipientMention(context.activity)?.trim() || context.activity.text?.trim() || "";
    //   console.log("Activity:", JSON.stringify(context.activity, null, 2));
    //   await context.sendActivity(`Test reply received: ${text}`);
    //   await next();
    // });
  }
}