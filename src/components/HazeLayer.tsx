import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../hooks/useMediaQuery'
import { hazeDensity } from '../lib/aqi'

/*
  a soft drifting haze behind the content. it gets denser as the aqi rises:
  none at 40 or below, full at 300 and above. it has three parts: an even tint,
  a few large soft fog banks, and fine specks for the particles themselves.
  with reduced motion turned on in the system settings it is drawn once and does not
  move. it also stops while the tab is hidden, to save battery.
*/

interface Bank {
  x: number
  y: number
  r: number
  vx: number
  alpha: number
}

interface Speck {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  alpha: number
}

function makeSprite(rgb: string): HTMLCanvasElement {
  const size = 128
  const sprite = document.createElement('canvas')
  sprite.width = size
  sprite.height = size
  const ctx = sprite.getContext('2d')
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, `rgba(${rgb}, 0.5)`)
    gradient.addColorStop(0.5, `rgba(${rgb}, 0.22)`)
    gradient.addColorStop(1, `rgba(${rgb}, 0)`)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)
  }
  return sprite
}

export function HazeLayer({ aqi, dark }: { aqi: number | null; dark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const density = hazeDensity(aqi)
    const rgb = dark ? '214, 200, 178' : '128, 112, 92'
    const sprite = makeSprite(rgb)
    let width = 0
    let height = 0
    let banks: Bank[] = []
    let specks: Speck[] = []
    let frame = 0
    let last = 0

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * ratio)
      canvas.height = Math.floor(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      const small = width < 600
      banks = Array.from({ length: Math.round(density * (small ? 12 : 22)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 110 + Math.random() * 150,
        vx: 0.05 + Math.random() * 0.12,
        alpha: 0.18 + Math.random() * 0.3,
      }))
      specks = Array.from({ length: Math.round(density * (small ? 70 : 140)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.6 + Math.random() * 1.4,
        vx: 0.1 + Math.random() * 0.3,
        vy: (Math.random() - 0.5) * 0.12,
        alpha: 0.12 + Math.random() * 0.3,
      }))
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      if (density <= 0) return
      ctx.fillStyle = `rgba(${rgb}, ${0.04 + density * 0.09})`
      ctx.fillRect(0, 0, width, height)
      for (const b of banks) {
        ctx.globalAlpha = b.alpha * (0.4 + density * 0.6)
        ctx.drawImage(sprite, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2)
      }
      ctx.fillStyle = `rgb(${rgb})`
      for (const s of specks) {
        ctx.globalAlpha = s.alpha * (0.5 + density * 0.5)
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const wrap = (value: number, size: number, margin: number) =>
      value - margin > size ? -margin : value < -margin ? size + margin : value

    const step = (time: number) => {
      frame = requestAnimationFrame(step)
      /* about 30 frames a second is plenty for a slow drift */
      if (time - last < 33) return
      last = time
      for (const b of banks) b.x = wrap(b.x + b.vx, width, b.r)
      for (const s of specks) {
        s.x = wrap(s.x + s.vx, width, 2)
        s.y = wrap(s.y + s.vy, height, 2)
      }
      draw()
    }

    const start = () => {
      cancelAnimationFrame(frame)
      if (!reducedMotion && density > 0 && document.visibilityState === 'visible') {
        frame = requestAnimationFrame(step)
      } else {
        draw()
      }
    }

    resize()
    start()
    const onResize = () => {
      resize()
      draw()
    }
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', start)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', start)
    }
  }, [aqi, dark, reducedMotion])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      aria-hidden="true"
    />
  )
}
