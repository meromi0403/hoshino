import { useState } from 'react'
import { EMOTIONS } from '../services/emotion.js'
import { DEFAULT_SETTINGS, LIMITS } from '../services/voiceSettings.js'

const SLIDERS = [
  { name: 'pitch', label: '높이' },
  { name: 'rate', label: '빠르기' },
]

export default function VoiceSettings({ settings, onChange, onPreview, busy, muted }) {
  const [emotion, setEmotion] = useState('neutral')
  const [failed, setFailed] = useState(false)

  async function handlePreview() {
    setFailed(false)
    setFailed(!(await onPreview(emotion)))
  }

  return (
    <section aria-label="목소리 설정" className="space-y-3 border-b border-lavender/20 bg-white/5 p-4 text-sm">
      {SLIDERS.map(({ name, label }) => (
        <label key={name} className="flex items-center gap-3">
          <span className="w-12 shrink-0">{label}</span>
          <input
            type="range"
            min={LIMITS[name].min}
            max={LIMITS[name].max}
            step={0.01}
            value={settings[name]}
            onChange={(event) => onChange({ ...settings, [name]: Number(event.target.value) })}
            className="min-w-0 flex-1 accent-idol-pink"
          />
          <span className="w-9 shrink-0 text-right tabular-nums">{settings[name].toFixed(2)}</span>
        </label>
      ))}

      <div className="flex gap-2">
        <select
          aria-label="미리 들을 감정"
          value={emotion}
          onChange={(event) => setEmotion(event.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-white/20 bg-[#2a1d4d] px-2 py-1.5"
        >
          {Object.entries(EMOTIONS).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handlePreview}
          disabled={busy || muted}
          className="shrink-0 rounded-lg bg-idol-purple/60 px-3 py-1.5 font-medium text-white hover:bg-idol-purple/80 disabled:opacity-40"
        >
          미리 듣기
        </button>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_SETTINGS)}
          className="shrink-0 rounded-lg border border-white/20 px-3 py-1.5 hover:bg-white/10"
        >
          기본값
        </button>
      </div>

      {muted && <p className="text-lavender">소리가 꺼져 있어요. 소리를 켜면 미리 들을 수 있어요.</p>}
      {failed && !muted && (
        <p role="alert" className="text-pink-300">
          음성을 재생하지 못했어요. 이 기기에 한국어 음성이 있는지 확인해 주세요.
        </p>
      )}
    </section>
  )
}
