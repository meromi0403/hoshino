import { useEffect, useRef, useState } from 'react'
import VoiceSettings from './VoiceSettings.jsx'

const CHARACTER_NAME = '아이'

const ICON_BUTTON =
  'rounded-full px-2 py-1 text-lg transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-lavender'

// 흰색 육각 별빛
function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5 fill-white drop-shadow-[0_0_4px_var(--color-lavender)]">
      <path d="M12 0 14 8.54 22.39 6 16 12 22.39 18 14 15.46 12 24 10 15.46 1.61 18 8 12 1.61 6 10 8.54Z" />
    </svg>
  )
}

export default function ChatPanel({
  messages,
  status,
  muted,
  voicePlaying,
  onToggleMuted,
  voiceSettings,
  onVoiceSettingsChange,
  onPreview,
  onSend,
}) {
  const [input, setInput] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const listRef = useRef(null)
  const busy = status !== 'idle'

  useEffect(() => {
    const list = listRef.current
    list.scrollTop = list.scrollHeight
  }, [messages, status, settingsOpen])

  function handleSubmit(event) {
    event.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    setInput('')
    onSend(text)
  }

  const muteLabel = muted ? '소리 켜기' : '소리 끄기'

  return (
    <section aria-label="채팅" className="flex h-1/2 flex-col border-lavender/20 bg-navy/50 max-md:border-t md:h-full md:w-96 md:border-l">
      <header className="flex items-center gap-2 border-b border-lavender/20 px-4 py-2">
        <h1 className="flex-1 font-medium">채팅</h1>
        <button
          type="button"
          onClick={onToggleMuted}
          aria-label={muteLabel}
          title={muteLabel}
          className={`${ICON_BUTTON} ${
            voicePlaying ? 'bg-idol-purple/40 shadow-[0_0_14px_var(--color-idol-purple)] motion-safe:animate-voice-glow' : ''
          }`}
        >
          {muted ? '🔇' : '🔊'}
        </button>
        <button
          type="button"
          onClick={() => setSettingsOpen(!settingsOpen)}
          aria-label="목소리 설정"
          aria-expanded={settingsOpen}
          title="목소리 설정"
          className={ICON_BUTTON}
        >
          ⚙️
        </button>
      </header>

      {settingsOpen && (
        <VoiceSettings
          settings={voiceSettings}
          onChange={onVoiceSettingsChange}
          onPreview={onPreview}
          busy={busy}
          muted={muted}
        />
      )}

      <ul ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map(({ id, role, text }) => (
          <li
            key={id}
            className={`flex flex-col gap-1 motion-safe:animate-message-in ${role === 'user' ? 'items-end' : 'items-start'}`}
          >
            {role === 'assistant' && (
              <span className="flex items-center gap-1.5 pl-1 text-sm font-medium text-starlight">
                {CHARACTER_NAME}
                <StarIcon />
              </span>
            )}
            <p
              className={`max-w-[80%] rounded-2xl px-4 py-2 break-words whitespace-pre-wrap text-white ${
                role === 'user' ? 'rounded-br-md bg-user-bubble' : 'rounded-bl-md border border-lavender/35 bg-idol-purple/20'
              }`}
            >
              {text}
            </p>
          </li>
        ))}
        {status === 'thinking' && <li className="text-sm text-lavender motion-safe:animate-message-in">생각하는 중…</li>}
      </ul>

      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-lavender/20 p-4">
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="메시지를 입력하세요"
          aria-label="메시지"
          maxLength={1000}
          className="min-w-0 flex-1 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-white outline-none backdrop-blur-md transition placeholder:text-lavender/80 focus:border-idol-pink focus:shadow-[0_0_0_1px_var(--color-idol-pink),0_0_16px_rgb(255_61_154/0.55)]"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="shrink-0 rounded-xl bg-idol-pink px-4 py-2 font-bold text-navy transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-starlight disabled:opacity-45"
        >
          보내기
        </button>
      </form>
    </section>
  )
}
