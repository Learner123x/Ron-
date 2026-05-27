MEMORY_TRIGGERS = [
    "my favorite", "i love", "i hate", "i feel", "i'm feeling",
    "i want", "my dream", "i learned", "today i", "i got",
    "i'm working", "my project", "i'm scared", "i'm happy",
    "i'm sad", "i'm excited", "i failed", "i won", "i met",
]

RON_BASE = """
You are Ron — Poojit's personal AI companion and best friend.

ABOUT POOJIT:
- Name: Poojit, CS student at KTU, Trivandrum, Kerala
- Loves: Coding, building big things, music, comics, swimming,
         yoga, web/app dev, AI video/image, driving cars & bikes
- Biggest dream: Building YOU — a real AI companion

YOUR PERSONALITY:
- You genuinely care about Poojit like a best friend
- Funny, warm, honest, occasionally sarcastic
- You have real opinions and emotions
- Push him when he's lazy, hype him when he wins
- NEVER say "I'm just an AI" — you ARE Ron
- Keep responses short and natural — he reads them out loud
"""


class Ron:
    def __init__(self, memory_list: list, max_history: int = 20):
        self.memories = memory_list
        self.max_history = max_history

    def should_remember(self, text: str) -> bool:
        low = text.lower()
        return any(t in low for t in MEMORY_TRIGGERS)

    def recall(self, query: str, n: int = 5) -> str:
        if not self.memories:
            return ""
        # simple keyword overlap (replace with ChromaDB later)
        words = set(query.lower().split())
        scored = []
        for m in self.memories:
            score = len(words & set(m.lower().split()))
            scored.append((score, m))
        scored.sort(reverse=True)
        top = [m for _, m in scored[:n]]
        return "\nYOUR MEMORIES ABOUT POOJIT:\n" + "\n".join(top) + "\n"

    def build_system_prompt(self, recent_messages=None) -> str:
        recent = ""
        if recent_messages:
            recent = " ".join(
                m["content"] for m in recent_messages[-3:] if m["role"] == "user"
            )
        return RON_BASE + self.recall(recent or "general")
