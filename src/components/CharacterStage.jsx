import { Application } from 'pixi.js'
import { useEffect, useRef } from 'react'
import { createCharacter } from '../pixi/character.js'

export default function CharacterStage({ status, speech }) {
  const hostRef = useRef(null)
  const stateRef = useRef({ status, speech })

  useEffect(() => {
    stateRef.current = { status, speech }
  }, [status, speech])

  useEffect(() => {
    const host = hostRef.current
    const app = new Application()
    let disposed = false
    let ready = false

    async function start() {
      const [character] = await Promise.all([
        createCharacter(),
        app.init({
          resizeTo: host,
          backgroundAlpha: 0,
          antialias: true,
          autoDensity: true,
          resolution: window.devicePixelRatio || 1,
        }),
      ])
      // 준비가 끝나기 전에 컴포넌트가 사라졌다면 여기서 정리합니다.
      if (disposed) {
        app.destroy(true, { children: true })
        return
      }
      ready = true
      host.appendChild(app.canvas)

      app.stage.addChild(character.view)
      app.ticker.add((ticker) => {
        const { status, speech } = stateRef.current
        character.update(ticker.deltaMS / 1000, status, speech)
        const { width } = app.screen
        character.view.scale.set(width / character.imageWidth)
        character.view.position.set(width / 2, 0)
      })
    }

    start().catch((error) => console.error('캐릭터를 불러오지 못했습니다:', error))

    return () => {
      disposed = true
      if (ready) app.destroy(true, { children: true })
    }
  }, [])

  // 그림의 양옆이 잘려 있어서, 가로를 꽉 채우고 가장자리를 흐리게 처리합니다.
  return (
    <div className="flex h-full w-full justify-center overflow-hidden [container-type:size]">
      <div
        ref={hostRef}
        className="h-full w-[min(100cqw,100cqh)] overflow-hidden mask-x-from-92% mask-x-to-100%"
      />
    </div>
  )
}
