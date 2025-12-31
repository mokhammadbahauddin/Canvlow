"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { GripHorizontal, RotateCw } from "lucide-react"

import { useShallow } from "zustand/react/shallow"

export function RulerOverlay() {
  const { showRuler, rulerPosition, rulerRotation, scale } = useCanvasStore(useShallow((s: any) => ({
    showRuler: s.showRuler,
    rulerPosition: s.rulerPosition,
    rulerRotation: s.rulerRotation,
    scale: s.scale
  })))
  const { setRulerTransform } = useCanvasStore()
  const rulerRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isRotating, setIsRotating] = useState(false)
  const [mouseLocalPos, setMouseLocalPos] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const handleGlobalMove = (e: MouseEvent) => {
      if (!showRuler) return
      // Calculate mouse pos relative to ruler to show guide glow
      const dx = e.clientX - rulerPosition.x
      const dy = e.clientY - rulerPosition.y
      const rad = -rulerRotation * (Math.PI / 180)
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad)
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad)
      setMouseLocalPos({ x: lx, y: ly })
    }
    window.addEventListener("mousemove", handleGlobalMove)
    return () => window.removeEventListener("mousemove", handleGlobalMove)
  }, [showRuler, rulerPosition, rulerRotation])

  if (!showRuler) return null

  const isNearTop = Math.abs(mouseLocalPos.y - (-48)) < 40
  const isNearBottom = Math.abs(mouseLocalPos.y - 48) < 40

  // --- DRAG LOGIC ---
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only drag if clicking the main body
    if ((e.target as HTMLElement).closest('.ruler-rotate-handle')) return

    e.stopPropagation()
    e.preventDefault()
    setIsDragging(true)
    const startX = e.clientX - rulerPosition.x
    const startY = e.clientY - rulerPosition.y

    const onMove = (m: MouseEvent) => {
      setRulerTransform({ x: m.clientX - startX, y: m.clientY - startY })
    }
    const onUp = () => {
      setIsDragging(false)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  // --- ROTATION HANDLE LOGIC ---
  const handleRotateStart = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsRotating(true)

    // Ruler center is rulerPosition
    const startAngleRad = Math.atan2(e.clientY - rulerPosition.y, e.clientX - rulerPosition.x)
    const startRot = rulerRotation

    const onMove = (m: MouseEvent) => {
      const currentAngleRad = Math.atan2(m.clientY - rulerPosition.y, m.clientX - rulerPosition.x)
      const deltaDeg = (currentAngleRad - startAngleRad) * (180 / Math.PI)

      let newRot = startRot + deltaDeg

      // Snap to 45 deg if shift held
      if (m.shiftKey) {
        newRot = Math.round(newRot / 45) * 45
      }

      setRulerTransform(undefined, newRot)
    }

    const onUp = () => {
      setIsRotating(false)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  // --- ROTATION LOGIC (Wheel) ---
  const handleWheel = (e: React.WheelEvent) => {
    e.stopPropagation()
    // Rotate by 1 degree steps, or 15 if shift held
    const step = e.shiftKey ? 15 : 1
    const delta = Math.sign(e.deltaY) * step
    setRulerTransform(undefined, rulerRotation + delta)
  }

  return (
    <div
      ref={rulerRef}
      className={cn(
        "fixed z-50 flex flex-col items-center justify-center select-none touch-none",
        isDragging ? "cursor-grabbing" : "cursor-grab",
        "w-[600px] h-24 origin-center shadow-2xl backdrop-blur-md bg-background/80 border border-border/50 rounded-xl"
      )}
      style={{
        left: rulerPosition.x,
        top: rulerPosition.y,
        transform: `translate(-50%, -50%) rotate(${rulerRotation}deg)`,
      }}
      onMouseDown={handleMouseDown}
      onWheel={handleWheel}
    >
      {/* Rotation Handle (Right Side) */}
      <div
        className="ruler-rotate-handle absolute -right-12 w-10 h-10 rounded-full bg-background/90 border border-indigo-500/30 shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing hover:scale-110 hover:border-indigo-500 transition-all z-50 group"
        onMouseDown={handleRotateStart}
        title="Drag to Rotate"
      >
        <RotateCw size={18} className="text-indigo-500 group-hover:rotate-90 transition-transform duration-500" />
      </div>

      {/* Ruler Markings */}
      <div className="w-full h-full relative overflow-hidden flex flex-col justify-between py-1 pointer-events-none">
        {/* Snapping Guides Glow */}
        <div className={cn("absolute top-0 left-0 w-full h-1 bg-indigo-500/40 blur-sm transition-opacity duration-300", isNearTop ? "opacity-100" : "opacity-0")} />
        <div className={cn("absolute bottom-0 left-0 w-full h-1 bg-indigo-500/40 blur-sm transition-opacity duration-300", isNearBottom ? "opacity-100" : "opacity-0")} />

        {/* Top Ticks */}
        <div className="w-full h-4 border-b border-foreground/10 flex items-end justify-center relative">
          {Array.from({ length: 61 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "absolute bottom-0 w-px bg-foreground/40",
                i % 10 === 0 ? "h-3 bg-foreground/80" : (i % 5 === 0 ? "h-2" : "h-1")
              )}
              style={{ left: `${(i / 60) * 100}%` }}
            />
          ))}
        </div>

        {/* Middle Grip */}
        <div className="flex items-center justify-center gap-4 opacity-30 pointer-events-none">
          <span className="text-xl font-black font-mono tracking-widest">{Math.round(rulerRotation % 360)}°</span>
          <GripHorizontal size={24} />
        </div>

        {/* Bottom Ticks */}
        <div className="w-full h-4 border-t border-foreground/10 flex items-start justify-center relative">
          {Array.from({ length: 61 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "absolute top-0 w-px bg-foreground/40",
                i % 10 === 0 ? "h-3 bg-foreground/80" : (i % 5 === 0 ? "h-2" : "h-1")
              )}
              style={{ left: `${(i / 60) * 100}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
