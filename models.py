"""
Unified LLM backend.
Returns an object that behaves like groq's chat client
so app.py stays identical for both providers.
"""
from types import SimpleNamespace


class OllamaStreamChunk:
    """Mimics groq's chunk.choices[0].delta.content shape."""
    def __init__(self, content: str):
        self.choices = [SimpleNamespace(
            delta=SimpleNamespace(content=content)
        )]


class OllamaChatWrapper:
    """Wraps ollama REST so we can stream tokens like Groq."""
    def __init__(self, model: str, base_url: str = "http://localhost:11434"):
        self.model = model
        self.base_url = base_url
        import requests  # local import so Groq users don't need it
        self._http = requests

    class Completions:
        def __init__(self, outer):
            self.outer = outer

        def create(self, model, messages, stream=True, **_):
            def _gen():
                r = self.outer._http.post(
                    f"{self.outer.base_url}/api/chat",
                    json={
                        "model": self.outer.model,
                        "messages": messages,
                        "stream": True,
                    },
                    stream=True,
                )
                for line in r.iter_lines():
                    if not line:
                        continue
                    import json
                    data = json.loads(line)
                    token = data.get("message", {}).get("content", "")
                    if token:
                        yield OllamaStreamChunk(token)
            return _gen() if stream else None

    @property
    def chat(self):
        return SimpleNamespace(completions=self.Completions(self))


def load_model(
    backend: str,
    api_key: str,
    model: str,
    temperature: float = 0.7,
):
    if backend == "Groq":
        from groq import Groq
        return Groq(api_key=api_key)

    if backend == "Ollama":
        import os
        base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
        return OllamaChatWrapper(model=model, base_url=base_url)

    raise ValueError(f"Unknown backend: {backend}")
