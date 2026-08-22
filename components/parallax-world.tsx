'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

type Point = { x: number; y: number; t: number }
type Blade = { x: number; z: number; h: number; phase: number; shade: number }
type Drop = { x: number; y: number; speed: number; length: number }
type Seed = { x: number; y: number; vx: number; vy: number; life: number; spin: number }

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export function ParallaxWorld({ active }: { active: boolean }) {
  const pathname = usePathname()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const flareRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d', { alpha: true })
    if (!context) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const root = canvas.closest('.era') as HTMLElement | null
    let width = 0
    let height = 0
    let ratio = 1
    let frame = 0
    let last = performance.now()
    let visible = !document.hidden
    let pointer = { x: innerWidth * 0.5, y: innerHeight * 0.45 }
    let velocity = { x: 0, y: 0 }
    const history: Point[] = []
    let blades: Blade[] = []
    let drops: Drop[] = []
    let seeds: Seed[] = []

    const resetSeed = (seed: Seed, randomLife = false) => {
      seed.x = Math.random() * width
      seed.y = height * (0.64 + Math.random() * 0.26)
      seed.vx = -0.2 + Math.random() * 0.4
      seed.vy = -0.3 - Math.random() * 0.35
      seed.life = randomLife ? Math.random() : 1
      seed.spin = Math.random() * Math.PI * 2
    }

    const resize = () => {
      width = innerWidth
      height = innerHeight
      ratio = Math.min(devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      const bladeCount = Math.min(260, Math.max(100, Math.round(width / 5)))
      blades = Array.from({ length: bladeCount }, () => ({
        x: Math.random() * width,
        z: Math.random(),
        h: 9 + Math.random() * 34,
        phase: Math.random() * Math.PI * 2,
        shade: Math.random(),
      }))
      drops = Array.from({ length: Math.min(130, Math.round(width / 8)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        speed: 5 + Math.random() * 7,
        length: 8 + Math.random() * 15,
      }))
      seeds = Array.from({ length: 34 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, spin: 0 }))
      seeds.forEach((seed) => resetSeed(seed, true))
    }

    const onPointerMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY }
      const now = performance.now()
      history.push({ x: pointer.x, y: pointer.y, t: now })
      while (history.length > 5) history.shift()
      if (history.length > 1) {
        const first = history[0]
        const elapsed = Math.max(16, now - first.t)
        velocity = {
          x: clamp(((pointer.x - first.x) / elapsed) * 16, -18, 18),
          y: clamp(((pointer.y - first.y) / elapsed) * 16, -18, 18),
        }
      }
      const nx = pointer.x / width - 0.5
      const ny = pointer.y / height - 0.5
      root?.style.setProperty('--parallax-x', nx.toFixed(4))
      root?.style.setProperty('--parallax-y', ny.toFixed(4))
      if (flareRef.current) {
        flareRef.current.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`
      }
    }

    const draw = (now: number) => {
      const dt = Math.min(2, (now - last) / 16.667)
      last = now
      const time = now * 0.001
      velocity.x *= Math.pow(0.94, dt)
      velocity.y *= Math.pow(0.94, dt)
      context.clearRect(0, 0, width, height)

      const sky = context.createLinearGradient(0, 0, 0, height)
      sky.addColorStop(0, '#07152e')
      sky.addColorStop(0.58, '#163f56')
      sky.addColorStop(1, '#244b3d')
      context.fillStyle = sky
      context.fillRect(0, 0, width, height)

      context.beginPath()
      context.moveTo(0, height)
      context.lineTo(0, height * 0.76)
      context.quadraticCurveTo(width * 0.24, height * 0.58, width * 0.5, height * 0.72)
      context.quadraticCurveTo(width * 0.77, height * 0.87, width, height * 0.64)
      context.lineTo(width, height)
      context.closePath()
      const hill = context.createLinearGradient(0, height * 0.58, 0, height)
      hill.addColorStop(0, '#29694d')
      hill.addColorStop(1, '#071d1a')
      context.fillStyle = hill
      context.fill()

      for (const drop of drops) {
        drop.x += (-1.3 + velocity.x * 0.025) * dt
        drop.y += drop.speed * dt
        if (drop.y > height + 20 || drop.x < -20) {
          drop.x = Math.random() * (width + 80)
          drop.y = -drop.length
        }
        context.strokeStyle = 'rgba(180,225,255,.22)'
        context.lineWidth = 0.7
        context.beginPath()
        context.moveTo(drop.x, drop.y)
        context.lineTo(drop.x - 2, drop.y + drop.length)
        context.stroke()
      }

      for (const blade of blades) {
        const baseY = height * (0.64 + blade.z * 0.36)
        const perspective = 0.32 + blade.z * 0.9
        const distance = Math.hypot(blade.x - pointer.x, baseY - pointer.y)
        const blower = Math.max(0, 1 - distance / 170)
        const wind = Math.sin(time * 1.8 + blade.phase + blade.z * 5) * 5 + velocity.x * blower * 2.8
        const tipX = blade.x + wind * perspective
        const bladeHeight = blade.h * perspective
        context.strokeStyle = blade.shade > 0.5 ? 'rgba(91,173,93,.72)' : 'rgba(43,119,67,.82)'
        context.lineWidth = 0.55 + blade.z * 1.15
        context.beginPath()
        context.moveTo(blade.x, baseY)
        context.quadraticCurveTo(blade.x + wind * 0.25, baseY - bladeHeight * 0.55, tipX, baseY - bladeHeight)
        context.stroke()
      }

      for (const seed of seeds) {
        const dx = pointer.x - seed.x
        const dy = pointer.y - seed.y
        const distance = Math.max(35, Math.hypot(dx, dy))
        const blower = Math.max(0, 1 - distance / 230)
        const curl = Math.sin(seed.y * 0.018 + time * 2 + seed.spin)
        seed.vx += (curl * 0.035 + velocity.x * blower * 0.09) * dt
        seed.vy += (-0.006 + Math.cos(seed.x * 0.014 + time) * 0.018 + velocity.y * blower * 0.045) * dt
        seed.vx *= 0.992
        seed.vy *= 0.992
        seed.x += seed.vx * dt
        seed.y += seed.vy * dt
        seed.spin += (seed.vx * 0.04 + 0.03) * dt
        seed.life -= 0.0018 * dt
        if (seed.life <= 0 || seed.x < -30 || seed.x > width + 30 || seed.y < height * 0.35 || seed.y > height + 30) resetSeed(seed)
        context.save()
        context.translate(seed.x, seed.y)
        context.rotate(seed.spin)
        context.fillStyle = `rgba(154,198,111,${Math.min(0.75, seed.life)})`
        context.fillRect(-2.5, -0.7, 5, 1.4)
        context.restore()
      }

      if (!reduce && visible) frame = requestAnimationFrame(draw)
    }

    const onVisibilityChange = () => {
      visible = !document.hidden
      cancelAnimationFrame(frame)
      if (visible && !reduce) {
        last = performance.now()
        frame = requestAnimationFrame(draw)
      }
    }

    const decorated = new Set<HTMLElement>()
    const decorate = () => {
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>('.panel, .hero-window, .quote, .repo, .about-fragment'),
      ).filter((element) => {
        if (!element.matches('.panel')) return true
        return !element.querySelector('.repo, .about-fragment')
      })
      candidates.forEach((element) => {
        if (decorated.has(element)) return
        const index = decorated.size
        decorated.add(element)
        element.classList.add('parallax-object')
        element.style.setProperty('--parallax-depth', String(0.35 + (index % 5) * 0.13))
        element.style.setProperty('--intro-index', String(index))
        if (!element.matches('.quote')) {
          element.classList.add('parallax-draggable')
          const siblingOrders = Array.from(element.parentElement?.children ?? [])
            .filter((node): node is HTMLElement => node instanceof HTMLElement && node !== element && node.classList.contains('parallax-draggable'))
            .map((node) => Number(node.style.order || 0))
          element.style.order = String(siblingOrders.length ? Math.max(...siblingOrders) + 1 : 0)
        }
      })
    }
    decorate()
    const observer = new MutationObserver(decorate)
    const page = root?.querySelector('.era-page')
    if (page) observer.observe(page, { childList: true, subtree: true })

    let drag: { element: HTMLElement; id: number; x: number; y: number; dx: number; dy: number; vx: number; vy: number; travel: number } | null = null
    const settleFrames = new Map<HTMLElement, number>()
    const onDown = (event: PointerEvent) => {
      if (drag) return
      // A page-sized card cannot be both a one-finger scroll surface and a
      // freeform drag target. Keep touch navigation native; mouse and pen get
      // the spatial editor without gesture arbitration or long-press lag.
      if (event.pointerType === 'touch') return
      if ((event.target as HTMLElement).closest('a, button, input, textarea, select')) return
      const element = (event.target as HTMLElement).closest<HTMLElement>('.parallax-draggable')
      if (!element) return
      event.preventDefault()
      const settling = settleFrames.get(element)
      if (settling) cancelAnimationFrame(settling)
      settleFrames.delete(element)
      drag = { element, id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0, vx: 0, vy: 0, travel: 0 }
      element.setPointerCapture(event.pointerId)
      element.classList.add('is-dragging')
    }
    const onDrag = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return
      event.preventDefault()
      const mx = event.clientX - drag.x
      const my = event.clientY - drag.y
      drag.x = event.clientX
      drag.y = event.clientY
      drag.vx = drag.vx * 0.55 + mx * 0.45
      drag.vy = drag.vy * 0.55 + my * 0.45
      drag.travel += Math.hypot(mx, my)
      drag.dx = clamp(drag.dx + mx, -width * 0.28, width * 0.28)
      drag.dy = clamp(drag.dy + my, -height * 0.2, height * 0.2)
      drag.element.style.setProperty('--drag-x', `${drag.dx}px`)
      drag.element.style.setProperty('--drag-y', `${drag.dy}px`)
      drag.element.style.setProperty('--drag-vx', String(clamp(drag.vx / 30, -0.22, 0.22)))
      drag.element.style.setProperty('--drag-vy', String(clamp(drag.vy / 30, -0.18, 0.18)))
    }
    const onUp = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return
      const state = drag
      drag = null
      state.element.classList.remove('is-dragging')

      const siblings = Array.from(state.element.parentElement?.children ?? []).filter(
        (node): node is HTMLElement => node instanceof HTMLElement && node !== state.element && node.classList.contains('parallax-draggable'),
      )
      const parent = state.element.parentElement
      const layout = parent ? getComputedStyle(parent).display : ''
      if (state.travel >= 48 && siblings.length > 0 && (layout.includes('flex') || layout.includes('grid'))) {
        const target = siblings.reduce((nearest, candidate) => {
          const a = nearest.getBoundingClientRect()
          const b = candidate.getBoundingClientRect()
          const distanceA = Math.hypot(event.clientX - (a.left + a.width / 2), event.clientY - (a.top + a.height / 2))
          const distanceB = Math.hypot(event.clientX - (b.left + b.width / 2), event.clientY - (b.top + b.height / 2))
          return distanceB < distanceA ? candidate : nearest
        })
        if (parent) {
          const movingRect = state.element.getBoundingClientRect()
          const targetRect = target.getBoundingClientRect()
          const horizontal = Math.abs(movingRect.left - targetRect.left) > Math.abs(movingRect.top - targetRect.top)
          const after = horizontal
            ? event.clientX > targetRect.left + targetRect.width / 2
            : event.clientY > targetRect.top + targetRect.height / 2
          const group = [state.element, ...siblings].sort(
            (a, b) => Number(a.style.order || 0) - Number(b.style.order || 0),
          )
          const before = new Map(group.map((element) => [element, element.getBoundingClientRect()]))
          state.element.style.removeProperty('--drag-x')
          state.element.style.removeProperty('--drag-y')
          state.element.style.removeProperty('--drag-vx')
          state.element.style.removeProperty('--drag-vy')
          const nextOrder = group.filter((element) => element !== state.element)
          const targetIndex = nextOrder.indexOf(target)
          nextOrder.splice(targetIndex + (after ? 1 : 0), 0, state.element)
          nextOrder.forEach((element, index) => { element.style.order = String(index) })
          for (const element of group) {
            const first = before.get(element)
            const lastRect = element.getBoundingClientRect()
            if (!first) continue
            const x = first.left - lastRect.left
            const y = first.top - lastRect.top
            if (Math.abs(x) + Math.abs(y) < 1) continue
            element.animate(
              [{ translate: `${x}px ${y}px` }, { translate: '0 0' }],
              { duration: 420, easing: 'cubic-bezier(.2, 1.25, .35, 1)' },
            )
          }
          return
        }
      }
      let x = state.dx
      let y = state.dy
      let vx = state.vx
      let vy = state.vy
      const settle = () => {
        vx += -x * 0.035
        vy += -y * 0.035
        vx *= 0.82
        vy *= 0.82
        x += vx
        y += vy
        state.element.style.setProperty('--drag-x', `${x}px`)
        state.element.style.setProperty('--drag-y', `${y}px`)
        state.element.style.setProperty('--drag-vx', String(clamp(vx / 24, -0.2, 0.2)))
        state.element.style.setProperty('--drag-vy', String(clamp(vy / 24, -0.16, 0.16)))
        if (Math.abs(x) + Math.abs(y) + Math.abs(vx) + Math.abs(vy) > 0.8) {
          settleFrames.set(state.element, requestAnimationFrame(settle))
        }
        else {
          settleFrames.delete(state.element)
          state.element.style.removeProperty('--drag-x')
          state.element.style.removeProperty('--drag-y')
          state.element.style.removeProperty('--drag-vx')
          state.element.style.removeProperty('--drag-vy')
        }
      }
      if (!reduce) settleFrames.set(state.element, requestAnimationFrame(settle))
      else {
        for (const property of ['--drag-x', '--drag-y', '--drag-vx', '--drag-vy']) {
          state.element.style.removeProperty(property)
        }
      }
    }

    const onCancel = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return
      const element = drag.element
      drag = null
      element.classList.remove('is-dragging')
      for (const property of ['--drag-x', '--drag-y', '--drag-vx', '--drag-vy']) {
        element.style.removeProperty(property)
      }
    }

    resize()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('pointermove', onDrag, { passive: false })
    document.addEventListener('pointerup', onUp)
    document.addEventListener('pointercancel', onCancel)
    draw(performance.now())

    return () => {
      cancelAnimationFrame(frame)
      for (const settleFrame of settleFrames.values()) cancelAnimationFrame(settleFrame)
      settleFrames.clear()
      observer.disconnect()
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('pointermove', onDrag)
      document.removeEventListener('pointerup', onUp)
      document.removeEventListener('pointercancel', onCancel)
      decorated.forEach((element) => {
        element.classList.remove('parallax-object', 'parallax-draggable', 'is-dragging')
        for (const property of ['--parallax-depth', '--intro-index', '--drag-x', '--drag-y', '--drag-vx', '--drag-vy', 'order']) {
          element.style.removeProperty(property)
        }
      })
      root?.style.removeProperty('--parallax-x')
      root?.style.removeProperty('--parallax-y')
    }
  }, [active, pathname])

  return (
    <div className="parallax-world" aria-hidden="true">
      <canvas ref={canvasRef} />
      <div ref={flareRef} className="parallax-flare" />
      <div className="parallax-vignette" />
    </div>
  )
}
