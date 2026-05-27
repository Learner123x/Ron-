import streamlit as st
import datetime
import os
from dotenv import load_dotenv
from ron_core import Ron
from models import load_model

load_dotenv()

st.set_page_config(page_title="RON", page_icon="🤖", layout="wide")

# ── SIDEBAR ──────────────────────────────────────────
with st.sidebar:
    st.image("ron_logo.png", width=80)
    st.title("RON 🤖")
    st.caption("Your Personal AI Companion")
    st.divider()

    backend = st.radio("Model Backend", ["Groq", "Ollama"], index=0)

    if backend == "Groq":
        model = st.selectbox(
            "Model",
            ["llama-3.3-70b-versatile", "mixtral-8x7b-32768", "gemma2-9b-it"]
        )
    else:
        model = st.text_input("Ollama Model", value="qwen2.5:3b")

    temperature = st.slider("Temperature", 0.0, 2.0, 0.7, 0.1)
    voice_out = st.toggle("Voice Output", value=False)
    max_history = st.number_input("Context Window", 5, 50, 20)

    st.divider()
    if st.button("🗑️ Clear Memory"):
        st.session_state.memories = []
        st.rerun()
    if st.button("💬 Clear Chat"):
        st.session_state.messages = []
        st.rerun()

# ── STATE ─────────────────────────────────────────────
if "messages" not in st.session_state:
    st.session_state.messages = []
if "memories" not in st.session_state:
    st.session_state.memories = []

ron = Ron(memory_list=st.session_state.memories, max_history=max_history)

# ── DASHBOARD ROW ─────────────────────────────────────
c1, c2, c3, c4 = st.columns(4)
with c1:
    st.metric("💾 Memories", len(st.session_state.memories))
with c2:
    st.metric("💬 Messages", len(st.session_state.messages))
with c3:
    st.metric("🔧 Backend", backend)
with c4:
    st.metric("🧠 Model", model[:20])

# ── CHAT DISPLAY ──────────────────────────────────────
for msg in st.session_state.messages:
    with st.chat_message(msg["role"]):
        st.markdown(msg["content"])
        if "saved" in msg:
            st.caption("🧠 Saved to memory")

# ── CHAT INPUT ────────────────────────────────────────
if prompt := st.chat_input("Talk to Ron..."):
    st.session_state.messages.append({"role": "user", "content": prompt})
    with st.chat_message("user"):
        st.markdown(prompt)

    # Decide if this should be remembered
    saved = ron.should_remember(prompt)
    if saved:
        st.session_state.memories.append(
            f"Poojit said on {datetime.date.today()}: {prompt}"
        )

    # Load correct model
    api_key = os.getenv("GROQ_API_KEY") if backend == "Groq" else ""
    client = load_model(
        backend=backend,
        api_key=api_key,
        model=model,
        temperature=temperature,
    )

    system_prompt = ron.build_system_prompt(st.session_state.messages)
    history = [
        {"role": "system", "content": system_prompt},
        *[
            {"role": m["role"], "content": m["content"]}
            for m in st.session_state.messages[-max_history:]
        ]
    ]

    with st.chat_message("assistant"):
        stream = client.chat.completions.create(
            model=model, messages=history, stream=True
        )
        response = st.write_stream(
            chunk.choices[0].delta.content or "" for chunk in stream
        )

    st.session_state.messages.append(
        {"role": "assistant", "content": response, **({"saved": True} if saved else {})}
    )
