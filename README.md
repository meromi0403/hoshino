# 캐릭터 챗봇

React + Vite + Tailwind CSS + PixiJS로 만든 말하는 캐릭터 챗봇입니다. 답변은 OpenAI API가 만듭니다.

## 내 컴퓨터에서 실행

1. `.env.example`을 복사해 `.env.local`을 만들고 `OPENAI_API_KEY`에 키를 넣습니다.
2. 아래 명령을 실행합니다.

```
npm install
npm run dev
```

키를 코드나 `VITE_`로 시작하는 변수에 넣으면 브라우저에 노출됩니다.

## Streamlit에 배포

Streamlit은 Node를 쓰지 않으므로, 미리 빌드한 화면(`streamlit_frontend/`)을 Python 앱이 보여 줍니다.

1. `src/`를 고쳤다면 `npm run build:streamlit`을 실행하고 `streamlit_frontend/`까지 함께 커밋합니다.
2. https://share.streamlit.io 에서 이 저장소를 고르고 Main file path를 `streamlit_app.py`로 정합니다.
3. Advanced settings의 Secrets에 아래 내용을 넣습니다.

```toml
OPENAI_API_KEY = "여기에 키"
APP_PASSWORD = "친구들에게 알려 줄 비밀번호"
```

`APP_PASSWORD`를 빼면 주소를 아는 누구나 쓸 수 있습니다. 메시지 수 제한은 `streamlit_app.py` 위쪽에서 바꿉니다.

## 구조

- `src/App.jsx`: 대화 상태 관리, 전체 화면 배치
- `src/components/CharacterStage.jsx`: PixiJS 캔버스를 React에 연결
- `src/components/ChatPanel.jsx`: 채팅 UI
- `src/pixi/character.js`: 캐릭터 그림과 애니메이션
- `src/pixi/lipsync.js`: 글자별 입 모양
- `src/services/voice.js`: 한국어 음성 재생, 음성과 글자 맞추기
- `src/services/emotion.js`: 감정별 목소리, 문장 감정 분석
- `src/services/voiceSettings.js`: 목소리 기본값, 슬라이더 값 저장
- `src/components/VoiceSettings.jsx`: 목소리 설정 화면
- `src/services/chat.js`: 답변 요청
- `src/services/streamlit.js`: Streamlit과 메시지 주고받기
- `server/persona.txt`: 캐릭터의 성격과 말투
- `server/chat.js`: 로컬 개발용 OpenAI 호출
- `streamlit_app.py`, `openai_chat.py`: Streamlit 배포용 화면과 OpenAI 호출
