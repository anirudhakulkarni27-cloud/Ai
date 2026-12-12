import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/chat", async (req, res) => {
  const { messages = [] } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "Please send a message." });
  }

  // Demo mode works without an API key and makes no paid API calls.
  if (!process.env.OPENAI_API_KEY) {
    const last = String(messages[messages.length - 1]?.content || "");
    return res.json({
      mode: "demo",
      reply: `I'm MyAI in Demo Mode. I received: "${last}".\\n\\nTo get real AI replies, an owner must add an OpenAI API key to the server's .env file. Your API key must never be placed in browser code.`
    });
  }

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const safeMessages = messages.slice(-20).map(m => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content || "").slice(0, 12000)
    }));
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are MyAI, a helpful, friendly personal assistant. Reply naturally and clearly. You may use Hinglish when the user does." },
        ...safeMessages
      ]
    });
    res.json({ mode: "live", reply: response.choices[0]?.message?.content || "I couldn't form a reply." });
  } catch (error) {
    console.error("AI request failed:", error.message);
    res.status(500).json({ error: "AI request failed. Check the server API key and billing settings." });
  }
});

app.get("/api/status", (_req, res) => {
  res.json({ mode: process.env.OPENAI_API_KEY ? "live" : "demo" });
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

const port = Number(process.env.PORT || 3000);
app.listen(port, "0.0.0.0", () => console.log(`MyAI running on http://localhost:${port}`));
