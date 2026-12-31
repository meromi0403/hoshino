import { readFile } from 'node:fs/promises'

// OpenAI에 답변을 요청하는 서버 코드입니다. API 키는 여기서만 쓰이고 브라우저로 가지 않습니다.

const DEFAULT_MODEL = 'gpt-6-luna'
const MAX_BODY_BYTES = 200_000
const MAX_HISTORY = 20 // 최근 메시지만 보내 비용을 줄입니다.
const MAX_TEXT_LENGTH = 2000

// 캐릭터의 성격과 말투는 persona.txt에서 바꿀 수 있습니다. 저장하면 다음 답변부터 적용됩니다.
const PERSONA_FILE = new URL('./persona.txt', import.meta.url)

class ChatError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function readMessages(req) {
  // JSON만 받으면 다른 웹사이트가 몰래 이 주소를 호출하기 어렵습니다.
  if (!req.headers['content-type']?.startsWith('application/json')) {
    throw new ChatError(415, '요청 형식이 올바르지 않아.')
  }
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new ChatError(413, '대화가 너무 길어.')
    chunks.push(chunk)
  }

  let messages
  try {
    messages = JSON.parse(Buffer.concat(chunks).toString('utf8')).messages
  } catch {
    throw new ChatError(400, '요청 형식이 올바르지 않아.')
  }
  const valid =
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.every(
      (message) =>
        ['user', 'assistant'].includes(message?.role) &&
        typeof message.text === 'string' &&
        message.text.length <= MAX_TEXT_LENGTH,
    )
  if (!valid) throw new ChatError(400, '메시지가 비어 있거나 너무 길어.')
  return messages.slice(-MAX_HISTORY)
}

function describeOpenAIError(status, error) {
  if (status === 401) return 'OpenAI API 키가 올바르지 않아. .env.local 파일을 확인해 줘.'
  if (status === 404) return '설정한 AI 모델을 쓸 수 없어. OPENAI_MODEL을 확인해 줘.'
  if (error?.type === 'insufficient_quota' || /balance|quota|limit_exceeded$/.test(error?.code ?? '')) {
    if (error.code !== 'rate_limit_exceeded') return 'OpenAI 사용 한도나 잔액이 부족해. 결제 설정을 확인해 줘.'
  }
  if (status === 429) return '지금 요청이 너무 많아. 잠시 뒤에 다시 말해 줘.'
  return 'AI 서버에 문제가 생겼어. 잠시 뒤에 다시 말해 줘.'
}

async function askOpenAI(messages, { apiKey, model }) {
  let response
  let data
  try {
    response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        instructions: await readFile(PERSONA_FILE, 'utf8'),
        input: messages.map(({ role, text }) => ({ role, content: text })),
        reasoning: { effort: 'none' },
        max_output_tokens: 500,
        store: false,
      }),
      signal: AbortSignal.timeout(30_000),
    })
    data = await response.json()
  } catch (error) {
    console.error('OpenAI 연결 실패:', error.name, error.message)
    throw new ChatError(502, 'AI 서버에 연결하지 못했어. 인터넷 연결을 확인해 줘.')
  }

  if (!response.ok) {
    console.error('OpenAI 오류:', response.status, data?.error?.type, data?.error?.code)
    throw new ChatError(502, describeOpenAIError(response.status, data?.error))
  }

  const parts = (data.output ?? []).filter((item) => item.type === 'message').flatMap((item) => item.content ?? [])
  const reply = parts
    .filter((part) => part.type === 'output_text')
    .map((part) => part.text)
    .join('')
    .trim()
  if (reply) return reply
  if (parts.some((part) => part.type === 'refusal')) return '음, 그 이야기는 하기 어려워. 우리 다른 이야기 하자!'
  console.error('OpenAI 빈 답변:', data.status, data.incomplete_details)
  throw new ChatError(502, 'AI가 빈 답변을 보냈어. 다시 말해 줄래?')
}

function createHandler(env) {
  return async (req, res) => {
    let status = 200
    let body
    try {
      if (req.method !== 'POST') throw new ChatError(405, 'POST 요청만 받을 수 있어.')
      const messages = await readMessages(req)
      const apiKey = env.OPENAI_API_KEY?.trim()
      if (!apiKey) throw new ChatError(503, '아직 OpenAI API 키가 없어. .env.local 파일에 키를 넣어 줘.')
      body = { reply: await askOpenAI(messages, { apiKey, model: env.OPENAI_MODEL?.trim() || DEFAULT_MODEL }) }
    } catch (error) {
      if (!(error instanceof ChatError)) console.error(error)
      status = error instanceof ChatError ? error.status : 500
      body = { error: error instanceof ChatError ? error.message : '서버에 문제가 생겼어.' }
    }
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify(body))
  }
}

// npm run dev와 npm run preview에서 /api/chat 주소를 제공합니다.
export function chatApi(env) {
  const mount = (server) => {
    server.middlewares.use('/api/chat', createHandler(env))
  }
  return { name: 'chat-api', configureServer: mount, configurePreviewServer: mount }
}
