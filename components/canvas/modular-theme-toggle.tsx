"use client"

import { useState, useEffect, useRef } from "react"
import { ThemeToggle } from "./theme-toggle"
import { cn } from "@/lib/utils"
import { useCanvasStore } from "@/lib/store/canvas-store"

export function ModularThemeToggle() {
  const { panelPositions, setPanelPosition } = useCanvasStore()
  const [isDragging, setIsDragging] = useState(false)
  const dragRef = useRef<HTMLDivElement>(null)

  // Local state for instant smooth dragging
  const [localPos, setLocalPos] = useState(panelPositions["theme-toggle"] || { x: 44, y: 44 })

  useEffect(() => {
    if (panelPositions["theme-toggle"]) setLocalPos(panelPositions["theme-toggle"])
  }, [panelPositions])

  const handleDragStart = (e: React.MouseEvent) => {
    // Only block drag if specifically clicking the internal toggle action
    if ((e.target as HTMLElement).closest('[data-action="true"]')) return
    
    setIsDragging(true)
    const startX = e.clientX - localPos.x
    const startY = e.clientY - localPos.y

    const onMove = (m: MouseEvent) => {
      setLocalPos({ x: m.clientX - startX, y: m.clientY - startY })
    }

    const onUp = (mu: MouseEvent) => {
      setIsDragging(false)
      // Sync to global store only on release
      setPanelPosition("theme-toggle", mu.clientX - startX, mu.clientY - startY)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp as any)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp as any)
  }

  return (
    <div 
      ref={dragRef}
      className={cn(
        "fixed z-[100] select-none touch-none transition-all duration-300",
        !isDragging && "duration-700 cubic-bezier(0.19, 1, 0.22, 1)",
        isDragging ? "cursor-grabbing scale-110 rotate-3" : "cursor-grab hover:scale-105"
      )}
      style={{ left: localPos.x, top: localPos.y, transform: "translate(-50%, -50%)" }}
      onMouseDown={handleDragStart}
      data-ui="true"
    >
      <div className={cn(
        "p-2 rounded-full bg-background/40 backdrop-blur-xl border border-white/10 shadow-2xl transition-all relative group",
        isDragging ? "shadow-indigo-500/20 ring-2 ring-indigo-500/50" : "hover:border-indigo-500/30"
      )}>
        {/* DRAG RING - Larger hit area */}
        <div className="absolute inset-0 rounded-full border-2 border-dashed border-indigo-500/0 group-hover:border-indigo-500/20 transition-all pointer-events-none" />
        
        <div data-action="true">
          <ThemeToggle />
        </div>
      </div>
    </div>
  )
}