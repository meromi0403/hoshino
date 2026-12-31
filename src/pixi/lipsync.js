// 글자 하나를 입 모양으로 바꿉니다.
// open: 벌린 정도(0~1), width: 입 너비(1이 보통), startClosed/endClosed: ㅁ·ㅂ·ㅍ처럼 입술이 닫히는 소리
const CLOSED = { open: 0, width: 0.8 }
const A = { open: 1, width: 1 }
const EO = { open: 0.75, width: 0.85 }
const E = { open: 0.55, width: 1.1 }
const O = { open: 0.6, width: 0.55 }
const U = { open: 0.35, width: 0.45 }
const EU = { open: 0.22, width: 1.1 }
const I = { open: 0.28, width: 1.2 }

// 유니코드 중성 순서: ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ
const VOWELS = [A, E, A, E, EO, E, EO, E, O, A, E, E, O, U, EO, E, I, U, EU, I, I]
const LATIN = { a: A, e: E, i: I, o: O, u: U, y: I }

const CLOSED_INITIALS = new Set([6, 7, 8, 17]) // ㅁ ㅂ ㅃ ㅍ
const CLOSED_FINALS = new Set([10, 14, 16, 17, 18, 26]) // ㄻ ㄿ ㅁ ㅂ ㅄ ㅍ

export function getMouthShape(char) {
  const code = char.charCodeAt(0) - 0xac00
  if (code >= 0 && code < 11172) {
    return {
      ...VOWELS[Math.floor((code % 588) / 28)],
      startClosed: CLOSED_INITIALS.has(Math.floor(code / 588)),
      endClosed: CLOSED_FINALS.has(code % 28),
    }
  }
  if (/[a-z]/i.test(char)) {
    const lower = char.toLowerCase()
    return LATIN[lower] ?? ('mbp'.includes(lower) ? CLOSED : EU)
  }
  if (/\p{N}/u.test(char)) return E
  return CLOSED
}

// 글자 하나를 말하는 시간(ms)
export function getCharDuration(char) {
  if (/[.!?…\n]/.test(char)) return 280
  if (/[,~]/.test(char)) return 180
  if (/[a-z]/i.test(char)) return 60
  if (/[\p{L}\p{N}]/u.test(char)) return 120
  return 60
}
