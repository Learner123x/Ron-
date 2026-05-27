# 🤖 RON — Your Personal AI Companion

Poojit's AI best friend. Remembers you, talks to you,
switches between Groq (cloud) and Ollama (local).

## 📦 Setup

### 1. Prerequisites
- Python 3.10+
- (for Ollama) Install from https://ollama.com

### 2. Install
```bash
git clone <repo>
cd ron_streamlit
```

### 3. API key
Copy `.env.example` → `.env` and paste your Groq key.

### 4. Run
```bash
./run.sh        # Linux/macOS
run.bat         # Windows
```
Or manually:
```bash
pip install -r requirements.txt
streamlit run app.py
```

### 5. Switch to Ollama
1. Open sidebar → select **Ollama**
2. Type any installed model, e.g. `qwen2.5:3b`
3. Done. Zero cloud dependency.

## 🧠 Features
- 💬 Streaming chat (Groq or Ollama)
- 💾 Auto-saves emotional / personal messages to memory
- 🔁 Recall — Ron remembers you across sessions
- 🎙️ Optional voice in / out (run `voice.py` helpers)
- 🎛️ Temperature, model, context window — all in sidebar

## 🚀 Next
- ElevenLabs voice
- Webcam eyes (fix numpy)
- Fine-tune on conversations
- Mobile app
- Robotic body 🤖
