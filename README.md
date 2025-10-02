
# Full‑Stack ChatGPT‑style Demo
**React + Tailwind + react-hook-form + FastAPI (OpenAI/DeepSeek or Mock)**

Use this as the polished end‑product for your TikTok teaser. It runs locally, looks like ChatGPT, and can talk to OpenAI or DeepSeek (or a safe mock).

---
## Quick Start

### 1) Backend (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r requirements.txt

# configure .env
cp .env.example .env
# edit .env to set PROVIDER=mock (default) or openai/deepseek and add your API keys

uvicorn app:app --reload
# -> http://127.0.0.1:8000
```

### 2) Frontend (React + Tailwind + react-hook-form)
```bash
cd frontend
npm install
cp .env.local.example .env.local
# ensure VITE_API_BASE matches backend URL (default http://127.0.0.1:8000)
npm run dev
# -> http://localhost:5173
```

In the app, open **Settings**:
- Provider: `mock` (no key) or `openai` or `deepseek`
- Model: e.g., `gpt-4o-mini` or `deepseek-chat`
- System Prompt: tweak the tutor's personality

> Frontend sends a demo `x-api-key` header (`dev-secret-123`) which the backend verifies. Change it if you want.

---
## Swap to real LLMs

### OpenAI
- Set in `backend/.env`:

  ```env
  PROVIDER=openai
  OPENAI_API_KEY=sk-...
  MODEL=gpt-4o-mini
  ```
- Restart `uvicorn` and choose **OpenAI** in Settings (or leave provider blank—server default applies).

### DeepSeek
- Set in `backend/.env`:

  ```env
  PROVIDER=deepseek
  DEEPSEEK_API_KEY=sk-...
  MODEL=deepseek-chat
  ```

---
## What to show in the teaser video
1. Dark/light toggle, ChatGPT‑like bubbles and composer.

2. Open **Settings** (react‑hook‑form), switch Provider from `mock` → `openai`/`deepseek`.

3. Send a few prompts; talk about the roadmap (HTML → CSS → JS → React → FastAPI → LLMs).


---
## Project Structure
```text
backend/
  app.py            # FastAPI app (providers: mock, openai, deepseek)
  requirements.txt
  .env.example
frontend/
  index.html
  package.json
  postcss.config.js
  tailwind.config.js
  .env.local.example
  src/
    main.jsx
    index.css
    ui/
      App.jsx
      Settings.jsx   # react-hook-form
```

---
## Notes
- This demo is **non‑streaming** to keep setup simple. You can add SSE later.

- Keep API keys on the server; never expose in the frontend.

- The mock provider ensures anyone can run this without any keys.

