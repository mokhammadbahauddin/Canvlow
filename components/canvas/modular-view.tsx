"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { Layers, Grid3x3, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface ModularViewProps {
  onToggleLayers: () => void
  layersOpen: boolean
}

export function ModularView({ onToggleLayers, layersOpen }: ModularViewProps) {
  const { showGrid, toggleGrid, gridType, setGridType, panelPositions, setPanelPosition } = useCanvasStore()
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isVertical, setIsVertical] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Popup Persistent State
  const [showPopup, setShowPopup] = useState(false)
  const popupPos = panelPositions["grid"] || { x: 0, y: 0 }
  const [isDraggingPopup, setIsDraggingPopup] = useState(false)

  useEffect(() => {
    setMounted(true)
    setPosition({ x: window.innerWidth / 2 + 100, y: 44 })
  }, [])

  const toggleGridPopup = () => {
    if (!showPopup && !panelPositions["grid"]) {
      // Spawn reliably below the trigger
      setPanelPosition("grid", 0, 120)
    }
    setShowPopup(!showPopup)
  }

  const handleDragStart = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('div[data-is-popup="true"]') || (e.target as HTMLElement).closest('button')) return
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

  // Calculate Safe Spawning Offsets
  const getInitialOffsets = () => {
    if (typeof window === 'undefined') return { x: 0, y: 0 }
    
    const margin = 20
    const panelW = 224 // w-56
    const panelH = 300 // approximate
    
    let offX = 0
    let offY = 0

    // Vertical Offset
    if (position.y > window.innerHeight / 2) {
      offY = -120 // Spawn above
    } else {
      offY = 120 // Spawn below
    }

    // Horizontal Safety
    if (position.x < panelW / 2 + margin) {
      offX = (panelW / 2 + margin) - position.x
    } else if (position.x > window.innerWidth - panelW / 2 - margin) {
      offX = (window.innerWidth - panelW / 2 - margin) - position.x
    }

    // Vertical Safety
    const absY = position.y + offY
    if (absY < panelH / 2 + margin) {
      offY = (panelH / 2 + margin) - position.y
    } else if (absY > window.innerHeight - panelH / 2 - margin) {
      offY = (window.innerHeight - panelH / 2 - margin) - position.y
    }

    return { x: offX, y: offY }
  }

  const handleDragPopup = (e: React.MouseEvent) => {
    e.stopPropagation()
    const target = e.target as HTMLElement
    if (target.closest('button')) return
    
    setIsDraggingPopup(true)
    const startX = e.clientX - popupPos.x
    const startY = e.clientY - popupPos.y

    const onMove = (m: MouseEvent) => {
      setPanelPosition("grid", m.clientX - startX, m.clientY - startY)
    }
    const onUp = () => {
      setIsDraggingPopup(false)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  const initialOffsets = useMemo(() => getInitialOffsets(), [position, showPopup])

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
          onClick={toggleGridPopup}
          className={cn(
            "w-8 h-8 rounded-lg flex items-center justify-center btn-pro transition-colors", 
            showGrid ? "text-indigo-600 bg-indigo-500/15" : "text-foreground/50"
          )}
        >
          <Grid3x3 size={16} />
        </button>

        <button onClick={onToggleLayers} className={cn("w-8 h-8 rounded-lg flex items-center justify-center btn-pro transition-colors", layersOpen ? "text-indigo-600 bg-indigo-500/15" : "text-foreground/50")}><Layers size={16} /></button>
      </div>

      {showPopup && (
        <div 
          onMouseDown={handleDragPopup}
          data-is-popup="true"
          className={cn(
            "absolute z-[1100] pro-panel p-4 w-56 shadow-2xl border border-border bg-background/95 animate-in zoom-in-95 duration-200",
            !isDraggingPopup && "transition-all duration-500",
            isDraggingPopup ? "cursor-grabbing scale-95 opacity-90" : "cursor-grab"
          )}
          style={{
            left: popupPos.x,
            top: popupPos.y,
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="flex items-center justify-between mb-4 pointer-events-none">
            <span className="text-[10px] font-black text-foreground/40 uppercase tracking-widest">Grid Settings</span>
            <button onClick={(e) => { e.stopPropagation(); setShowPopup(false) }} className="text-foreground/40 hover:text-foreground transition-colors pointer-events-auto"><X size={14} /></button>
          </div>
          <div className="flex flex-col gap-1 pointer-events-auto">
            <button onClick={toggleGrid} className="flex justify-between items-center p-2 rounded-lg hover:bg-foreground/5 transition-colors text-sm">
              <span>Show Grid</span>
              <div className={cn("w-2 h-2 rounded-full", showGrid ? "bg-indigo-600" : "bg-foreground/20")} />
            </button>
            <div className="h-px bg-border my-1 mx-1" />
            <button onClick={() => setGridType("dots")} className="flex justify-between items-center p-2 rounded-lg hover:bg-foreground/5 transition-colors text-sm">
              <span>Dots</span>
              {gridType === "dots" && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
            </button>
            <button onClick={() => setGridType("graph")} className="flex justify-between items-center p-2 rounded-lg hover:bg-foreground/5 transition-colors text-sm">
              <span>Graph</span>
              {gridType === "graph" && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
            </button>
          </div>
          <div className="mt-4 w-full h-1 bg-foreground/5 rounded-full opacity-40 pointer-events-none" />
        </div>
      )}
    </div>
  )
}