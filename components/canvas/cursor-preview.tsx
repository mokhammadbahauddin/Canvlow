"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useEffect, useRef } from "react"

export function CursorPreview() {
  const { tool, strokeWidth, scale, hudRotation } = useCanvasStore()
  const cursorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (cursorRef.current) {
        // GUIDANCE: Using translate3d for GPU acceleration and bypassing React state
        cursorRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%) rotate(${hudRotation}deg)`
        if (cursorRef.current.style.opacity === "0") {
          cursorRef.current.style.opacity = "1"
        }
      }
    }

    const handlePointerLeave = () => {
      if (cursorRef.current) {
        cursorRef.current.style.opacity = "0"
      }
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true })
    window.addEventListener("pointerleave", handlePointerLeave)

    return () => {
      window.removeEventListener("pointermove", handlePointerMove)
      window.removeEventListener("pointerleave", handlePointerLeave)
      document.body.style.cursor = "auto"
    }
  }, [hudRotation])

  const showCustomCursor = ["pen", "pencil", "marker", "eraser"].includes(tool)

  useEffect(() => {
    document.body.style.cursor = showCustomCursor ? "none" : "auto"
  }, [showCustomCursor])

  if (!showCustomCursor) {
    return null
  }

  // Eraser cursor should match actual erase radius
  // Drawing tools show brush size scaled to view
  const cursorSize = tool === "eraser"
    ? Math.max(strokeWidth * scale, 8) // Eraser: actual size at current zoom
    : Math.max(strokeWidth * scale, 4) // Brush: scaled size

  return (
    <div
      ref={cursorRef}
      className="fixed top-0 left-0 pointer-events-none z-[200] rounded-full border border-zinc-500/50 dark:border-white/50 mix-blend-normal dark:mix-blend-difference opacity-0 will-change-transform"
      style={{
        width: Math.max(cursorSize, 4),
        height: Math.max(cursorSize, 4),
        backgroundColor: tool === "eraser" ? "rgba(255,255,255,0.2)" : "transparent",
        transition: "opacity 0.15s ease",
      }}
    />
  )
}