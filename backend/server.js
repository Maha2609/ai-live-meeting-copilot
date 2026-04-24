require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() });

// ==========================
// 🔧 MODEL HELPER (FALLBACK)
// ==========================
async function callGroq(apiKey, payload) {
  try {
    // Try GPT-OSS first
    return await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      { ...payload, model: "gpt-oss-120b" },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        }
      }
    );
  } catch (err) {
    console.log("⚠️ Falling back to llama model...");
    return await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      { ...payload, model: "llama-3.1-8b-instant" },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        }
      }
    );
  }
}

// ==========================
// 🎤 TRANSCRIBE
// ==========================
app.post("/transcribe", upload.single("audio"), async (req, res) => {
  try {
    const apiKey = req.headers["x-api-key"];
    if (!apiKey || !req.file) return res.json({ text: "" });

    if (req.file.size < 8000) return res.json({ text: "" });

    const formData = new FormData();
    formData.append("file", req.file.buffer, {
      filename: "audio.webm",
      contentType: "audio/webm"
    });
    formData.append("model", "whisper-large-v3");

    const response = await axios.post(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          Authorization: `Bearer ${apiKey}`
        }
      }
    );

    res.json({ text: response.data.text || "" });

  } catch (err) {
    console.error("❌ Transcribe Error:", err.response?.data || err.message);
    res.json({ text: "" });
  }
});

// ==========================
// 🤖 CHAT (WITH CONTEXT)
// ==========================
app.post("/chat", async (req, res) => {
  try {
    const { message, transcript, prompt } = req.body;
    const apiKey = req.headers["x-api-key"];

    if (!message || !apiKey) {
      return res.json({ reply: "⚠️ Missing data" });
    }

    // 🔥 CONTEXT WINDOW (last 400 words)
    const context = (transcript || "")
      .split(" ")
      .slice(-400)
      .join(" ");

    const response = await callGroq(apiKey, {
      messages: [
        {
          role: "system",
          content:
            prompt ||
            "You are a highly intelligent AI meeting assistant."
        },
        {
          role: "user",
          content: `Context:\n${context}\n\nQuestion:\n${message}`
        }
      ]
    });

    const reply = response.data.choices[0].message.content;

    res.json({ reply });

  } catch (err) {
    console.error("❌ Chat Error:", err.response?.data || err.message);
    res.json({ reply: "⚠️ Chat failed" });
  }
});

// ==========================
// 💡 SUGGESTIONS (SMART)
// ==========================
app.post("/suggestions", async (req, res) => {
  try {
    const { transcript, prompt } = req.body;
    const apiKey = req.headers["x-api-key"];

    if (!transcript || !apiKey) {
      return res.json({ suggestions: [] });
    }

    // 🔥 CONTEXT WINDOW (last 200 words)
    const context = transcript.split(" ").slice(-200).join(" ");

    const systemPrompt =
      prompt ||
      `
You are an elite AI meeting copilot.

Generate EXACTLY 3 suggestions:
1. Smart question
2. Insight/recommendation
3. Risk/clarification

Rules:
- Under 10 words
- Highly contextual
- No generic advice
- No numbering

Return exactly 3 lines.
`;

    const response = await callGroq(apiKey, {
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: context }
      ]
    });

    const raw = response.data.choices[0].message.content;

    const suggestions = raw
      .split("\n")
      .map(s => s.trim())
      .filter(Boolean)
      .slice(0, 3);

    res.json({ suggestions });

  } catch (err) {
    console.error("❌ Suggestions Error:", err.response?.data || err.message);
    res.json({ suggestions: [] });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});