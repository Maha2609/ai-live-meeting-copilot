# 🚀 TwinMind - Live Suggestions Web App

## 📌 Overview
TwinMind is a real-time AI meeting copilot that listens to live conversations and provides intelligent suggestions during meetings.

This project captures audio from the microphone, transcribes it using Whisper, and generates contextual suggestions and chat responses using Groq models.

---

## 🧠 Key Features

### 🎤 1. Live Transcription
- Records audio from the user's microphone
- Processes audio in chunks (~30 seconds)
- Converts speech to text using Whisper Large V3

### 💡 2. Live Suggestions
- Generates **exactly 3 suggestions per batch**
- Suggestions include:
  - Smart questions
  - Insights/recommendations
  - Risks/clarifications
- Updates automatically during conversation
- Each suggestion is clickable

### 💬 3. Chat Panel
- Clicking a suggestion gives detailed answer
- Users can also type custom questions
- Context-aware responses using transcript

### ⚙️ 4. Settings Panel (Prompt Engineering)
- Modify:
  - Suggestion prompt
  - Chat prompt
  - Context window size
- Stored in localStorage

### 📦 5. Export Session
- Download full session:
  - Transcript
  - Suggestions
  - Chat history
  - Settings
- Exported as JSON

---

## 🛠️ Tech Stack

### Frontend
- HTML, CSS, JavaScript
- Web Audio API (MediaRecorder)

### Backend
- Node.js + Express
- Multer (file upload)
- Axios

### AI Models (via Groq)
- Whisper Large V3 → Transcription
- GPT-OSS 120B → Suggestions + Chat
- LLaMA fallback for reliability

---

## ⚡ Prompt Engineering Strategy

### 🔹 Suggestions Prompt
- Forces **exactly 3 outputs**
- Ensures diversity:
  - Question
  - Insight
  - Risk
- Strict constraints:
  - < 12 words
  - No generic responses
  - Context-aware

### 🔹 Chat Prompt
- Focuses on:
  - Clarity
  - Structured answers
  - Actionable insights
- Uses transcript context window

### 🔹 Context Handling
- Only last **N words (default: 200)** used
- Reduces latency
- Improves relevance

---

## ⚙️ How It Works

1. User clicks **Start Mic**
2. Audio is recorded and chunked
3. Backend sends audio → Whisper API
4. Transcript is generated
5. Transcript sent to Groq model
6. Suggestions are generated
7. User clicks suggestion → Chat response generated

---

## 📂 Project Structure

twinmind-app/
│
├── frontend/
│ ├── index.html
│ ├── style.css
│ ├── app.js
│
├── backend/
│ ├── server.js
│ ├── package.json
│ ├── .env
│
└── README.md


---

## 🔐 API Key Setup

- User must paste their **Groq API Key**
- Stored in browser (localStorage)
- Never hardcoded

---

## 🚀 Deployment

Frontend and backend are deployed separately:

- Frontend → Netlify
- Backend → Render

---

## 📊 Evaluation Focus

This project prioritizes:

- Real-time usefulness of suggestions
- Prompt engineering quality
- Clean full-stack architecture
- Low latency responses
- Good user experience

---

## ⚠️ Tradeoffs

- Audio chunking may miss very short speech segments
- No persistent storage (by design)
- LLaMA fallback used if GPT-OSS fails

---

## 👨‍💻 Author

Built as part of TwinMind Live Suggestions Assignment.