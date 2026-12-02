'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { RefObject } from 'react'
import Icon from './Icon'
import { cameraPose, createParticles, particleColor, projectParticle } from '../lib/particles'

const landmarks = ['Sydney Opera House', 'Flinders Street Station · Melbourne']

const motionQuery = '(prefers-reduced-motion: reduce)'
const subscribeToMotion = (onChange: () => void) => {
  const media = window.matchMedia(motionQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}
const getReducedMotion = () => window.matchMedia(motionQuery).matches
const getServerMotion = () => true

export type ParticleViewport = { x: number; y: number; scale: number; journey: number }

export default function ParticlePlayground({ viewportRef, paused, onPauseChange }: { viewportRef?: RefObject<ParticleViewport>; paused: boolean; onPauseChange: (value: boolean) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const captionRef = useRef<HTMLSpanElement>(null)
  const pauseRef = useRef(false)
  const reducedMotion = useSyncExternalStore(subscribeToMotion, getReducedMotion, getServerMotion)

  useEffect(() => {
    if (reducedMotion) return
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d', { alpha: false })
    if (!canvas || !context) return

    const finePointer = window.matchMedia('(pointer: fine)')
    const particles = createParticles(finePointer.matches ? 9600 : 3600)
    const count = particles.length
    const screenX = new Float32Array(count)
    const screenY = new Float32Array(count)
    const sizes = new Float32Array(count)
    const shades = new Uint8Array(count)
    // Painter's order, using reusable depth bins instead of sorting every frame.
    const next = new Int32Array(count)
    const heads = new Int32Array(64)
    const depths = new Float32Array(count)
    const cells = new Int32Array(count)
    const palette = Array.from({ length: 64 }, (_, i) => particleColor(i / 63 * 1.7 - .85))
    let width = 0
    let height = 0
    let time = 0
    let frame = 0
    let lastFrame = 0
    let inView = false
    let depthMap = new Float32Array(0)

    let previousViewport: ParticleViewport | undefined
    let landmarkIndex = -1
    let pointerX = -1000
    let pointerY = -1000
    const offsetX = new Float32Array(count)
    const offsetY = new Float32Array(count)

    const draw = (delta = 0) => {
      if (!width || !height) return
      time += delta
      const viewport = viewportRef?.current
      previousViewport = viewport
      const journey = viewport?.journey ?? 0
      const camera = cameraPose(time, journey)
      const index = Number(camera.blend >= .5)
      if (captionRef.current && index !== landmarkIndex) {
        captionRef.current.textContent = landmarks[index]
        landmarkIndex = index
      }
      const openingScale = Math.min(width, height) * .5 * (viewport?.scale ?? 1)
      const doorwayScale = Math.min(width * .91, height * .83)
      const scale = openingScale + (doorwayScale - openingScale) * camera.blend
      const centerX = width * (viewport?.x ?? .5)
      const centerY = height * (viewport?.y ?? .5)
      const grain = Math.min(width / 480, 1.25)
      const cellSize = Math.max(3, scale * .014)
      const depthStride = Math.ceil(width / cellSize) + 1
      const cellCount = depthStride * (Math.ceil(height / cellSize) + 1)
      if (depthMap.length < cellCount) depthMap = new Float32Array(cellCount)
      depthMap.fill(-2, 0, cellCount)
      heads.fill(-1)
      for (let i = 0; i < count; i++) {
        const p = projectParticle(particles[i], time, journey, camera)
        const bin = Math.max(0, Math.min(63, Math.floor((p.z + 1) * 31.5)))
        next[i] = heads[bin]
        heads[bin] = i
        screenX[i] = centerX + p.x * scale
        screenY[i] = centerY + p.y * scale
        const openingSize = particles[i].size * (1.1 + p.z * .3)
        const stationSize = 1.05 + particles[i].size * .12 + p.z * .06
        sizes[i] = grain * (openingSize + (stationSize - openingSize) * camera.blend)
        depths[i] = p.z
        const cell = Math.floor(screenX[i] / cellSize) + Math.floor(screenY[i] / cellSize) * depthStride
        cells[i] = cell
        if (p.z > depthMap[cell]) depthMap[cell] = p.z
        if (!pauseRef.current) {
          const dx = screenX[i] - pointerX
          const dy = screenY[i] - pointerY
          const distance = Math.hypot(dx, dy)
          const push = 23 * Math.max(0, 1 - distance / 95) / Math.max(1, distance)
          offsetX[i] += (dx * push - offsetX[i]) * .1
          offsetY[i] += (dy * push - offsetY[i]) * .1
        }
        screenX[i] += offsetX[i]
        screenY[i] += offsetY[i]
        shades[i] = Math.round(p.tone * 63)
      }
      context.fillStyle = '#f386a1'
      context.fillRect(0, 0, width, height)
      for (const head of heads) {
        for (let i = head; i !== -1; i = next[i]) {
          if (depthMap[cells[i]] - depths[i] > .095 + camera.arc * .5) continue
          context.fillStyle = palette[shades[i]]
          context.fillRect(screenX[i], screenY[i], sizes[i], sizes[i])
        }
      }
    }
    const animate = (now: number) => {
      if (!document.hidden && inView) {
        if (!lastFrame) lastFrame = now
        if (now - lastFrame >= 1000 / 30) {
          if (!pauseRef.current || viewportRef?.current !== previousViewport) {
            draw(pauseRef.current ? 0 : Math.min((now - lastFrame) / 1000, .08))
          }
          lastFrame = now
        }
        frame = requestAnimationFrame(animate)
      }
    }

    const syncPlayback = () => {
      cancelAnimationFrame(frame)
      lastFrame = 0
      if (!document.hidden && inView) {
        frame = requestAnimationFrame(animate)
      }
    }

    const resize = () => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw()
      canvas.dataset.ready = 'true'
    }
    const move = (event: PointerEvent) => {
      if (!finePointer.matches || pauseRef.current) return
      const bounds = canvas.getBoundingClientRect()
      pointerX = event.clientX - bounds.left
      pointerY = event.clientY - bounds.top
    }
    const leave = () => { pointerX = pointerY = -1000 }
    const resizeObserver = new ResizeObserver(resize)
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      syncPlayback()
    })

    resize()
    resizeObserver.observe(canvas)
    intersectionObserver.observe(canvas)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerleave', leave)
    canvas.addEventListener('playbackchange', syncPlayback)
    document.addEventListener('visibilitychange', syncPlayback)

    window.addEventListener('resize', resize)

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('playbackchange', syncPlayback)
      document.removeEventListener('visibilitychange', syncPlayback)

      window.removeEventListener('resize', resize)

      delete canvas.dataset.ready
    }
  }, [reducedMotion, viewportRef])

  const togglePlayback = () => {
    pauseRef.current = !pauseRef.current
    onPauseChange(pauseRef.current)
    canvasRef.current?.dispatchEvent(new Event('playbackchange'))
  }

  return (
    <section className="playground" aria-label="Rotating particle models of Sydney Opera House and Flinders Street Station in Melbourne">
      <div className="window-heading">
        <span className="window-mark" aria-hidden="true"><Icon name="asterisk" /></span>
        <span>A LITTLE EXPERIMENT</span>
        <span className="window-stripes" aria-hidden="true" />
        <span aria-hidden="true">01</span>
      </div>
      <div className="particle-stage">
        {/* A local poster remains visible without JavaScript, canvas, or motion. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="particle-poster"
          src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/particle-poster.svg`}
          alt=""
          width="560"
          height="480"
          aria-hidden="true"
        />
        <canvas ref={canvasRef} aria-hidden="true" className="particle-canvas" />
        <div className="landmark-caption">
          <span ref={captionRef}>Sydney Opera House</span>
          <button type="button" className="motion-toggle" aria-pressed={paused}
            aria-label={paused ? 'Resume rotation' : 'Pause rotation'} onClick={togglePlayback}>
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
        </div>
        <span className="artwork-cross" aria-hidden="true"><Icon name="plus" /></span>
      </div>
      <div className="window-footer">
        <span className="pointer-hint">{reducedMotion ? 'A moment of stillness.' : 'A little curiosity goes a long way.'}</span>
        <button
          type="button"
          className="motion-toggle"
          aria-pressed={paused || reducedMotion}
          aria-label={reducedMotion ? 'Animation off' : paused ? 'Resume animation' : 'Pause animation'}
          disabled={reducedMotion}
          onClick={togglePlayback}
        >
          <span aria-hidden="true"><Icon name={paused || reducedMotion ? 'play' : 'pause'} /></span>
          {reducedMotion ? 'Motion off' : paused ? 'Play' : 'Pause'}
        </button>
      </div>
    </section>
  )
}
