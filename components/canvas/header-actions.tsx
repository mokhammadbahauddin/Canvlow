"use client"

import { useCanvasStore, Path } from "@/lib/store/canvas-store"
import { Layers, Download, Undo2, Redo2, Grid3x3, Trash2, MonitorPlay } from "lucide-react"
import { cn } from "@/lib/utils"
import { useState, useEffect, useMemo } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ThemeToggle } from "./theme-toggle"
import { toast } from "sonner"

interface HeaderActionsProps {
  onToggleLayers: () => void
  layersOpen: boolean
}

export function HeaderActions({ onToggleLayers, layersOpen }: HeaderActionsProps) {
  const {
    undo, redo, historyIndex, history, exportPNG, exportSVG,
    showGrid, toggleGrid, gridType, setGridType, clearCanvas, addDocument,
    zenMode, toggleZenMode, isPresenting, setIsPresenting, paths, fitToFrame
  } = useCanvasStore()

  const [mounted, setMounted] = useState(false)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isVertical, setIsVertical] = useState(false)

  const frames = useMemo(() => paths.filter((p: Path) => p.type === "frame").sort((a: Path, b: Path) => a.points[0].y - b.points[0].y), [paths])

  useEffect(() => {
    setMounted(true)
    setPosition({ x: window.innerWidth - 180, y: 44 })
  }, [])

  const handleDragStart = (e: React.MouseEvent) => {
    e.stopPropagation() // Prevent canvas from receiving this event
    const target = e.target as HTMLElement
    if (target.closest('button') || target.closest('input')) return

    setIsDragging(true)
    const startX = e.clientX - position.x
    const startY = e.clientY - position.y

    const onMove = (m: MouseEvent) => {
      const newX = Math.max(40, Math.min(window.innerWidth - 40, m.clientX - startX))
      const newY = Math.max(40, Math.min(window.innerHeight - 40, m.clientY - startY))

      setPosition({ x: newX, y: newY })
      // Morph to vertical if near sides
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
        "fixed z-[10000] flex items-center gap-2 select-none touch-none pointer-events-auto",
        !isDragging && "transition-all duration-500 cubic-bezier(0.19, 1, 0.22, 1)",
        isDragging ? "cursor-grabbing scale-95 opacity-80" : "cursor-grab",
        isVertical ? "flex-col" : "flex-row"
      )}
      style={{ left: position.x, top: position.y, transform: "translate(-50%, -50%)" }}
      onMouseDown={handleDragStart}
      data-ui="true"
    >
      <div className={cn("pro-panel flex items-center p-1.5 gap-1 shadow-xl", isVertical ? "flex-col" : "flex-row")}>
        <button onMouseDown={e => e.stopPropagation()} onClick={undo} disabled={!canUndo} className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-foreground/50 hover:text-foreground disabled:opacity-20"><Undo2 size={16} /></button>
        <button onMouseDown={e => e.stopPropagation()} onClick={redo} disabled={!canRedo} className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-foreground/50 hover:text-foreground disabled:opacity-20"><Redo2 size={16} /></button>
      </div>

      <div className={cn("pro-panel flex items-center p-1.5 gap-1 shadow-xl", isVertical ? "flex-col" : "flex-row")}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button onMouseDown={e => e.stopPropagation()} className={cn("w-8 h-8 rounded-lg flex items-center justify-center btn-pro transition-colors", showGrid ? "text-indigo-600 bg-indigo-500/15" : "text-foreground/50")}><Grid3x3 size={16} /></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent data-ui="true" align={position.x > window.innerWidth / 2 ? "end" : "start"} side={position.y > window.innerHeight / 2 ? "top" : "bottom"} className="pro-panel border-border text-foreground p-1 min-w-[140px]">
            <DropdownMenuItem onClick={toggleGrid} className="flex justify-between items-center cursor-pointer"><span>Show Grid</span><div className={cn("w-2 h-2 rounded-full", showGrid ? "bg-indigo-600" : "bg-foreground/20")} /></DropdownMenuItem>
            <div className="h-px bg-border my-1 mx-1" />
            <DropdownMenuItem onClick={() => setGridType("dots")} className="flex justify-between items-center cursor-pointer"><span>Dots</span>{gridType === "dots" && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setGridType("graph")} className="flex justify-between items-center cursor-pointer"><span>Graph</span>{gridType === "graph" && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <button onMouseDown={e => e.stopPropagation()} onClick={onToggleLayers} className={cn("w-8 h-8 rounded-lg flex items-center justify-center btn-pro transition-colors", layersOpen ? "text-indigo-600 bg-indigo-500/15" : "text-foreground/50")}><Layers size={16} /></button>

        <button
          onMouseDown={e => e.stopPropagation()}
          onClick={() => {
            if (frames.length === 0) {
              toast.error("Please create a Frame first to start presentation.")
              return
            }
            setIsPresenting(!isPresenting)
            if (!isPresenting) fitToFrame(frames[0].id)
          }}
          className={cn(
            "w-8 h-8 rounded-lg flex items-center justify-center btn-pro transition-all",
            isPresenting ? "text-indigo-600 bg-indigo-500/15" : "text-foreground/50 hover:text-indigo-600",
            frames.length === 0 && "opacity-30 cursor-not-allowed"
          )}
          title={frames.length === 0 ? "Create a frame to present" : "Presentation Mode"}
        >
          <MonitorPlay size={16} />
        </button>
      </div>

      <div className={cn("pro-panel flex items-center p-1.5 gap-1 shadow-xl", isVertical ? "flex-col" : "flex-row")}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button onMouseDown={e => e.stopPropagation()} className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-foreground/50 hover:text-indigo-600"><Download size={16} /></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent data-ui="true" align={position.x > window.innerWidth / 2 ? "end" : "start"} side={position.y > window.innerHeight / 2 ? "top" : "bottom"} className="pro-panel border-border text-foreground p-1 min-w-[140px]">
            <DropdownMenuItem onClick={exportPNG} className="cursor-pointer">Export PNG</DropdownMenuItem>
            <DropdownMenuItem onClick={() => {
              const svg = exportSVG();
              const blob = new Blob([svg], { type: "image/svg+xml" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `drawing-${Date.now()}.svg`;
              a.click();
            }} className="cursor-pointer">Export SVG</DropdownMenuItem>
            <div className="h-px bg-border my-1 mx-1" />
            <DropdownMenuItem onClick={() => {
              const state = useCanvasStore.getState();
              const data = JSON.stringify({ paths: state.paths, layers: state.layers });
              const blob = new Blob([data], { type: "application/json" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `drawing-${Date.now()}.canvas`;
              a.click();
            }} className="cursor-pointer">Save File</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <button onMouseDown={e => e.stopPropagation()} onClick={() => { if (confirm("Clear Canvas?")) clearCanvas() }} className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-foreground/40 hover:text-red-500"><Trash2 size={16} /></button>
      </div>
    </div>
  )
}