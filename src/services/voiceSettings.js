import { EMOTIONS } from './emotion.js'

export const PITCH = 1.45
export const RATE = 1.08
export const VOLUME = 1.0

export const DEFAULT_SETTINGS = { pitch: PITCH, rate: RATE }
export const LIMITS = { pitch: { min: 0.5, max: 2 }, rate: { min: 0.5, max: 2 } }

const STORAGE_KEY = 'voice-settings'

const clamp = (value, { min, max }) => Math.min(max, Math.max(min, value))
const round = (value) => Math.round(value * 100) / 100

// 슬라이더 값은 평상시 목소리입니다. 감정별 차이는 그대로 더해집니다.
export function getVoiceFor(emotion, settings) {
  const { pitch, rate } = EMOTIONS[emotion]
  return {
    pitch: round(clamp(settings.pitch + pitch - PITCH, LIMITS.pitch)),
    rate: round(clamp(settings.rate + rate - RATE, LIMITS.rate)),
    volume: VOLUME,
  }
}

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Number.isFinite(saved?.pitch) && Number.isFinite(saved?.rate)) {
      return { pitch: clamp(saved.pitch, LIMITS.pitch), rate: clamp(saved.rate, LIMITS.rate) }
    }
  } catch {
    // 저장소를 쓸 수 없으면 기본값을 씁니다.
  }
  return DEFAULT_SETTINGS
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // 저장하지 못해도 지금 화면에서는 계속 적용됩니다.
  }
}
