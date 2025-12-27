"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useEffect, useState } from "react"

export function CursorPreview() {
  const { tool, strokeWidth, color, scale } = useCanvasStore()
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 })
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setCursorPos({ x: e.clientX, y: e.clientY })
      if (!isVisible) {
        setIsVisible(true)
      }
    }

    const handleMouseLeave = () => {
      setIsVisible(false)
    }

    document.addEventListener("mousemove", handleMouseMove)
    document.addEventListener("mouseleave", handleMouseLeave)

    return () => {
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseleave", handleMouseLeave)
      document.body.style.cursor = "auto"
    }
  }, [isVisible])

  const showCustomCursor = isVisible && ["pen", "pencil", "marker", "eraser"].includes(tool)

  useEffect(() => {
    document.body.style.cursor = showCustomCursor ? "none" : "auto"
  }, [showCustomCursor])

  if (!showCustomCursor) {
    return null
  }

  const cursorSize = tool === "eraser" ? (strokeWidth * 2) : (strokeWidth * scale)

  return (
    <div
      className="fixed pointer-events-none z-[100] rounded-full border border-white mix-blend-difference"
      style={{
        left: cursorPos.x,
        top: cursorPos.y,
        width: Math.max(cursorSize, 4),
        height: Math.max(cursorSize, 4),
        transform: "translate(-50%, -50%)",
        backgroundColor: tool === "eraser" ? "rgba(255,255,255,0.2)" : "transparent",
      }}
    />
  )
}
