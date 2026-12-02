'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import ParticlePlayground from '../components/ParticlePlayground'
import type { ParticleViewport } from '../components/ParticlePlayground'
import ParticleWord from '../components/ParticleWord'
import Icon from '../components/Icon'
import { profile } from '../data/profile'
import { expandFrame } from '../lib/expand-frame'
import { scrollProgress } from '../lib/scroll-motion'
import styles from './home.module.css'

export default function HomeExperience({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<ParticleViewport>({ x: 0.5, y: 0.5, scale: 1, journey: 0 })

  useLayoutEffect(() => {
    const root = rootRef.current
    const header = headerRef.current
    const track = trackRef.current
    const stage = stageRef.current
    const art = artRef.current
    if (!root || !header || !track || !stage || !art) return

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const fades = [...root.querySelectorAll<HTMLElement>('[data-fade]')]
    let observer: IntersectionObserver | undefined
    let frame = 0
    let current = 0
    let target = 0
    let start = 0
    let end = 1
    let width = 1
    let height = 1
    let lastTime = 0

    const apply = () => {
      const expansion = scrollProgress(current, 0, 0.25)
      const rect = expandFrame(width, height, expansion)
      art.style.setProperty('--frame-left', `${rect.left}px`)
      art.style.setProperty('--frame-top', `${rect.top}px`)
      art.style.setProperty('--frame-right', `${Math.max(0, width - rect.left - rect.width)}px`)
      art.style.setProperty('--frame-bottom', `${Math.max(0, height - rect.top - rect.height)}px`)
      stage.style.setProperty('--intro-out', scrollProgress(expansion, 0.12, 0.58).toFixed(3))
      stage.style.setProperty('--hint-out', scrollProgress(expansion, 0, 0.16).toFixed(3))
      const frameOpacity = 1 - scrollProgress(expansion, 0.04, 0.94)
      art.style.setProperty('--frame-opacity', String(frameOpacity))
      art.toggleAttribute('data-frame-hidden', frameOpacity === 0)
      const screenHeight = Math.max(1, rect.height - 84 * frameOpacity)
      viewportRef.current = {
        x: (rect.left + rect.width / 2) / width,
        y: (rect.top + 37 * frameOpacity + screenHeight / 2) / height,
        scale: Math.min(rect.width * .95, screenHeight * 1.68) / Math.min(width, height),
        journey: current,
      }
    }

    const tick = (now: number) => {
      frame = 0
      if (document.hidden || !root.hasAttribute('data-expand-ready')) return
      const delta = lastTime ? Math.min(now - lastTime, 64) : 16
      lastTime = now
      current += (target - current) * (1 - Math.exp(-delta / 90))
      if (Math.abs(target - current) < 0.0005) current = target
      apply()
      if (current !== target) frame = requestAnimationFrame(tick)
      else lastTime = 0
    }

    const onScroll = () => {
      if (!root.hasAttribute('data-expand-ready') || document.hidden) return
      target = scrollProgress(window.scrollY, start, end)
      if (!frame) frame = requestAnimationFrame(tick)
    }

    const measure = () => {
      cancelAnimationFrame(frame)
      frame = 0
      lastTime = 0
      const enabled = !preference.matches
      root.toggleAttribute('data-expand-ready', enabled)
      if (!enabled) {
        for (const name of ['left', 'top', 'right', 'bottom']) art.style.removeProperty(`--frame-${name}`)
        stage.style.removeProperty('--intro-out')
        stage.style.removeProperty('--hint-out')
        art.style.removeProperty('--frame-opacity')
        art.removeAttribute('data-frame-hidden')
        const artWidth = art.clientWidth
        const artHeight = art.clientHeight
        viewportRef.current = {
          journey: 0,
          x: 0.5,
          y: (artHeight / 2 - 5) / Math.max(1, artHeight),
          scale: Math.min(artWidth, Math.max(1, artHeight - 84)) / Math.max(1, Math.min(artWidth, artHeight)),
        }
        return
      }
      width = stage.clientWidth
      height = stage.clientHeight
      if (!width || !height) return
      start = track.getBoundingClientRect().top + window.scrollY - header.clientHeight
      end = start + height * 3.6
      current = target = scrollProgress(window.scrollY, start, end)
      apply()
    }

    const syncFades = () => {
      observer?.disconnect()
      root.removeAttribute('data-fade-ready')
      if (preference.matches || !('IntersectionObserver' in window)) {
        fades.forEach(element => element.setAttribute('data-visible', 'true'))
        return
      }
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const focused = entry.target.matches(':focus-within')
          entry.target.setAttribute('data-visible', String(entry.isIntersecting || focused))
        }
      }, { threshold: 0, rootMargin: `-${header.clientHeight + 24}px 0px -7% 0px` })
      fades.forEach(element => {
        const bounds = element.getBoundingClientRect()
        const visible = bounds.top < window.innerHeight * 0.93 && bounds.bottom > header.clientHeight + 24
        element.setAttribute('data-visible', String(visible))
        observer?.observe(element)
      })
      root.setAttribute('data-fade-ready', 'true')
    }

    const revealFocused = (event: FocusEvent) => {
      const element = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>('[data-fade]') : null
      if (element) {
        element.style.transitionDuration = '0ms'
        element.setAttribute('data-visible', 'true')
      }
    }
    const releaseFocused = (event: FocusEvent) => {
      if (!(event.target instanceof HTMLElement)) return
      const element = event.target.closest<HTMLElement>('[data-fade]')
      if (!element || (event.relatedTarget instanceof Node && element.contains(event.relatedTarget))) return
      element.style.removeProperty('transition-duration')
      const bounds = element.getBoundingClientRect()
      element.setAttribute('data-visible', String(bounds.top < window.innerHeight * 0.93 && bounds.bottom > header.clientHeight + 24))
    }
    const syncPreference = () => { measure(); syncFades() }
    const onResize = () => { measure(); syncFades() }
    measure()
    syncFades()
    const resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(stage)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onScroll)
    preference.addEventListener('change', syncPreference)
    root.addEventListener('focusin', revealFocused)
    root.addEventListener('focusout', releaseFocused)

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      observer?.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onScroll)
      preference.removeEventListener('change', syncPreference)
      root.removeEventListener('focusin', revealFocused)
      root.removeEventListener('focusout', releaseFocused)
      root.removeAttribute('data-expand-ready')
      root.removeAttribute('data-fade-ready')
    }
  }, [])

  return (
    <div ref={rootRef} className={styles.home}>
      <a className="skip-link" href="#services">Skip introduction</a>
      <div ref={headerRef} className={styles.header}>
        <header className="site-header site-shell">
          <a className="wordmark" href="#main" aria-label={`${profile.handle}, home`}>
            {profile.handle}<span className="brand-star"><Icon name="asterisk" /></span>
          </a>
          <nav className="header-nav" aria-label="Main navigation"><a href="#services">Services<span className="mobile-nav-arrow" aria-hidden="true"> ↓</span></a><a href="#approach">Approach</a></nav>
          <a className="contact-button" href={`mailto:${profile.email}`}>Email me <Icon name="arrow" /></a>
        </header>
      </div>
      <main id="main">
        <section ref={trackRef} className={styles.track} aria-labelledby="hero-title">
          <div ref={stageRef} className={styles.stage}>
            <div ref={artRef} className={styles.art}>
              <ParticlePlayground viewportRef={viewportRef} paused={paused} onPauseChange={setPaused} />
              <div className={styles.introCopy}>
                <h1 id="hero-title" aria-label="I solve business problems with software"><span className={styles.screenText}>I solve business problems<br />with <ParticleWord paused={paused} /></span></h1>
              </div>
            </div>
            <p className={styles.scrollHint}>Scroll to expand <Icon name="arrow-down" /></p>
          </div>
        </section>
        {children}
      </main>
    </div>
  )
}
