// ✅ BACKEND BASE URL (single place)
const BASE_URL = "https://twinmind-backend-30x3.onrender.com";

// ==========================
// ELEMENTS
// ==========================
const micBtn = document.getElementById("micBtn");
const statusText = document.getElementById("status");
const transcriptBox = document.getElementById("transcriptBox");

const reloadBtn = document.getElementById("reloadBtn");
const suggestionsBox = document.getElementById("suggestionsBox");
const batchCount = document.getElementById("batchCount");

const chatBox = document.getElementById("chatBox");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");

const apiKeyInput = document.getElementById("apiKeyInput");

// 🔥 SETTINGS ELEMENTS
const suggestionPromptInput = document.getElementById("suggestionPrompt");
const chatPromptInput = document.getElementById("chatPrompt");
const contextWindowInput = document.getElementById("contextWindow");

// ==========================
// STATE
// ==========================
let isRecording = false;
let suggestionBatches = 0;
let fullTranscript = "";
let chunkInterval;

let mediaRecorder;
let stream;

let apiKey = localStorage.getItem("groq_api_key") || "";

// 🔥 DATA STORAGE
let allSuggestions = [];
let chatHistory = [];

// ==========================
// 🔥 SETTINGS (HIGH QUALITY)
// ==========================
let settings = {
  suggestionPrompt:
    localStorage.getItem("suggestionPrompt") ||
    `You are an elite real-time AI meeting copilot.

Generate EXACTLY 3 suggestions.

Each must be:
- Highly relevant to the latest conversation
- Immediately useful even without clicking
- Different in type:
  • one smart question
  • one insight/recommendation
  • one risk/clarification

Rules:
- Under 12 words each
- No generic advice
- No repetition
- No numbering
- No filler words

Focus on what is happening RIGHT NOW.

Return exactly 3 lines.`,

  chatPrompt:
    localStorage.getItem("chatPrompt") ||
    `You are a highly intelligent AI meeting copilot.

Give clear, structured, and actionable answers.

Rules:
- Use conversation context
- Be concise but insightful
- Use bullet points if helpful
- Focus on real-world usefulness
- Avoid generic explanations

Goal: Help the user respond confidently in meetings.`,

  contextWindow: Number(localStorage.getItem("contextWindow")) || 200
};

// ==========================
// SAVE SETTINGS
// ==========================
function saveSettings() {
  settings.suggestionPrompt = suggestionPromptInput.value;
  settings.chatPrompt = chatPromptInput.value;
  settings.contextWindow = Number(contextWindowInput.value);

  localStorage.setItem("suggestionPrompt", settings.suggestionPrompt);
  localStorage.setItem("chatPrompt", settings.chatPrompt);
  localStorage.setItem("contextWindow", settings.contextWindow);

  alert("✅ Settings Saved");
}

// ==========================
// LOAD SETTINGS
// ==========================
window.onload = () => {
  if (suggestionPromptInput) suggestionPromptInput.value = settings.suggestionPrompt;
  if (chatPromptInput) chatPromptInput.value = settings.chatPrompt;
  if (contextWindowInput) contextWindowInput.value = settings.contextWindow;
};

// ==========================
// API KEY
// ==========================
function saveApiKey() {
  const key = apiKeyInput.value.trim();
  if (!key) return alert("Enter valid key");

  localStorage.setItem("groq_api_key", key);
  apiKey = key;
  alert("✅ API Key Saved");
}

function getApiKey() {
  if (!apiKey) {
    alert("⚠️ Enter API key first");
    throw new Error("No API key");
  }
  return apiKey;
}

// ==========================
// MIC BUTTON
// ==========================
micBtn.onclick = () => {
  isRecording ? stopRecording() : startRecording();
};

// ==========================
// START RECORDING
// ==========================
async function startRecording() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true
      }
    });

    mediaRecorder = new MediaRecorder(stream);

    let buffer = [];

    mediaRecorder.onstart = () => {
      isRecording = true;
      micBtn.textContent = "Stop Mic";
      statusText.textContent = "RECORDING";
      addTranscript("🎤 Recording started...");
    };

    mediaRecorder.ondataavailable = e => {
      if (e.data.size > 0) buffer.push(e.data);
    };

    chunkInterval = setInterval(async () => {
      if (!buffer.length || !isRecording) return;

      const blob = new Blob(buffer, { type: "audio/webm" });
      buffer = [];

      if (blob.size < 25000) {
        console.log("⚠️ Skipping weak chunk:", blob.size);
        return;
      }

      addTranscript("🧩 Processing chunk...");

      const fd = new FormData();
      fd.append("audio", blob, "chunk.webm");

      try {
        const res = await fetch(`${BASE_URL}/transcribe`, {
          method: "POST",
          headers: { "x-api-key": getApiKey() },
          body: fd
        });

        const data = await res.json();
        if (!data.text) return;

        fullTranscript += " " + data.text;

        addTranscript("📝 " + data.text);

        fetchSuggestions();

      } catch (err) {
        console.error("Transcribe error:", err);
      }

    }, 30000);

    mediaRecorder.start(3000);

  } catch (err) {
    alert("Microphone permission denied");
  }
}

