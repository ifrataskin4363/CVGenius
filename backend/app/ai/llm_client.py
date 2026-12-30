import json
import re
from datetime import datetime, timezone
import requests
from flask import current_app
from app.extensions import db


class LLMError(Exception):
    """Raised when the configured LLM provider fails or returns invalid data."""


class DailyLimitExceededError(Exception):
    """Raised when a user reaches their configured daily AI quota."""


def is_live_ai_configured() -> bool:
    return bool(current_app.config.get("AI_API_KEY", "").strip())


def check_and_increment_ai_quota(user) -> None:
    """Track per-user daily AI calls to prevent abuse and surprise API bills."""
    limit = int(current_app.config.get("AI_DAILY_LIMIT", 50))
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if user.ai_calls_date != today:
        user.ai_calls_date = today
        user.ai_calls_count = 0
    if user.ai_calls_count >= limit:
        raise DailyLimitExceededError(
            f"You have reached your daily AI usage limit ({limit} requests). Please try again tomorrow."
        )
    user.ai_calls_count += 1
    db.session.commit()


def _extract_json_block(text: str) -> dict:
    """Robustly parse JSON from an LLM response (handles optional markdown fences)."""
    cleaned = (text or "").strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    try:
        data = json.loads(cleaned)
        if isinstance(data, dict):
            return data
    except json.JSONDecodeError:
        pass
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end > start:
        try:
            data = json.loads(cleaned[start : end + 1])
            if isinstance(data, dict):
                return data
        except json.JSONDecodeError as exc:
            raise LLMError("AI provider returned malformed JSON.") from exc
    raise LLMError("AI provider did not return valid JSON.")


def _call_openai_compatible(messages: list[dict], expect_json: bool = False) -> tuple[str, str]:
    api_key = current_app.config["AI_API_KEY"]
    provider = current_app.config.get("AI_PROVIDER", "openai")
    model = current_app.config.get("AI_MODEL", "gpt-4o-mini")
    base_url = current_app.config.get("AI_BASE_URL", "").rstrip("/")
    timeout = int(current_app.config.get("AI_TIMEOUT_SECONDS", 45))

    if not base_url:
        if provider == "groq":
            base_url = "https://api.groq.com/openai/v1"
        elif provider == "openrouter":
            base_url = "https://openrouter.ai/api/v1"
        else:
            base_url = "https://api.openai.com/v1"

    url = f"{base_url}/chat/completions"
    payload = {
        "model": model,
        "messages": messages,
        "temperature": 0.35 if expect_json else 0.6,
    }
    if expect_json and provider in ("openai", "groq"):
        payload["response_format"] = {"type": "json_object"}

    try:
        resp = requests.post(
            url,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json=payload,
            timeout=timeout,
        )
    except requests.Timeout as exc:
        raise LLMError("AI request timed out. Please try again.") from exc
    except requests.RequestException as exc:
        raise LLMError("Could not reach the AI service. Please check network/configuration.") from exc

    if resp.status_code >= 400:
        raise LLMError(f"AI service returned status {resp.status_code}. Please verify your API key and model.")

    body = resp.json()
    try:
        content = body["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as exc:
        raise LLMError("Unexpected response format from AI provider.") from exc
    return content, model


def _call_gemini(messages: list[dict], expect_json: bool = False) -> tuple[str, str]:
    api_key = current_app.config["AI_API_KEY"]
    model = current_app.config.get("AI_MODEL", "gemini-2.0-flash")
    timeout = int(current_app.config.get("AI_TIMEOUT_SECONDS", 45))

    system_parts = [m["content"] for m in messages if m["role"] == "system"]
    contents = []
    for m in messages:
        if m["role"] == "system":
            continue
        role = "model" if m["role"] == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": m["content"]}]})

    payload: dict = {
        "contents": contents,
        "generationConfig": {"temperature": 0.35 if expect_json else 0.6},
    }
    if expect_json:
        payload["generationConfig"]["responseMimeType"] = "application/json"
    if system_parts:
        payload["systemInstruction"] = {"parts": [{"text": "\n\n".join(system_parts)}]}

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    try:
        resp = requests.post(
            url,
            params={"key": api_key},
            headers={"Content-Type": "application/json"},
            json=payload,
            timeout=timeout,
        )
    except requests.Timeout as exc:
        raise LLMError("Gemini AI request timed out. Please try again.") from exc
    except requests.RequestException as exc:
        raise LLMError("Could not reach Gemini AI service.") from exc

    if resp.status_code >= 400:
        raise LLMError(f"Gemini AI returned status {resp.status_code}. Check AI_API_KEY and AI_MODEL.")

    body = resp.json()
    try:
        text = body["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError, TypeError) as exc:
        raise LLMError("Unexpected response format from Gemini AI.") from exc
    return text, model


def call_llm(messages: list[dict], expect_json: bool = False) -> tuple[dict | str, str]:
    """Dispatch request to configured provider. Returns (parsed_json_or_text, model_name)."""
    provider = current_app.config.get("AI_PROVIDER", "openai")
    if provider == "gemini":
        raw, model = _call_gemini(messages, expect_json=expect_json)
    else:
        raw, model = _call_openai_compatible(messages, expect_json=expect_json)

    if expect_json:
        return _extract_json_block(raw), model
    return raw.strip(), model
