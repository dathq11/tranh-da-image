"use client"

import * as React from "react"

export const MIN_SCALE = 1
export const MAX_SCALE = 6
const WHEEL_STEP = 0.0015
const DOUBLE_TAP_SCALE = 2.5

export type Transform = { scale: number; x: number; y: number }
const IDENTITY: Transform = { scale: 1, x: 0, y: 0 }

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/**
 * Zoom around a point (relative to the viewport centre) and keep the photo covering the frame:
 * the pan is limited so no gap opens beyond the scaled image edges.
 */
export function zoomAt(t: Transform, nextScale: number, px: number, py: number, w: number, h: number): Transform {
  const scale = clamp(nextScale, MIN_SCALE, MAX_SCALE)
  const ratio = scale / t.scale
  return limitPan({ scale, x: px - (px - t.x) * ratio, y: py - (py - t.y) * ratio }, w, h)
}

export function limitPan(t: Transform, w: number, h: number): Transform {
  const maxX = ((t.scale - 1) * w) / 2
  const maxY = ((t.scale - 1) * h) / 2
  // `|| 0` turns -0 into 0 so the reset state compares equal.
  return { scale: t.scale, x: clamp(t.x, -maxX, maxX) || 0, y: clamp(t.y, -maxY, maxY) || 0 }
}

/** Wheel, drag, pinch and double-click/tap zoom for the detail viewer (design.md §7). */
export function useZoomPan() {
  const ref = React.useRef<HTMLDivElement>(null)
  const [transform, setTransform] = React.useState<Transform>(IDENTITY)
  const pointers = React.useRef(new Map<number, { x: number; y: number }>())
  const pinch = React.useRef<{ distance: number; scale: number } | null>(null)

  const local = React.useCallback((clientX: number, clientY: number) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return { px: 0, py: 0, w: 1, h: 1 }
    return { px: clientX - rect.left - rect.width / 2, py: clientY - rect.top - rect.height / 2, w: rect.width, h: rect.height }
  }, [])

  // Wheel must be non-passive to stop the page from scrolling while zooming.
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const { px, py, w, h } = local(event.clientX, event.clientY)
      setTransform((t) => zoomAt(t, t.scale * Math.exp(-event.deltaY * WHEEL_STEP), px, py, w, h))
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [local])

  const zoomBy = React.useCallback(
    (factor: number) => {
      const { w, h } = local(0, 0)
      setTransform((t) => zoomAt(t, t.scale * factor, 0, 0, w, h))
    },
    [local]
  )
  const reset = React.useCallback(() => setTransform(IDENTITY), [])

  const handlers = {
    onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
      event.currentTarget.setPointerCapture(event.pointerId)
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (pointers.current.size === 2) {
        const [a, b] = [...pointers.current.values()]
        pinch.current = { distance: Math.hypot(a!.x - b!.x, a!.y - b!.y), scale: transform.scale }
      }
    },
    onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
      const previous = pointers.current.get(event.pointerId)
      if (!previous) return
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
      const { w, h } = local(0, 0)
      if (pointers.current.size === 2 && pinch.current) {
        const [a, b] = [...pointers.current.values()]
        const distance = Math.hypot(a!.x - b!.x, a!.y - b!.y)
        const mid = local((a!.x + b!.x) / 2, (a!.y + b!.y) / 2)
        const start = pinch.current
        setTransform((t) => zoomAt(t, (start.scale * distance) / start.distance, mid.px, mid.py, w, h))
        return
      }
      setTransform((t) =>
        t.scale === 1
          ? t
          : limitPan({ ...t, x: t.x + event.clientX - previous.x, y: t.y + event.clientY - previous.y }, w, h)
      )
    },
    onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
      pointers.current.delete(event.pointerId)
      if (pointers.current.size < 2) pinch.current = null
    },
    onPointerCancel(event: React.PointerEvent<HTMLDivElement>) {
      pointers.current.delete(event.pointerId)
      pinch.current = null
    },
    onDoubleClick(event: React.MouseEvent<HTMLDivElement>) {
      const { px, py, w, h } = local(event.clientX, event.clientY)
      setTransform((t) => (t.scale > 1 ? IDENTITY : zoomAt(t, DOUBLE_TAP_SCALE, px, py, w, h)))
    },
  }

  return { ref, transform, handlers, zoomBy, reset }
}
