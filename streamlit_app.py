import hmac
import os
import threading
from datetime import date
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

from openai_chat import ChatError, ask_openai

# 공개된 앱에서 API 요금이 너무 많이 나오지 않게 막는 한도입니다.
SESSION_LIMIT = 30  # 한 사람이 한 번 접속해서 보낼 수 있는 메시지 수
DAILY_LIMIT = 300  # 모든 사람을 합쳐 하루에 보낼 수 있는 메시지 수

# npm run build:streamlit 으로 만든 화면입니다.
FRONTEND = Path(__file__).parent / "streamlit_frontend"
character_chat = components.declare_component("character_chat", path=str(FRONTEND))


def get_setting(name):
    try:
        value = st.secrets.get(name)
    except FileNotFoundError:
        value = None
    return str(value or os.environ.get(name) or "").strip()


@st.cache_resource
def get_daily_usage():
    return {"lock": threading.Lock(), "day": None, "count": 0}


def use_quota():
    if st.session_state.get("sent", 0) >= SESSION_LIMIT:
        raise ChatError("오늘은 이야기를 정말 많이 했네! 다음에 또 만나자.")
    usage = get_daily_usage()
    with usage["lock"]:
        if usage["day"] != date.today():
            usage.update(day=date.today(), count=0)
        if usage["count"] >= DAILY_LIMIT:
            raise ChatError("오늘 준비된 대화를 모두 썼어. 내일 다시 만나자!")
        usage["count"] += 1
    st.session_state.sent = st.session_state.get("sent", 0) + 1


def require_password():
    """Secrets에 APP_PASSWORD를 넣으면 비밀번호를 아는 사람만 쓸 수 있습니다."""
    password = get_setting("APP_PASSWORD")
    if not password or st.session_state.get("allowed"):
        return
    st.title("캐릭터 챗봇")
    entered = st.text_input("비밀번호", type="password")
    if entered and hmac.compare_digest(entered.encode(), password.encode()):
        st.session_state.allowed = True
        st.rerun()
    if entered:
        st.error("비밀번호가 맞지 않아요.")
    st.stop()


st.set_page_config(page_title="캐릭터 챗봇", page_icon="⭐", layout="wide")
require_password()

st.markdown(
    """<style>
    [data-testid="stHeader"] { display: none; }
    [data-testid="stMainBlockContainer"] { padding: 0; max-width: none; }
    [data-testid="stMain"] { overflow: hidden; }
    [data-testid="stMainBlockContainer"] [data-testid="stVerticalBlock"] { gap: 0; }
    [data-testid="stMainBlockContainer"] iframe { height: 100dvh; display: block; }
    </style>""",
    unsafe_allow_html=True,
)

# 화면이 보낸 질문(request)을 받아 답변하고, 다시 실행해 결과(response)를 화면에 전달합니다.
request = character_chat(response=st.session_state.get("response"), key="chat", default=None)

if request and request.get("id") != st.session_state.get("handled_id"):
    st.session_state.handled_id = request.get("id")
    try:
        use_quota()
        reply = ask_openai(request.get("messages"), get_setting("OPENAI_API_KEY"), get_setting("OPENAI_MODEL"))
        response = {"id": request.get("id"), "reply": reply}
    except ChatError as error:
        response = {"id": request.get("id"), "error": str(error)}
    st.session_state.response = response
    st.rerun()
