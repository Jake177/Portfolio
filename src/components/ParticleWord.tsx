'use client'

import { useEffect, useRef } from 'react'
import styles from '../app/home.module.css'

const words = ['software', 'AI', 'automation', 'websites', 'cloud services', 'integrations', 'mobile apps']
const hold = 2000
const launchMs = 150
const driftMs = 520
const gatherMs = 320
const transition = launchMs + driftMs + gatherMs
const fontSize = 80

export default function ParticleWord({ paused }: { paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  const resume = useRef<(() => void) | null>(null)

  useEffect(() => {
    pausedRef.current = paused
    resume.current?.()
  }, [paused])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const slot = canvas.parentElement
    const screen = canvas.closest('section')?.querySelector('.playground')
    const header = screen?.querySelector('.window-heading')
    const footer = screen?.querySelector('.window-footer')
    if (!slot || !header || !footer) return
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, timer = 0, elapsed = 0, started = 0, index = 0
    let visible = false, ready = false, disposed = false
    const masks: { image: HTMLCanvasElement; points: number[]; centerX: number; direction: { x: number; y: number; reach: number }[] }[] = []

    function paint() {
      if (!canvas || !ctx || !ready) return
      const t = Math.max(0, Math.min(1, (elapsed - hold) / transition))
      const old = masks[index], next = masks[(index + 1) % words.length]
      if (!slot || !header || !footer) return
      const box = slot.getBoundingClientRect()
      if (!box.height) return
      const ratio = box.height / 96
      const top = header.getBoundingClientRect(), bottom = footer.getBoundingClientRect()
      const width = Math.max(1, Math.ceil(top.width / ratio))
      const height = Math.max(1, Math.ceil((bottom.top - top.bottom) / ratio))
      const originX = (box.left - top.left) / ratio
      const originY = (box.top - top.bottom) / ratio
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      canvas.style.width = width * ratio + 'px'
      canvas.style.height = height * ratio + 'px'
      canvas.style.left = -originX * ratio + 'px'
      canvas.style.top = -originY * ratio + 'px'
      ctx.clearRect(0, 0, width, height)
      if (t === 0) { ctx.drawImage(old.image, originX, originY); return }

      const ms = t * transition
      const launch = Math.min(1, ms / launchMs)
      const drift = Math.max(0, Math.min(1, (ms - launchMs) / driftMs))
      const gather = Math.max(0, (ms - launchMs - driftMs) / gatherMs)
      // Travel the last 8% of the radius in slow motion before reforming.
      const outward = gather === 0
      const spread = .92 * (1 - (1 - launch) ** 3) + .08 * (1 - (1 - drift) ** 2)
        - gather * gather * (3 - 2 * gather)
      const trail = 4 * launch * (1 - launch) ** 2
      const cx = originX + old.centerX, cy = originY + 50
      ctx.globalAlpha = Math.max(0, 1 - ms / 36)
      ctx.drawImage(old.image, originX, originY)
      ctx.globalAlpha = Math.min(1, 22 * t, 18 * (1 - t))
      ctx.fillStyle = '#48213a'
      const count = Math.max(old.points.length, next.points.length)
      for (let i = 0; i < count; i++) {
        const source = Math.floor(i * old.points.length / count)
        const mask = outward ? old : next
        const pixel = mask.points[Math.floor(i * mask.points.length / count)]
        const x = originX + pixel % mask.image.width
        const y = originY + Math.floor(pixel / mask.image.width)
        const ray = old.direction[source]
        const edgeX = (ray.x > 0 ? width - cx : cx) / Math.max(.0001, Math.abs(ray.x))
        const edgeY = (ray.y > 0 ? height - cy : cy) / Math.max(.0001, Math.abs(ray.y))
        const radius = Math.max(0, Math.min(edgeX, edgeY) - 5) * ray.reach
        const size = 2.4 + (i % 4) * .5 * spread
        const px = x + (cx + ray.x * radius - x) * spread
        const py = y + (cy + ray.y * radius - y) * spread
        ctx.fillRect(px, py, size, size)
        if (trail > 0 && i % 5 === 0) {
          const lag = Math.min(18, radius * .07) * trail
          ctx.fillRect(px - ray.x * lag, py - ray.y * lag, size * .65, size * .65)
        }
      }
      ctx.globalAlpha = Math.max(0, 1 - (1 - t) * 11)
      ctx.drawImage(next.image, originX, originY)
      ctx.globalAlpha = 1
    }

    function advance() {
      const now = performance.now()
      if (started) elapsed += now - started
      started = now
      if (elapsed >= hold + transition) {
        elapsed %= hold + transition
        index = (index + 1) % words.length
      }
    }

    function tick() {
      advance()
      paint()
      if (elapsed < hold) timer = window.setTimeout(tick, hold - elapsed)
      else frame = requestAnimationFrame(tick)
    }

    function sync() {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      if (started) advance()
      started = 0
      if (preference.matches) { elapsed = 0; index = 0 }
      if (!ready || disposed) return
      paint()
      if (visible && !pausedRef.current && !document.hidden && !preference.matches) tick()
    }

    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    observer.observe(slot)
    const resize = new ResizeObserver(() => { if (ready) paint() })
    resize.observe(slot)
    resume.current = sync
    preference.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    void document.fonts.ready.then(() => {
      if (disposed) return
      const font = '600 ' + fontSize + 'px ' + getComputedStyle(canvas).fontFamily
      ctx.font = font
      ctx.letterSpacing = '-2.8px'
      const textWidth = Math.ceil(Math.max(...words.map(word => ctx.measureText(word).width))) + 8
      slot.style.width = textWidth / fontSize + 'em'
      for (const word of words) {
        const image = document.createElement('canvas')
        image.width = textWidth
        image.height = 96
        const ink = image.getContext('2d')
        if (!ink) return
        ink.font = font
        ink.letterSpacing = '-2.8px'
        ink.fillStyle = '#242323'
        ink.fillText(word, 2, 74)
        const pixels = ink.getImageData(0, 0, image.width, image.height).data
        const points: number[] = []
        for (let x = 0; x < image.width; x += 3)
          for (let y = 0; y < image.height; y += 3)
            if (pixels[(y * image.width + x) * 4 + 3] > 100) points.push(y * image.width + x)
        if (!points.length) return
        const centerX = ink.measureText(word).width / 2 + 2
        const direction = []
        for (const [i, pixel] of points.entries()) {
          const dx = (pixel % textWidth - centerX) / centerX
          const dy = (Math.floor(pixel / textWidth) - 50) / 34
          const angle = Math.atan2(dy, dx) + .5 * Math.sin(i * 2.31)
          const reach = .24 + .74 * Math.sqrt((i * .61803398875) % 1)
          direction.push({ x: Math.cos(angle), y: Math.sin(angle), reach })
        }
        masks.push({ image, points, centerX, direction })
      }
      ready = true
      canvas.dataset.ready = 'true'
      sync()
    })
    return () => {
      disposed = true
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      observer.disconnect()
      resize.disconnect()
      resume.current = null
      preference.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      delete canvas.dataset.ready
    }
  }, [])

  return <span className={styles.wordSlot}><canvas aria-hidden="true" ref={canvasRef} /><span>software</span></span>
}
