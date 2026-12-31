"""Streamlit 배포용 OpenAI 호출 코드. 로컬 개발용 server/chat.js와 같은 일을 합니다."""

from pathlib import Path

import requests

DEFAULT_MODEL = "gpt-6-luna"
MAX_HISTORY = 20
MAX_TEXT_LENGTH = 2000
PERSONA_FILE = Path(__file__).parent / "server" / "persona.txt"


class ChatError(Exception):
    """사용자에게 그대로 보여 줘도 되는 오류"""


def _clean_messages(messages):
    if not isinstance(messages, list) or not messages:
        raise ChatError("메시지가 비어 있어.")
    for message in messages:
        if (
            not isinstance(message, dict)
            or message.get("role") not in ("user", "assistant")
            or not isinstance(message.get("text"), str)
            or len(message["text"]) > MAX_TEXT_LENGTH
        ):
            raise ChatError("메시지가 너무 길거나 올바르지 않아.")
    return [{"role": m["role"], "content": m["text"]} for m in messages[-MAX_HISTORY:]]


def _describe_error(status, error):
    code = error.get("code") or ""
    if status == 401:
        return "OpenAI API 키가 올바르지 않아. Secrets 설정을 확인해 줘."
    if status == 404:
        return "설정한 AI 모델을 쓸 수 없어. OPENAI_MODEL을 확인해 줘."
    if code != "rate_limit_exceeded" and (
        error.get("type") == "insufficient_quota" or "balance" in code or "quota" in code or code.endswith("limit_exceeded")
    ):
        return "OpenAI 사용 한도나 잔액이 부족해. 결제 설정을 확인해 줘."
    if status == 429:
        return "지금 요청이 너무 많아. 잠시 뒤에 다시 말해 줘."
    return "AI 서버에 문제가 생겼어. 잠시 뒤에 다시 말해 줘."


def ask_openai(messages, api_key, model=None):
    if not api_key:
        raise ChatError("아직 OpenAI API 키가 없어. Streamlit Secrets에 키를 넣어 줘.")
    body = {
        "model": model or DEFAULT_MODEL,
        "instructions": PERSONA_FILE.read_text(encoding="utf-8"),
        "input": _clean_messages(messages),
        "reasoning": {"effort": "none"},
        "max_output_tokens": 500,
        "store": False,
    }
    try:
        response = requests.post(
            "https://api.openai.com/v1/responses",
            headers={"Authorization": f"Bearer {api_key}"},
            json=body,
            timeout=30,
        )
        data = response.json()
    except (requests.RequestException, ValueError) as error:
        print("OpenAI 연결 실패:", type(error).__name__)
        raise ChatError("AI 서버에 연결하지 못했어. 잠시 뒤에 다시 말해 줘.") from error

    if not response.ok:
        error = data.get("error") or {}
        print("OpenAI 오류:", response.status_code, error.get("type"), error.get("code"))
        raise ChatError(_describe_error(response.status_code, error))

    parts = [
        part
        for item in data.get("output") or []
        if item.get("type") == "message"
        for part in item.get("content") or []
    ]
    reply = "".join(part["text"] for part in parts if part.get("type") == "output_text").strip()
    if reply:
        return reply
    if any(part.get("type") == "refusal" for part in parts):
        return "음, 그 이야기는 하기 어려워. 우리 다른 이야기 하자!"
    raise ChatError("AI가 빈 답변을 보냈어. 다시 말해 줄래?")
