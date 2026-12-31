import { Assets, Container, Graphics, Sprite } from 'pixi.js'
import characterUrl from '../assets/character.png'
import { getMouthShape } from './lipsync.js'

// 아래 좌표는 모두 character.png(500x687)의 픽셀 위치입니다.
// 다른 그림으로 바꾸면 입과 눈의 위치도 새로 맞춰야 합니다.
const SKIN = 0xfcdcd2
const LID = 0xf2c3b9
const LINE = 0x3a1414
const MOUTH = { x: 253, y: 285, halfWidth: 13, height: 15 }
const EYES = [
  {
    outline: [173, 217, 178, 206, 185, 199, 195, 195, 208, 195, 216, 201, 222, 210, 222, 222, 217, 231, 208, 239, 192, 240, 181, 235, 175, 227],
    left: 173, right: 222, top: 194, corner: 226, bottom: 236,
  },
  {
    outline: [279, 222, 280, 210, 284, 203, 295, 198, 308, 197, 318, 201, 325, 208, 324, 222, 319, 233, 308, 240, 294, 239, 284, 232],
    left: 279, right: 325, top: 196, corner: 226, bottom: 236,
  },
]
const BLINK_SECONDS = 0.18

const approach = (from, to, amount) => from + (to - from) * Math.min(1, amount)

function createEyelid(eye) {
  const view = new Container()
  const lid = new Graphics()
  const mask = new Graphics().poly(eye.outline).fill(0xffffff)
  lid.mask = mask
  view.addChild(lid, mask)
  const middle = (eye.left + eye.right) / 2

  // closed: 0이면 뜬 눈, 1이면 감은 눈
  function draw(closed) {
    view.visible = closed > 0
    if (!view.visible) return
    const side = eye.top + (eye.corner - eye.top) * closed
    // 2차 곡선은 조절점의 절반까지만 내려오므로 두 배로 당깁니다.
    const control = side + (eye.bottom - eye.corner) * 2 * closed
    lid
      .clear()
      .moveTo(eye.left, eye.top - 5)
      .lineTo(eye.left, side)
      .quadraticCurveTo(middle, control, eye.right, side)
      .lineTo(eye.right, eye.top - 5)
      .closePath()
      .fill(LID)
      .moveTo(eye.left, side)
      .quadraticCurveTo(middle, control, eye.right, side)
      .stroke({ width: 3.5, color: LINE })
  }

  draw(0)
  return { view, draw }
}

function createMouth() {
  const view = new Container()
  view.position.set(MOUTH.x, MOUTH.y)
  view.visible = false
  // 원본 그림의 입을 피부색으로 가리고 그 위에 움직이는 입을 그립니다.
  const cover = new Graphics().roundRect(-27, -9, 55, 22, 6).fill(SKIN)
  const lips = new Graphics()
  view.addChild(cover, lips)

  function draw(open, width) {
    const w = MOUTH.halfWidth * width
    const h = MOUTH.height * open
    lips.clear()
    if (h < 1.5) {
      lips.moveTo(-w, -1).quadraticCurveTo(0, 4, w, -1).stroke({ width: 1.6, color: LINE, cap: 'round' })
      return
    }
    lips
      .moveTo(-w, -1)
      .quadraticCurveTo(0, -1 - h * 0.15, w, -1)
      .bezierCurveTo(w * 0.9, h * 1.2, -w * 0.9, h * 1.2, -w, -1)
      .closePath()
      .fill(0x8c2f45)
      .stroke({ width: 1.6, color: LINE, join: 'round' })
      .ellipse(0, h * 0.64, w * 0.5, h * 0.2)
      .fill(0xe8758c)
  }

  return { view, draw }
}

export async function createCharacter() {
  const texture = await Assets.load(characterUrl)
  const view = new Container()
  const eyelids = EYES.map(createEyelid)
  const mouth = createMouth()
  view.addChild(new Sprite(texture), mouth.view, ...eyelids.map((eyelid) => eyelid.view))
  view.pivot.set(texture.width / 2, 0)

  let time = 0
  let nextBlink = 2
  let speechIndex = -1
  let speechTime = 0
  let shape = null
  let open = 0
  let width = 1

  // speech: { char: 지금 말하는 글자, index: 몇 번째 글자인지 }, 말하지 않을 때는 null
  function update(delta, status, speech) {
    time += delta

    // 숨쉬기와 고개 기울이기
    view.pivot.y = Math.sin(time * 2) * 2
    const tilt = status === 'thinking' ? 0.025 : Math.sin(time) * 0.006
    view.rotation = approach(view.rotation, tilt, delta * 5)

    // 눈 깜빡임
    const blink = (time - nextBlink) / BLINK_SECONDS
    if (blink >= 1) nextBlink = time + 2 + Math.random() * 3
    const closed = blink > 0 && blink < 1 ? Math.sin(blink * Math.PI) : 0
    for (const eyelid of eyelids) eyelid.draw(closed)

    // 립싱크
    if (!speech) {
      shape = null
      speechIndex = -1
    } else if (speech.index !== speechIndex) {
      speechIndex = speech.index
      speechTime = 0
      shape = getMouthShape(speech.char)
    }
    speechTime += delta

    let targetOpen = 0
    if (shape) {
      targetOpen = shape.open
      // 글자 첫머리에 입을 조금 다물어야 같은 모음이 이어져도 움직임이 보입니다.
      if (speechTime < 0.045) targetOpen *= shape.startClosed ? 0 : 0.5
      if (shape.endClosed && speechTime > 0.09) targetOpen = 0
    }
    open = approach(open, targetOpen, delta * 28)
    width = approach(width, shape?.width ?? 1, delta * 22)

    // 말이 끝나고 입이 다물어지면 원본 그림의 표정으로 돌아갑니다.
    mouth.view.visible = shape !== null || open > 0.05
    if (mouth.view.visible) mouth.draw(open, width)
  }

  return { view, update, imageWidth: texture.width }
}
