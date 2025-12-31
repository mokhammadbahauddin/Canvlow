"use client"

import { useState, useRef, useEffect } from "react"
import { ZoomControl } from "./zoom-control"
import { Minimap } from "./minimap"
import { cn } from "@/lib/utils"

export function ModularNavigation() {
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setPosition({ x: window.innerWidth - 120, y: window.innerHeight - 80 })
  }, [])

  const handleDragStart = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).tagName === 'CANVAS') return
    setIsDragging(true)
    const startX = e.clientX - position.x
    const startY = e.clientY - position.y

    const onMove = (m: MouseEvent) => {
      const newX = Math.max(80, Math.min(window.innerWidth - 80, m.clientX - startX))
      const newY = Math.max(60, Math.min(window.innerHeight - 60, m.clientY - startY))
      setPosition({ x: newX, y: newY })
    }

    const onUp = () => {
      setIsDragging(false)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  return (
    <div 
      ref={dragRef}
      className={cn(
        "fixed z-[60] flex items-end gap-3 select-none touch-none",
        !isDragging && "transition-all duration-700 cubic-bezier(0.19, 1, 0.22, 1)",
        isDragging ? "cursor-grabbing scale-95 opacity-80" : "cursor-grab"
      )}
      style={{ left: position.x, top: position.y, transform: "translate(-50%, -50%)" }}
      onMouseDown={handleDragStart}
      data-ui="true"
    >
      <ZoomControl />
      <Minimap />
    </div>
  )
}
