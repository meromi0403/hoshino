import { useRef, useState } from 'react'
import CharacterStage from './components/CharacterStage.jsx'
import ChatPanel from './components/ChatPanel.jsx'
import { sendMessage } from './services/chat.js'
import { EMOTIONS } from './services/emotion.js'
import { speak } from './services/voice.js'
import { loadSettings, saveSettings } from './services/voiceSettings.js'

const GREETING = { id: 'greeting', role: 'assistant', text: '안녕! 만나서 반가워. 무슨 이야기 할까?' }

export default function App() {
  const [messages, setMessages] = useState([GREETING])
  // idle: 대기, thinking: 답변 기다리는 중, talking: 말하는 중
  const [status, setStatus] = useState('idle')
  // 지금 말하는 글자. 캐릭터의 입 모양을 정합니다.
  const [speech, setSpeech] = useState(null)
  const [muted, setMuted] = useState(false)
  const [voicePlaying, setVoicePlaying] = useState(false)
  const [voiceSettings, setVoiceSettings] = useState(loadSettings)
  // 말하는 도중에 바꿔도 바로 반영되도록 ref에도 저장합니다.
  const mutedRef = useRef(false)
  const settingsRef = useRef(voiceSettings)

  function toggleMuted() {
    mutedRef.current = !mutedRef.current
    setMuted(mutedRef.current)
  }

  function changeVoiceSettings(settings) {
    settingsRef.current = settings
    setVoiceSettings(settings)
    saveSettings(settings)
  }

  // 말하는 동안 입을 움직이고, 지금까지 말한 글자를 onText로 알려 줍니다.
  async function say(text, { emotion, onText } = {}) {
    let spoken = ''
    setStatus('talking')
    try {
      return await speak(text.normalize('NFC'), {
        emotion,
        isMuted: () => mutedRef.current,
        getSettings: () => settingsRef.current,
        onPlaying: setVoicePlaying,
        onChar: (char) => {
          spoken += char
          onText?.(spoken)
          setSpeech({ char, index: spoken.length })
        },
      })
    } finally {
      setSpeech(null)
      setVoicePlaying(false)
      setStatus('idle')
    }
  }

  async function handleSend(text) {
    const history = [...messages, { id: crypto.randomUUID(), role: 'user', text }]
    setMessages(history)
    setStatus('thinking')

    const id = crypto.randomUUID()
    try {
      const reply = await sendMessage(history)
      await say(reply, {
        onText: (spoken) => setMessages([...history, { id, role: 'assistant', text: spoken }]),
      })
    } catch (error) {
      console.error(error)
      setMessages([...history, { id, role: 'assistant', text: error.message, isError: true }])
      setStatus('idle')
    }
  }

  // 소리가 났으면 true
  function handlePreview(emotion) {
    return say(EMOTIONS[emotion].sample, { emotion })
  }

  return (
    <main className="flex h-dvh flex-col bg-night text-white md:flex-row">
      <section className="min-h-0 min-w-0 flex-1 bg-spotlight" aria-label="캐릭터">
        <CharacterStage status={status} speech={speech} />
      </section>
      <ChatPanel
        messages={messages}
        status={status}
        muted={muted}
        voicePlaying={voicePlaying}
        onToggleMuted={toggleMuted}
        voiceSettings={voiceSettings}
        onVoiceSettingsChange={changeVoiceSettings}
        onPreview={handlePreview}
        onSend={handleSend}
      />
    </main>
  )
}
