"use client"

import { useState, useEffect, useRef } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { Undo2, Redo2 } from "lucide-react"
import { cn } from "@/lib/utils"

export function ModularHistory() {
  const { undo, redo, historyIndex, history } = useCanvasStore()
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isVertical, setIsVertical] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    setPosition({ x: window.innerWidth / 2 - 100, y: 44 })
  }, [])

  const handleDragStart = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    setIsDragging(true)
    const startX = e.clientX - position.x
    const startY = e.clientY - position.y

    const onMove = (m: MouseEvent) => {
      const newX = Math.max(40, Math.min(window.innerWidth - 40, m.clientX - startX))
      const newY = Math.max(40, Math.min(window.innerHeight - 40, m.clientY - startY))
      setPosition({ x: newX, y: newY })
      setIsVertical(newX < 100 || newX > window.innerWidth - 100)
    }

    const onUp = () => {
      setIsDragging(false)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  if (!mounted) return null

  const canUndo = historyIndex > 0
  const canRedo = historyIndex < history.length - 1

  return (
    <div 
      className={cn(
        "fixed z-[100] select-none touch-none",
        !isDragging && "transition-all duration-700 cubic-bezier(0.19, 1, 0.22, 1)",
        isDragging ? "cursor-grabbing scale-95 opacity-80" : "cursor-grab"
      )}
      style={{ left: position.x, top: position.y, transform: "translate(-50%, -50%)" }}
      onMouseDown={handleDragStart}
      data-ui="true"
    >
      <div className={cn("pro-panel flex items-center p-1.5 gap-1 shadow-xl", isVertical ? "flex-col" : "flex-row")}>
        <button onClick={undo} disabled={!canUndo} className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-foreground/50 hover:text-foreground disabled:opacity-20"><Undo2 size={16} /></button>
        <button onClick={redo} disabled={!canRedo} className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-foreground/50 hover:text-foreground disabled:opacity-20"><Redo2 size={16} /></button>
      </div>
    </div>
  )
}