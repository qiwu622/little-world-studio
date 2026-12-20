import { useLayoutEffect, useRef, useState } from 'react'
import type { Kind } from '../domain/model'

// The screen stays 375 × 812. Include the 10px bezel when fitting the frame.
const width = 395
const height = 832

export function useFrame(location: Kind | null) {
  const ref = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [zoom, setZoom] = useState(false)
  const saved = useRef<{ location: Kind | null; top: number } | null>(null)

  useLayoutEffect(() => {
    const node = ref.current!
    function fit() {
      if (!node.clientWidth) return
      const floor = Number(getComputedStyle(node).getPropertyValue('--min-scale')) || 0.57
      const scale = zoom
        ? 1
        : Math.min(
            1,
            (node.clientWidth - 16) / width,
            Math.max(floor, (node.clientHeight - 4) / height),
          )
      node.style.setProperty('--scale', String(scale))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(node)
    return () => observer.disconnect()
  }, [zoom])

  useLayoutEffect(() => {
    const node = ref.current!
    node.scrollTop = 0
    node.scrollLeft = Math.max(0, (node.scrollWidth - node.clientWidth) / 2)
    if (saved.current && location !== saved.current.location) {
      saved.current = { location, top: 0 }
    }
    if (!zoom && saved.current) {
      node.scrollTop = saved.current.top
      saved.current = null
      trigger.current?.focus({ preventScroll: true })
    }
  }, [location, zoom])

  useLayoutEffect(() => {
    if (!zoom) return
    // Keep the live player mounted, including audio and input state.
    const isolated: HTMLElement[] = []
    let pane = ref.current!.closest<HTMLElement>('.preview')
    while (pane?.parentElement && pane.id !== 'app') {
      for (const sibling of pane.parentElement.children) {
        if (sibling !== pane && sibling instanceof HTMLElement && !sibling.inert) {
          sibling.inert = true
          isolated.push(sibling)
        }
      }
      pane = pane.parentElement
    }
    const button = trigger.current!
    button.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setZoom(false)
    }
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      for (const sibling of isolated) sibling.inert = false
    }
  }, [zoom])

  function toggle() {
    if (!zoom) saved.current = { location, top: ref.current!.scrollTop }
    setZoom(!zoom)
  }
  return { ref, trigger, zoom, toggle }
}
