import os, time, typing as T
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import traceback, json

load_dotenv()

DEFAULT_PROVIDER = os.getenv("PROVIDER", "openai")  # Changed from "mock" to "openai"
DEFAULT_MODEL = os.getenv("MODEL", "gpt-4o-mini")
API_KEY = os.getenv("API_KEY", "dev-secret-123")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY")
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")  # Added Claude support
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",")]


# ----- Schemas -----
Role = T.Literal["system", "user", "assistant"]

class Message(BaseModel):
    role: Role
    content: str

class ChatIn(BaseModel):
    provider: T.Literal["openai", "deepseek", "anthropic"] | None = None  # Removed "mock"
    model: str | None = None
    system: str | None = None
    messages: T.List[Message]
    temperature: float | None = 0.7
    max_tokens: int | None = None

class ChatOut(BaseModel):
    reply: str
    model: str
    provider: str
    usage: dict | None = None  # Added token usage info

app = FastAPI(title="Bootcamp Chat API (FastAPI)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if CORS_ORIGINS == ["*"] else CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    providers_available = {
        "openai": bool(OPENAI_API_KEY),
        "deepseek": bool(DEEPSEEK_API_KEY),
        "anthropic": bool(ANTHROPIC_API_KEY),
    }
    return {
        "ok": True,
        "default_provider": DEFAULT_PROVIDER,
        "default_model": DEFAULT_MODEL,
        "providers": providers_available
    }

# ----- Provider adapters -----

async def reply_openai(
    messages: T.List[Message],
    model: str,
    temperature: float = 0.7,
    max_tokens: int | None = None
) -> tuple[str, dict]:

    """Call OpenAI API"""
    if not OPENAI_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="OPENAI_API_KEY not configured on server"
        )
    
    try:
        from openai import OpenAI
        client = OpenAI(api_key=OPENAI_API_KEY)
        
        # Convert messages to OpenAI format
        chat = [{"role": m.role, "content": m.content} for m in messages]
        
        # Call API
        resp = client.chat.completions.create(
            model=model or "gpt-4o-mini",
            messages=chat,
            temperature=temperature,
            max_tokens=max_tokens
        )
        
        usage = {
            "prompt_tokens": resp.usage.prompt_tokens,
            "completion_tokens": resp.usage.completion_tokens,
            "total_tokens": resp.usage.total_tokens
        }
        
        return resp.choices[0].message.content or "", usage
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"OpenAI API error: {str(e)}"
        )

async def reply_deepseek(
    messages: T.List[Message],
    model: str,
    temperature: float = 0.7,
    max_tokens: int | None = None
) -> tuple[str, dict]:
    """Call DeepSeek API"""
    if not DEEPSEEK_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="DEEPSEEK_API_KEY not configured on server"
        )
    
    try:
        import httpx
        
        chat = [{"role": m.role, "content": m.content} for m in messages]
        url = "https://api.deepseek.com/chat/completions"
        headers = {
            "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": model or "deepseek-chat",
            "messages": chat,
            "temperature": temperature
        }
        if max_tokens:
            payload["max_tokens"] = max_tokens
        
        async with httpx.AsyncClient(timeout=60) as http:
            r = await http.post(url, headers=headers, json=payload)
            
            if r.status_code >= 400:
                raise HTTPException(
                    status_code=r.status_code,
                    detail=f"DeepSeek API error: {r.text}"
                )
            
            data = r.json()
        
        usage = data.get("usage", {})
        return data["choices"][0]["message"]["content"], usage
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"DeepSeek API error: {str(e)}"
        )

async def reply_anthropic(
    messages: T.List[Message],
    model: str,
    temperature: float = 0.7,
    max_tokens: int | None = None
) -> tuple[str, dict]:
    """Call Anthropic (Claude) API"""
    if not ANTHROPIC_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="ANTHROPIC_API_KEY not configured on server"
        )
    
    try:
        import httpx
        
        # Anthropic requires system message separate from messages
        system_msg = None
        chat_messages = []
        
        for m in messages:
            if m.role == "system":
                system_msg = m.content
            else:
                chat_messages.append({"role": m.role, "content": m.content})
        
        url = "https://api.anthropic.com/v1/messages"
        headers = {
            "x-api-key": ANTHROPIC_API_KEY,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json"
        }
        
        payload = {
            "model": model or "claude-3-5-sonnet-20241022",
            "messages": chat_messages,
            "temperature": temperature,
            "max_tokens": max_tokens or 4096
        }
        
        if system_msg:
            payload["system"] = system_msg
        
        async with httpx.AsyncClient(timeout=60) as http:
            r = await http.post(url, headers=headers, json=payload)
            
            if r.status_code >= 400:
                raise HTTPException(
                    status_code=r.status_code,
                    detail=f"Anthropic API error: {r.text}"
                )
            
            data = r.json()
        
        usage = {
            "prompt_tokens": data.get("usage", {}).get("input_tokens", 0),
            "completion_tokens": data.get("usage", {}).get("output_tokens", 0),
            "total_tokens": data.get("usage", {}).get("input_tokens", 0) + 
                          data.get("usage", {}).get("output_tokens", 0)
        }
        
        return data["content"][0]["text"], usage
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Anthropic API error: {str(e)}"
        )

@app.post("/chat", response_model=ChatOut)
async def chat(body: ChatIn, x_api_key: str = Header(None)):
    """Main chat endpoint - routes to appropriate provider"""
    
    # Validate API key
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API key")

    # Get provider and model
    provider = body.provider or DEFAULT_PROVIDER
    model = body.model or DEFAULT_MODEL
    messages = body.messages or []
    
    if not messages:
        raise HTTPException(status_code=400, detail="messages required")

    # Add system message if provided
    if body.system:
        messages = [Message(role="system", content=body.system)] + messages

    # Route to appropriate provider
    try:
        print('deepseek>>>', provider)
        if provider == "openai1":
            text, usage = await reply_openai(
                messages, model, body.temperature or 0.7, body.max_tokens
            )
        elif provider == "deepseek":
            text, usage = await reply_deepseek(
                messages, model, body.temperature or 0.7, body.max_tokens
            )
        elif provider == "anthropic":
            text, usage = await reply_anthropic(
                messages, model, body.temperature or 0.7, body.max_tokens
            )
        else:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown provider: {provider}. Available: openai, deepseek, anthropic"
            )
    except HTTPException:
        raise
    except Exception as e:
        tb = traceback.format_exc()
        print("OPENAI ERROR >>>", repr(e))
        print(tb)
        raise HTTPException(
            status_code=500,
            detail=f"OpenAI API error: {getattr(e, 'message', str(e))}"
        )

    return ChatOut(reply=text, model=model, provider=provider, usage=usage)

@app.get("/models")
def list_models():
    """List available models for each provider"""
    return {
        "openai": [
            "gpt-4o",
            "gpt-4o-mini",
            "gpt-4-turbo",
            "gpt-3.5-turbo"
        ],
        "deepseek": [
            "deepseek-chat",
            "deepseek-coder"
        ],
        "anthropic": [
            "claude-3-5-sonnet-20241022",
            "claude-3-opus-20240229",
            "claude-3-sonnet-20240229",
            "claude-3-haiku-20240307"
        ]
    }