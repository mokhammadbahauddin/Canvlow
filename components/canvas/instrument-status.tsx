"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"
import { useState, useEffect } from "react"
import { X, MousePointer2, Pencil, Highlighter, Eraser, PenTool, Type, Frame, Square, Circle } from "lucide-react"

const getToolIcon = (tool: string) => {
  switch (tool) {
    case "pen": return <PenTool size={16} />
    case "pencil": return <Pencil size={16} />
    case "marker": return <Highlighter size={16} />
    case "eraser": return <Eraser size={16} />
    case "select": return <MousePointer2 size={16} />
    case "text": return <Type size={16} />
    case "frame": return <Frame size={16} />
    case "rectangle": return <Square size={16} />
    case "circle": return <Circle size={16} />
    default: return <PenTool size={16} />
  }
}

export function InstrumentStatus() {
  const { tool, color, strokeWidth, setStrokeWidth, opacity, setOpacity, zenMode, dockZone } = useCanvasStore()
  const [isScrubbingWidth, setIsScrubbingWidth] = useState(false)
  const [isScrubbingOpacity, setIsScrubbingOpacity] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleScrubWidth = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsScrubbingWidth(true)
    const startX = e.clientX
    const startVal = strokeWidth
    const onMove = (m: MouseEvent) => {
      const delta = (m.clientX - startX) / 2
      setStrokeWidth(Math.max(1, Math.min(100, Math.round(startVal + delta))))
    }
    const onUp = () => {
      setIsScrubbingWidth(false)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  const handleScrubOpacity = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsScrubbingOpacity(true)
    const startX = e.clientX
    const startVal = opacity
    const onMove = (m: MouseEvent) => {
      const delta = (m.clientX - startX) / 200
      setOpacity(Math.max(0.1, Math.min(1, startVal + delta)))
    }
    const onUp = () => {
      setIsScrubbingOpacity(false)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  if (!mounted) return null

  const activeColor = color === "currentColor" ? "var(--foreground)" : color

  return (
    <>
      {/* Cinematic Feedback Overlay */}
      {(isScrubbingWidth || isScrubbingOpacity) && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center pointer-events-none bg-background/10 backdrop-blur-sm transition-all">
          <div className="flex flex-col items-center gap-6 scale-150 animate-in zoom-in-90 duration-200">
             <div 
              className="rounded-full shadow-2xl transition-all duration-75 border-4 border-white/20"
              style={{ 
                width: isScrubbingWidth ? strokeWidth * 2 : 60, 
                height: isScrubbingWidth ? strokeWidth * 2 : 60,
                backgroundColor: activeColor,
                opacity: opacity,
                boxShadow: `0 0 50px ${activeColor}40`
              }} 
            />
            <div className="pro-panel px-10 py-4 flex flex-col items-center border-indigo-500/20 shadow-2xl">
              <span className="text-[10px] font-black text-foreground/40 uppercase tracking-[0.5em] mb-1">
                {isScrubbingWidth ? "Studio Nib" : "Ink Flow"}
              </span>
              <span className="text-6xl font-black text-foreground italic tracking-tighter">
                {isScrubbingWidth ? `${strokeWidth}` : `${Math.round(opacity * 100)}%`}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Positioning Based on Dock Zone */}
      <div 
        className={cn(
          "fixed left-1/2 -translate-x-1/2 z-[100] flex items-center gap-4 select-none pointer-events-auto transition-all duration-1000 cubic-bezier(0.19, 1, 0.22, 1)",
          dockZone === "top" ? "bottom-6" : "top-6",
          zenMode && "zen-ui"
        )} 
        data-ui="true"
      >
        <div className={cn(
          "pro-panel px-1.5 flex items-center h-14 shadow-2xl border-border transition-all duration-300",
          (isScrubbingWidth || isScrubbingOpacity) ? "ring-2 ring-indigo-500 shadow-indigo-500/20" : ""
        )}>
          
          {/* Tool Identifier */}
          <div className="w-11 h-full border-r border-border mr-1 flex flex-col items-center justify-center">
            <div 
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
              style={{ color: activeColor }}
            >
              {getToolIcon(tool)}
            </div>
            <span className="text-[7px] font-black text-foreground/50 uppercase tracking-tighter">{tool}</span>
          </div>

          <div className="flex flex-row gap-1">
            {/* Size Control */}
            <div 
              onMouseDown={handleScrubWidth}
              className={cn(
                "w-11 h-11 flex flex-col items-center justify-center rounded-xl cursor-ew-resize transition-all relative group overflow-hidden",
                isScrubbingWidth ? "bg-indigo-500/20 scale-110 ring-1 ring-indigo-500/50" : "hover:bg-foreground/5"
              )}
            >
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity">
                 <div className="absolute bottom-0 left-0 h-[2px] bg-indigo-500/40 transition-all duration-75" style={{ width: `${strokeWidth}%` }} />
              </div>

              <div className="relative w-6 h-6 flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full -rotate-90 scale-125 opacity-0 group-hover:opacity-100 transition-all">
                  <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1" className="text-foreground/20" />
                  <circle 
                    cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" 
                    className="text-indigo-500 transition-all duration-300"
                    strokeDasharray={62.8}
                    strokeDashoffset={62.8 - (strokeWidth / 100) * 62.8}
                  />
                </svg>
                <span className="text-[10px] font-mono font-black text-foreground z-10">{strokeWidth}</span>
              </div>
              <span className="text-[7px] font-bold text-foreground/50 uppercase tracking-tighter mt-0.5 z-10">Size</span>
            </div>

            {/* Flow Control */}
            <div 
              onMouseDown={handleScrubOpacity}
              className={cn(
                "w-11 h-11 flex flex-col items-center justify-center rounded-xl cursor-ew-resize transition-all relative group overflow-hidden",
                isScrubbingOpacity ? "bg-indigo-500/20 scale-110 ring-1 ring-indigo-500/50" : "hover:bg-foreground/5"
              )}
            >
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity">
                 <div className="absolute bottom-0 left-0 h-[2px] bg-indigo-500/40 transition-all duration-75" style={{ width: `${opacity * 100}%` }} />
              </div>

              <div className="relative w-6 h-6 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-foreground/10 group-hover:border-indigo-500/30 transition-colors" />
                <div 
                  className="absolute bottom-0 left-0 right-0 bg-indigo-500/20 transition-all duration-300 rounded-full" 
                  style={{ height: `${opacity * 100}%` }} 
                />
                <span className="text-[10px] font-mono font-black text-foreground z-10">{Math.round(opacity * 100)}</span>
              </div>
              <span className="text-[7px] font-bold text-foreground/50 uppercase tracking-tighter mt-0.5 z-10">Flow</span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
