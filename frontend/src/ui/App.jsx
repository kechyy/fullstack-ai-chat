
import React, { useEffect, useRef, useState } from "react";
import { Settings } from "./Settings.jsx";

const cx = (...c) => c.filter(Boolean).join(" ");
function useAutoScroll(dep, enabled = true) {
  const ref = useRef(null);
  useEffect(() => { if (enabled && ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [dep, enabled]);
  return ref;
}
function Bubble({ role, text }) {
  const isUser = role === "user";
  return (
    <div className={cx("w-full flex", isUser ? "justify-end" : "justify-start")}>
      <div className={cx("max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm",
        isUser ? "bg-blue-600 text-white rounded-br-md" : "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-bl-md")}>
        {text}
      </div>
    </div>
  );
}
function Typing() {
  return (
    <div className="flex gap-1 items-center text-neutral-500 text-sm px-1">
      <span className="w-2 h-2 rounded-full bg-neutral-400 animate-bounce"/>
      <span className="w-2 h-2 rounded-full bg-neutral-400 animate-bounce [animation-delay:120ms]"/>
      <span className="w-2 h-2 rounded-full bg-neutral-400 animate-bounce [animation-delay:240ms]"/>
    </div>
  );
}

export default function App() {
  const [dark, setDark] = useState(true);
  const [open, setOpen] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [messages, setMessages] = useState([{ role: "assistant", content: "Welcome! This is the end‑product we're building together 🚀" }]);
  const [input, setInput] = useState("");

  const [settings, setSettings] = useState({
    apiBase: import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000",
    provider: "openai", //deepseek
    model: "gpt-4o-mini",  //model: "deepseek-chat",
    system: "You are a helpful tutor. Keep answers short and example‑driven."
  });

  const scrollRef = useAutoScroll(messages, true);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);

  async function sendMessage(e) {
    e?.preventDefault?.();
    if (!input.trim() || streaming) return;
    const userMsg = { role: "user", content: input.trim() };
    setMessages((m) => [...m, userMsg, { role: "assistant", content: "" }]);
    setInput("");
    setStreaming(true);
    try {
      const res = await fetch(`${settings.apiBase}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Api-Key": ("dev-secret-123")
        },
        body: JSON.stringify({
          provider: "deepseek", //openai
          model: settings.model,
          system: settings.system,
          messages: [{ role: "system", content: settings.system }, ...messages, userMsg]
        })
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const text = data?.reply || "(empty)";
      setMessages((prev) => {
        const cp = [...prev];
        cp[cp.length - 1] = { role: "assistant", content: text };
        return cp;
      });
    } catch (e) {
      setMessages((prev) => {
        const cp = [...prev];
        cp[cp.length - 1] = { role: "assistant", content: "(Network error. Check backend.)" };
        return cp;
      });
    } finally {
      setStreaming(false);
    }
  }

  function clearChat() {
    setMessages([{ role: "assistant", content: "New chat started. Ask me about HTML → CSS → JS → React → Python." }]);
  }

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
      <header className="sticky top-0 z-20 border-b border-neutral-200/70 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-950/70 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-2">
          <button className="rounded-xl border border-neutral-300 dark:border-neutral-800 px-3 py-1.5 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  onClick={() => setDark(d => !d)} title="Toggle theme">{dark ? "🌙" : "☀️"}</button>
          <div className="font-semibold">Bootcamp · ChatGPT‑style App</div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={clearChat} className="rounded-lg px-3 py-1.5 text-sm border border-neutral-300 dark:border-neutral-800">New</button>
            <button onClick={() => setOpen(true)} className="rounded-lg px-3 py-1.5 text-sm border border-neutral-300 dark:border-neutral-800">Settings</button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-6 pb-28">
        <div ref={scrollRef} className="space-y-4 max-h-[65vh] overflow-y-auto pr-1 scrollbox">
          {messages.map((m, i) => <Bubble key={i} role={m.role} text={m.content} />)}
          {streaming && <Typing />}
        </div>
      </main>

      <form onSubmit={sendMessage} className="fixed bottom-0 left-0 right-0 border-t border-neutral-200 dark:border-neutral-800 bg-white/80 dark:bg-neutral-950/80 backdrop-blur">
        <div className="max-w-4xl mx-auto px-4 py-3 flex gap-2 items-end">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={1}
                    placeholder="Ask about HTML/CSS/JS/React or the plan…"
                    className="flex-1 resize-none rounded-2xl border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3 text-sm focus:outline-none focus:ring-2 ring-blue-500/40" />
          <button type="submit" disabled={streaming || !input.trim()}
                  className={cx("rounded-2xl px-4 py-3 text-sm font-medium shadow-sm",
                    streaming || !input.trim() ? "bg-neutral-200 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-500 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700")}>
            Send
          </button>
        </div>
      </form>

      <Settings open={open} setOpen={setOpen} values={settings} onSave={setSettings} />
      <div className="fixed right-3 bottom-16 text-[11px] text-neutral-500 select-none">Ready for recording · provider mock/OpenAI/DeepSeek</div>
    </div>
  );
}
