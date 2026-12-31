// Streamlit 안에서 실행될 때 Python(streamlit_app.py)과 메시지를 주고받습니다.
const TIMEOUT = 60_000
const pending = new Map()

function post(type, data) {
  window.parent.postMessage({ isStreamlitMessage: true, type, ...data }, '*')
}

export function connectStreamlit() {
  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.data?.type !== 'streamlit:render') return
    const response = event.data.args?.response
    pending.get(response?.id)?.(response)
  })
  post('streamlit:componentReady', { apiVersion: 1 })
  post('streamlit:setFrameHeight', { height: 700 })
}

export function askStreamlit(messages) {
  const id = crypto.randomUUID()
  return new Promise((resolve) => {
    const finish = (response) => {
      clearTimeout(timer)
      pending.delete(id)
      resolve(response)
    }
    const timer = setTimeout(() => finish({ error: '서버가 대답하지 않아. 페이지를 새로고침해 줘.' }), TIMEOUT)
    pending.set(id, finish)
    post('streamlit:setComponentValue', { value: { id, messages }, dataType: 'json' })
  })
}
