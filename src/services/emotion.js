// 감정별 목소리 설정과 문장의 감정 분석
export const EMOTIONS = {
  neutral: { label: '평상시', pitch: 1.45, rate: 1.08, sample: '안녕, 오늘도 만나러 와 줬구나.' },
  joy: { label: '기쁨', pitch: 1.55, rate: 1.15, sample: '우리 해냈어, 정말 신나고 행복해!' },
  playful: { label: '장난', pitch: 1.5, rate: 1.1, sample: '헤헤, 그건 비밀이야. 한번 맞혀 봐!' },
  shy: { label: '부끄러움', pitch: 1.35, rate: 0.95, sample: '그렇게 말하면 조금 부끄러운데.' },
  sad: { label: '슬픔', pitch: 1.2, rate: 0.9, sample: '그랬구나, 나도 마음이 너무 슬퍼.' },
  surprised: { label: '놀람', pitch: 1.6, rate: 1.18, sample: '헉, 진짜? 깜짝 놀랐잖아!' },
  tender: { label: '다정함', pitch: 1.35, rate: 0.98, sample: '괜찮아, 내가 곁에서 응원할게.' },
}

// 표현이 가장 많이 나온 감정을 고릅니다. 개수가 같으면 위에 있는 감정이 먼저입니다.
const PATTERNS = [
  ['tender', /괜찮아|고마워|고생했|수고했|응원|걱정(하지|은)? ?(마|말)|곁에|토닥|힘내|사랑해|소중|잘 자|푹 쉬/g],
  ['sad', /슬프|슬퍼|슬픈|슬펐|속상|우울|눈물|울었|울고|힘들|힘든|외로|외롭|미안|아쉽|아쉬|안타깝|안타까|ㅠ+|ㅜ+/g],
  ['shy', /부끄|쑥스|창피|민망|수줍|두근|얼굴이? ?빨개/g],
  ['surprised', /헉|헐|깜짝|놀랐|놀라|놀라워|세상에|어머|우와|대박|(진짜|정말|뭐)\?|\?!|!\?/g],
  ['playful', /장난|메롱|헤헤|히히|킥킥|크크|ㅋ+|농담|놀려|비밀|맞혀 봐|맞춰 봐/g],
  ['joy', /기뻐|기쁘|기쁜|신나|신난|행복|좋아|최고|반가|반갑|재밌|재미있|축하|즐거|즐겁|야호|하하|해냈|!{2,}/g],
]

// "안 좋아", "슬프지 않아"처럼 부정하는 표현은 감정으로 세지 않습니다.
const NEGATED = /(^|\s)(안|못) \S+|\S+지(는|도)? ?(않|못|마|말)\S*/g

export function detectEmotion(sentence) {
  const affirmed = sentence.replace(NEGATED, ' ')
  let best = 'neutral'
  let bestCount = 0
  for (const [emotion, pattern] of PATTERNS) {
    // "걱정하지 마"는 다정한 말이므로 원래 문장에서 찾습니다.
    const count = (emotion === 'tender' ? sentence : affirmed).match(pattern)?.length ?? 0
    if (count > bestCount) {
      best = emotion
      bestCount = count
    }
  }
  return best
}
