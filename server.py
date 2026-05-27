"""
RON Web Backend — FastAPI + SSE streaming.
Wraps existing ron_core.py and models.py logic.
"""

import os
import json
import datetime
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from sse_starlette.sse import EventSourceResponse
from dotenv import load_dotenv

from ron_core import Ron
from models import load_model

load_dotenv()

# ── In-memory session state (mirrors Streamlit's session_state) ──
session = {
    "messages": [],
    "memories": [],
    "settings": {
        "backend": "Groq",
        "model": "llama-3.3-70b-versatile",
        "temperature": 0.7,
        "max_history": 20,
        "voice_out": False,
    },
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("RON Web is starting up...")
    yield
    print("RON Web is shutting down...")


app = FastAPI(title="RON AI Companion", lifespan=lifespan)

# Serve static files (HTML/CSS/JS)
static_dir = os.path.join(os.path.dirname(__file__), "static")
app.mount("/static", StaticFiles(directory=static_dir), name="static")


# ── Routes ────────────────────────────────────────────────────────


@app.get("/")
async def index():
    """Serve the main page."""
    return FileResponse(os.path.join(static_dir, "index.html"))


@app.get("/api/status")
async def status():
    """Return current session stats and settings."""
    return JSONResponse({
        "memories_count": len(session["memories"]),
        "messages_count": len(session["messages"]),
        "settings": session["settings"],
    })


@app.post("/api/settings")
async def update_settings(request: Request):
    """Update model settings."""
    data = await request.json()
    for key in ("backend", "model", "temperature", "max_history", "voice_out"):
        if key in data:
            session["settings"][key] = data[key]
    return JSONResponse({"ok": True, "settings": session["settings"]})


@app.get("/api/memories")
async def get_memories():
    """Return all stored memories."""
    return JSONResponse({"memories": session["memories"]})


@app.delete("/api/memories")
async def clear_memories():
    """Clear all memories."""
    session["memories"] = []
    return JSONResponse({"ok": True})


@app.delete("/api/messages")
async def clear_messages():
    """Clear chat history."""
    session["messages"] = []
    return JSONResponse({"ok": True})


@app.post("/api/chat")
async def chat(request: Request):
    """
    Accept a user message and stream Ron's response via SSE.
    Request body: { "message": "..." }
    Settings are read from the current session state.
    """
    data = await request.json()
    user_msg = data.get("message", "").strip()
    if not user_msg:
        return JSONResponse({"error": "Empty message"}, status_code=400)

    settings = session["settings"]
    backend = settings["backend"]
    model = settings["model"]
    temperature = settings["temperature"]
    max_history = settings["max_history"]

    # Initialize Ron
    ron = Ron(memory_list=session["memories"], max_history=max_history)

    # Check if message should be remembered
    saved = ron.should_remember(user_msg)
    if saved:
        session["memories"].append(
            f"Poojit said on {datetime.date.today()}: {user_msg}"
        )

    # Store user message
    session["messages"].append({"role": "user", "content": user_msg})

    # Build system prompt
    system_prompt = ron.build_system_prompt(session["messages"])
    history = [
        {"role": "system", "content": system_prompt},
        *[
            {"role": m["role"], "content": m["content"]}
            for m in session["messages"][-max_history:]
        ],
    ]

    # Load the model client
    api_key = os.getenv("GROQ_API_KEY") if backend == "Groq" else ""
    client = load_model(
        backend=backend,
        api_key=api_key,
        model=model,
        temperature=temperature,
    )

    async def event_generator():
        """Stream LLM response tokens as SSE events."""
        full_response = ""
        try:
            stream = client.chat.completions.create(
                model=model, messages=history, stream=True
            )
            # Send metadata first
            yield {
                "event": "meta",
                "data": json.dumps({"saved": saved}),
            }
            for chunk in stream:
                token = chunk.choices[0].delta.content or ""
                if token:
                    full_response += token
                    yield {
                        "event": "token",
                        "data": json.dumps({"token": token}),
                    }
            # Store assistant message
            msg_data = {"role": "assistant", "content": full_response}
            if saved:
                msg_data["saved"] = True
            session["messages"].append(msg_data)

            yield {
                "event": "done",
                "data": json.dumps({
                    "full_response": full_response,
                    "memories_count": len(session["memories"]),
                    "messages_count": len(session["messages"]),
                }),
            }
        except Exception as e:
            yield {
                "event": "error",
                "data": json.dumps({"error": str(e)}),
            }

    return EventSourceResponse(event_generator())


# ── Run with: uvicorn server:app --reload --port 8501 ─────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="0.0.0.0", port=8501, reload=True)