// ==========================
// STOP RECORDING
// ==========================
function stopRecording() {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }

  isRecording = false;
  micBtn.textContent = "Start Mic";
  statusText.textContent = "IDLE";

  clearInterval(chunkInterval);

  if (stream) {
    stream.getTracks().forEach(t => t.stop());
  }

  addTranscript("⏹ Recording stopped.");
}

// ==========================
// SUGGESTIONS
// ==========================
async function fetchSuggestions() {
  try {
    const context = fullTranscript
      .split(" ")
      .slice(-settings.contextWindow)
      .join(" ");

    const res = await fetch(`${BASE_URL}/suggestions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": getApiKey()
      },
      body: JSON.stringify({
        transcript: context,
        prompt: settings.suggestionPrompt
      })
    });

    const data = await res.json();
    if (!data.suggestions) return;

    allSuggestions.push(data.suggestions);

    suggestionBatches++;
    batchCount.textContent = suggestionBatches + " BATCHES";

    const div = document.createElement("div");

    data.suggestions.forEach(text => {
      const card = document.createElement("div");
      card.textContent = text;

      card.style.background = "#334155";
      card.style.padding = "10px";
      card.style.marginBottom = "8px";
      card.style.borderRadius = "8px";
      card.style.cursor = "pointer";

      card.onclick = async () => {
        addChatMessage("user", text);
        chatHistory.push({ role: "user", text });

        const aiMsg = addChatMessage("assistant", "Thinking...");

        try {
          const res = await fetch(`${BASE_URL}/chat`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": getApiKey()
            },
            body: JSON.stringify({
              message: text,
              transcript: context,
              prompt: settings.chatPrompt
            })
          });

          const data = await res.json();

          aiMsg.textContent = "AI: " + data.reply;

          chatHistory.push({ role: "assistant", text: data.reply });

        } catch (err) {
          aiMsg.textContent = "⚠️ Error";
        }
      };

      div.appendChild(card);
    });

    suggestionsBox.prepend(div);

  } catch (err) {
    console.error("Suggestions error:", err);
  }
}

// ==========================
// RELOAD BUTTON
// ==========================
reloadBtn.onclick = () => {
  fetchSuggestions();
};

// ==========================
// CHAT
// ==========================
sendBtn.onclick = sendMessage;

// 🔥 ENTER KEY SUPPORT
chatInput.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    sendMessage();
  }
});

async function sendMessage() {
  const msg = chatInput.value.trim();
  if (!msg) return;

  const context = fullTranscript
    .split(" ")
    .slice(-settings.contextWindow)
    .join(" ");

  addChatMessage("user", msg);
  chatHistory.push({ role: "user", text: msg });

  const aiMsg = addChatMessage("assistant", "Thinking...");
  chatInput.value = "";

  try {
    const res = await fetch(`${BASE_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": getApiKey()
      },
      body: JSON.stringify({
        message: msg,
        transcript: context,
        prompt: settings.chatPrompt
      })
    });

    const data = await res.json();

    aiMsg.textContent = "AI: " + data.reply;

    chatHistory.push({ role: "assistant", text: data.reply });

  } catch (err) {
    aiMsg.textContent = "⚠️ Error";
  }
}

// ==========================
// EXPORT SESSION
// ==========================
function exportSession() {
  const data = {
    transcript: fullTranscript,
    suggestions: allSuggestions,
    chat: chatHistory,
    settings: settings,
    time: new Date().toISOString()
  };

  const blob = new Blob([JSON.stringify(data, null, 2)]);
  const a = document.createElement("a");

  a.href = URL.createObjectURL(blob);
  a.download = "twinmind-session.json";
  a.click();
}

// ==========================
// UI HELPERS
// ==========================
function addTranscript(t) {
  const p = document.createElement("p");
  p.textContent = t;
  transcriptBox.appendChild(p);
  transcriptBox.scrollTop = transcriptBox.scrollHeight;
}

function addChatMessage(role, text) {
  const p = document.createElement("p");

  p.textContent = role === "user"
    ? "You: " + text
    : "AI: " + text;

  p.style.whiteSpace = "pre-wrap";

  chatBox.appendChild(p);
  chatBox.scrollTop = chatBox.scrollHeight;

  return p;
}