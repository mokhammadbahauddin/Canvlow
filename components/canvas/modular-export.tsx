"use client"

import { useState, useEffect, useRef } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { Download, Trash2, X, FileJson, Image, FileCode } from "lucide-react"
import { cn } from "@/lib/utils"

export function ModularExport() {
  const { exportPNG, exportSVG, clearCanvas } = useCanvasStore()
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isVertical, setIsVertical] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Popup Draggable State
  const [showPopup, setShowPopup] = useState(false)
  const [popupPos, setPopupPos] = useState({ x: 0, y: 0 })
  const [isDraggingPopup, setIsDraggingPopup] = useState(false)

  useEffect(() => {
    setMounted(true)
    if (typeof window !== 'undefined') {
      setPosition({ x: window.innerWidth - 100, y: 44 })
    }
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

  const handleDragPopup = (e: React.MouseEvent) => {
    e.stopPropagation() // PREVENT PARENT DRAG
    if ((e.target as HTMLElement).closest('button')) return
    setIsDraggingPopup(true)
    const startX = e.clientX - popupPos.x
    const startY = e.clientY - popupPos.y

    const onMove = (m: MouseEvent) => {
      // CLAMP POPUP TO VIEWPORT
      const halfW = 128 // w-64 / 2
      const halfH = 150 // Approximate / 2
      const margin = 20

      let nextX = m.clientX - startX
      let nextY = m.clientY - startY

      // Absolute boundary check relative to parent position
      const absX = position.x + nextX
      const absY = position.y + nextY + 120 // +120 from top offset in style

      if (absX < halfW + margin) nextX = margin + halfW - position.x
      if (absX > window.innerWidth - halfW - margin) nextX = window.innerWidth - halfW - margin - position.x
      
      if (absY < halfH + margin) nextY = margin + halfH - position.y - 120
      if (absY > window.innerHeight - halfH - margin) nextY = window.innerHeight - halfH - margin - position.y - 120

      setPopupPos({
        x: nextX,
        y: nextY
      })
    }
    const onUp = () => {
      setIsDraggingPopup(false)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  if (!mounted) return null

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
        <button 
          onClick={() => setShowPopup(!showPopup)}
          className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-foreground/50 hover:text-indigo-600 transition-colors"
        >
          <Download size={16} />
        </button>

        <button onClick={() => { if (confirm("Clear Canvas?")) clearCanvas() }} className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-foreground/40 hover:text-red-500"><Trash2 size={16} /></button>
      </div>

      {showPopup && (
        <div 
          onMouseDown={handleDragPopup}
          className={cn(
            "fixed z-[1100] pro-panel p-4 w-64 shadow-2xl border border-border animate-in zoom-in-95 duration-200",
            !isDraggingPopup && "transition-all duration-500",
            isDraggingPopup ? "cursor-grabbing scale-95 opacity-90" : "cursor-grab"
          )}
          style={{
            left: `calc(${position.x}px + ${popupPos.x}px)`,
            top: `calc(${position.y}px + ${popupPos.y}px + 120px)`,
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black text-foreground/40 uppercase tracking-widest">Project Management</span>
            <button onClick={() => setShowPopup(false)} className="text-foreground/40 hover:text-foreground"><X size={14} /></button>
          </div>
          
          <div className="flex flex-col gap-1">
            <button onClick={exportPNG} className="flex items-center gap-3 p-2 rounded-lg hover:bg-foreground/5 transition-colors text-sm">
              <Image size={16} className="text-indigo-500" />
              <span>Export as PNG</span>
            </button>
            <button onClick={exportSVG} className="flex items-center gap-3 p-2 rounded-lg hover:bg-foreground/5 transition-colors text-sm">
              <FileCode size={16} className="text-indigo-500" />
              <span>Export as SVG</span>
            </button>
            <div className="h-px bg-border my-1 mx-1" />
            <button onClick={() => {
              const state = useCanvasStore.getState()
              const data = JSON.stringify({ paths: state.paths, layers: state.layers })
              const blob = new Blob([data], { type: "application/json" })
              const a = document.createElement("a")
              a.href = URL.createObjectURL(blob)
              a.download = `drawing-${Date.now()}.canvas`
              a.click()
            }} className="flex items-center gap-3 p-2 rounded-lg hover:bg-foreground/5 transition-colors text-sm">
              <FileJson size={16} className="text-indigo-500" />
              <span>Save Workspace</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
