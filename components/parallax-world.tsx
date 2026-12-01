'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

/**
 * Glass is a material, not a place.
 *
 * This used to run a landscape: a canvas simulating a field of grain under
 * rain, with a wind wave crossing it and the pointer acting as a blower. It
 * was a lot of machinery to sit behind a page of text, and it competed with
 * the content it was meant to sit behind. All of it is gone -- no canvas, no
 * animation frame loop, no simulation. What is left is the part that was
 * always the point: panes of glass that hold their depth as you move past
 * them, the way an iPhone's layers do.
 *
 * So the only thing this component still measures is where the pointer is. It
 * publishes that as `--parallax-x` / `--parallax-y` for the stylesheet to
 * shift the panes and the wash behind them, decorates the objects on the page,
 * and runs the drag. There is no per-frame work at all when nothing is moving.
 */
export function ParallaxWorld({ active }: { active: boolean }) {
  const pathname = usePathname()
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!active) return
    const host = rootRef.current
    if (!host) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Depth that follows a pointer needs a pointer that hovers. A finger only
    // exists on the glass while it is doing something else, so on a phone the
    // whole page tilted to whatever the last tap was. Without hover the panes
    // simply hold still, which is what the material does at rest anyway. This
    // is a capability question, not a width one: a small window on a laptop
    // still has a mouse.
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const root = host.closest('.era') as HTMLElement | null
    let width = innerWidth
    let height = innerHeight
    let pointer = { x: width * 0.5, y: height * 0.45 }

    const resize = () => {
      width = innerWidth
      height = innerHeight
    }

    // One write per frame, not one per event. Setting these invalidates style
    // for every decorated object on the page, and a high-rate mouse fires
    // several moves per frame; a single rAF coalesces them.
    let pending = 0
    const flush = () => {
      pending = 0
      root?.style.setProperty('--parallax-x', (pointer.x / width - 0.5).toFixed(4))
      root?.style.setProperty('--parallax-y', (pointer.y / height - 0.5).toFixed(4))
    }

    const onPointerMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY }
      if (!pending) pending = requestAnimationFrame(flush)
    }

    const decorated = new Set<HTMLElement>()
    const decorate = () => {
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>('.panel, .hero-window, .quote, .repo, .about-fragment'),
      ).filter((element) => {
        if (!element.matches('.panel')) return true
        // Modern strips the window off a .page and Parallax keeps it stripped,
        // so those panels have no surface to take hold of -- the objects there
        // are the repository cards. Decorating them made the whole of
        // /projects draggable by its background, and only while the fetch was
        // still out: once the repositories arrived the rule below would have
        // excluded it, but the class was already on.
        if (element.closest('.page')) return false
        // A post is a page-long surface you read and select from. Dragging it
        // would fight scrolling and selection, so it keeps the glass paint
        // without becoming an object.
        if (element.matches('.post')) return false
        return !element.querySelector('.about-fragment')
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
    // A streaming reply to the home page's quote mutates the DOM on every
    // token. Coalesce, or the whole document is re-queried per token.
    let decoratePending = 0
    const scheduleDecorate = () => {
      if (decoratePending) return
      decoratePending = requestAnimationFrame(() => {
        decoratePending = 0
        decorate()
      })
    }
    const observer = new MutationObserver(scheduleDecorate)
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
      // A grab starts from the object's resting geometry, so anything a
      // half-finished settle left behind has to go with it.
      for (const property of ['--drag-x', '--drag-y', '--drag-vx', '--drag-vy']) {
        element.style.removeProperty(property)
      }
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
      // Position only. Squash and skew belong to the two moments the object is
      // moving under its own steam -- arriving, and springing back after a
      // throw. Held under the pointer it should track the pointer exactly:
      // distorting a card while a hand is on it reads as the drag lagging.
      // The velocity is still accumulated above, because the release needs it.
      drag.element.style.setProperty('--drag-x', `${drag.dx}px`)
      drag.element.style.setProperty('--drag-y', `${drag.dy}px`)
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

    window.addEventListener('resize', resize)
    if (hover) window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('pointermove', onDrag, { passive: false })
    document.addEventListener('pointerup', onUp)
    document.addEventListener('pointercancel', onCancel)

    return () => {
      if (pending) cancelAnimationFrame(pending)
      if (decoratePending) cancelAnimationFrame(decoratePending)
      for (const settleFrame of settleFrames.values()) cancelAnimationFrame(settleFrame)
      settleFrames.clear()
      observer.disconnect()
      window.removeEventListener('resize', resize)
      if (hover) window.removeEventListener('pointermove', onPointerMove)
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

  // One element, painted entirely by the stylesheet. It is what the glass has
  // to refract; a pane over a flat colour is just a grey box.
  return <div className="parallax-world" ref={rootRef} aria-hidden="true" />
}
