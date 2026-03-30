// import express from "express";
// import dotenv from "dotenv";
// import { BotFrameworkAdapter } from "botbuilder";
// import { MemoryTeamsBot } from "./bot.js";
// import { initDb } from "./db.js";

// dotenv.config();

// async function main(): Promise<void> {
//   await initDb();

//   const app = express();
//   app.use(express.json());

//   const adapter = new BotFrameworkAdapter({
//     appId: process.env.MICROSOFT_APP_ID,
//     appPassword: process.env.MICROSOFT_APP_PASSWORD
//   });

//   adapter.onTurnError = async (context, error) => {
//     console.error("onTurnError:", error);
//     await context.sendActivity("The bot hit an internal error.");
//   };

//   const bot = new MemoryTeamsBot();

//   // app.post("/api/messages", async (req, res) => {
//   //   await adapter.processActivity(req, res, async (context) => {
//   //     await bot.run(context);
//   //   });
//   // });

//   app.post("/api/messages", async (req, res) => {
//     console.log("POST /api/messages hit");
//     console.log("Body:", JSON.stringify(req.body, null, 2));

//     await adapter.processActivity(req, res, async (context) => {
//       console.log("Inside processActivity");
//       console.log("Activity type:", context.activity.type);
//       console.log("Activity text:", context.activity.text);
//       await bot.run(context);
//       console.log("bot.run completed");
//     });
//   });

//   app.get("/", (_req, res) => {
//     res.status(200).send("Teams OpenAI Memory Bot is running.");
//   });

//   const port = Number(process.env.PORT ?? "3978");
//   app.listen(port, () => {
//     console.log(`Server running on port ${port}`);
//   });
// }

// main().catch((err) => {
//   console.error("Fatal startup error:", err);
//   process.exit(1);
// });
import express from "express";
import dotenv from "dotenv";
import {
  CloudAdapter,
  ConfigurationBotFrameworkAuthentication
} from "botbuilder";
import { MemoryTeamsBot } from "./bot.js";
import { initDb } from "./db.js";

dotenv.config();

async function main(): Promise<void> {
  await initDb();

  const app = express();
  app.use(express.json());

  const botFrameworkAuthentication = new ConfigurationBotFrameworkAuthentication({
    MicrosoftAppId: process.env.MICROSOFT_APP_ID,
    MicrosoftAppPassword: process.env.MICROSOFT_APP_PASSWORD,
    MicrosoftAppType: "SingleTenant",
    MicrosoftAppTenantId: process.env.MICROSOFT_APP_TENANT_ID,
  });

  const adapter = new CloudAdapter(botFrameworkAuthentication);

  adapter.onTurnError = async (context, error) => {
    console.error("onTurnError:", error);
    await context.sendActivity("The bot hit an internal error.");
  };

  const bot = new MemoryTeamsBot();

  app.post("/api/messages", async (req, res) => {
    console.log("POST /api/messages hit");
    await adapter.process(req, res, async (context) => {
      console.log("Activity type:", context.activity.type);
      await bot.run(context);
    });
  });

  app.get("/", (_req, res) => {
    res.status(200).send("Teams OpenAI Memory Bot is running.");
  });

  const port = Number(process.env.PORT ?? "3978");
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

main().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});