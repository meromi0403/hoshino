import { askStreamlit, connectStreamlit } from './streamlit.js'

// npm run build:streamlit 으로 만든 화면인지
const IN_STREAMLIT = import.meta.env.MODE === 'streamlit'
if (IN_STREAMLIT) connectStreamlit()

// 로컬 개발 서버(server/chat.js)에 요청합니다.
async function askServer(messages) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  })
  return response.json().catch(() => null)
}

export async function sendMessage(messages) {
  // 오류 안내는 실제 대화가 아니므로 AI에게 보내지 않습니다.
  const history = messages.filter((message) => !message.isError).map(({ role, text }) => ({ role, text }))
  const data = await (IN_STREAMLIT ? askStreamlit(history) : askServer(history))
  if (!data?.reply) throw new Error(data?.error ?? '앗, 답변을 가져오지 못했어. 다시 말해 줄래?')
  return data.reply
}
