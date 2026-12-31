import { getCharDuration } from '../pixi/lipsync.js'
import { detectEmotion } from './emotion.js'
import { getVoiceFor } from './voiceSettings.js'

const START_TIMEOUT = 4000
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function findKoreanVoice() {
  if (!('speechSynthesis' in window)) return null
  // 음성 목록은 페이지가 열린 뒤 늦게 준비되기도 합니다.
  if (speechSynthesis.getVoices().length === 0) {
    await Promise.race([
      new Promise((resolve) => speechSynthesis.addEventListener('voiceschanged', resolve, { once: true })),
      wait(1000),
    ])
  }
  const voices = speechSynthesis.getVoices().filter((voice) => /^ko\b/i.test(voice.lang))
  // 온라인 음성은 답변 내용을 외부 서버로 보내므로 컴퓨터에 설치된 음성을 먼저 씁니다.
  return voices.find((voice) => voice.localService) ?? voices[0] ?? null
}

// 문장 사이에 쉬는 시간(ms)
function getPause(sentence) {
  const text = sentence.trimEnd()
  if (/(…|\.\.)["'”’)]?$/.test(text)) return 250
  if (/\?["'”’)]?$/.test(text)) return 200
  if (/!["'”’)]?$/.test(text)) return 120
  return 170
}

function createReader(text, onChar) {
  let position = 0
  return {
    get position() {
      return position
    },
    get done() {
      return position >= text.length
    },
    // 다음 글자가 새 단어의 시작인지
    get atWordStart() {
      return position > 0 && /\s/.test(text[position - 1]) && /\S/.test(text[position] ?? '')
    },
    next() {
      const char = String.fromCodePoint(text.codePointAt(position))
      position += char.length
      onChar(char)
      return char
    },
  }
}

// 문장 하나를 소리 내어 읽습니다. 끝까지 읽으면 true, 읽지 못했거나 중간에 꺼지면 false
async function playVoice(text, voice, sound, reader, isMuted, onPlaying) {
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = voice.lang
  utterance.pitch = sound.pitch
  utterance.rate = sound.rate
  utterance.volume = sound.volume

  const askedAt = performance.now()
  let startedAt = 0
  let result = null
  let nextAt = 0
  let pace = 158 / sound.rate // 글자당 시간(ms). 실제 음성 속도에 맞춰 조정됩니다.
  let lastBoundary = null

  utterance.onstart = () => {
    startedAt = performance.now()
    onPlaying?.(true)
  }
  utterance.onend = () => {
    result = true
  }
  utterance.onerror = () => {
    result = false
  }
  utterance.onboundary = ({ name, charIndex }) => {
    if (name && name !== 'word') return
    const now = performance.now()
    if (lastBoundary && charIndex > lastBoundary.charIndex) {
      const measured = (now - lastBoundary.at) / (charIndex - lastBoundary.charIndex)
      pace = (pace + Math.min(300, Math.max(80, measured))) / 2
    }
    lastBoundary = { charIndex, at: now }
    // 음성이 읽기 시작한 단어까지 글자를 따라잡습니다.
    while (!reader.done && reader.position <= charIndex) reader.next()
    nextAt = now + pace
  }

  speechSynthesis.speak(utterance)
  while (result === null) {
    await wait(15)
    const now = performance.now()
    if (isMuted() || (!startedAt && now - askedAt > START_TIMEOUT)) {
      speechSynthesis.cancel()
      return false
    }
    if (!startedAt) continue
    // 종료 신호가 오지 않는 브라우저에서도 멈추지 않게 합니다.
    if (now - startedAt > 500 && !speechSynthesis.speaking) return true
    // 단어 위치를 알려 주는 음성이라면 다음 단어를 읽을 때까지 기다립니다.
    if (reader.done || now < nextAt || (lastBoundary && reader.atWordStart)) continue
    reader.next()
    nextAt = now + pace
  }
  return result
}

// 답변을 문장마다 감정에 맞는 목소리로 말합니다. 글자를 말할 때마다 onChar(글자)를 부릅니다.
// emotion을 주면 분석하지 않고 그 감정으로 말합니다. 끝까지 소리가 났으면 true를 돌려줍니다.
// 소리가 나기 시작하거나 중간에 멈추면 onPlaying(true/false)을 부릅니다.
export async function speak(text, { emotion, isMuted, getSettings, onChar, onPlaying }) {
  let voice = isMuted() ? null : await findKoreanVoice()
  let voiced = voice !== null
  const sentences = text.split(/(?<=[.!?…]["'”’)]?\s+|\n)(?=\S)/)
  for (const [index, sentence] of sentences.entries()) {
    const reader = createReader(sentence, onChar)
    if (voice && !isMuted() && /[\p{L}\p{N}]/u.test(sentence)) {
      const sound = getVoiceFor(emotion ?? detectEmotion(sentence), getSettings())
      const finished = await playVoice(sentence, voice, sound, reader, isMuted, onPlaying)
      if (finished) {
        while (!reader.done) reader.next()
        if (index < sentences.length - 1) await wait(getPause(sentence))
      } else {
        voiced = false
        onPlaying?.(false)
        if (!isMuted()) voice = null // 음성이 고장 나면 남은 답변은 글자로만 보여 줍니다.
      }
    }
    while (!reader.done) await wait(getCharDuration(reader.next()))
  }
  return voiced
}
