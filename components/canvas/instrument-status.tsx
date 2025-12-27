"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"
import { useState } from "react"

export function InstrumentStatus() {
  const { tool, color, strokeWidth, setStrokeWidth, opacity, setOpacity } = useCanvasStore()
  const [isScrubbingWidth, setIsScrubbingWidth] = useState(false)
  const [isScrubbingOpacity, setIsScrubbingOpacity] = useState(false)

  const handleScrubWidth = (e: React.MouseEvent) => {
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

  return (
    <>
      {/* Cinematic Feedback Overlay */}
      {(isScrubbingWidth || isScrubbingOpacity) && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center pointer-events-none bg-black/10 backdrop-blur-sm transition-all">
          <div className="flex flex-col items-center gap-6 scale-150">
             <div 
              className="rounded-full shadow-2xl transition-all duration-75"
              style={{ 
                width: isScrubbingWidth ? strokeWidth * 2 : 40, 
                height: isScrubbingWidth ? strokeWidth * 2 : 40,
                backgroundColor: color,
                opacity: opacity,
                boxShadow: `0 0 30px ${color}60`
              }} 
            />
            <div className="pro-panel px-8 py-3 flex flex-col items-center border-white/10">
              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.4em] mb-1">
                {isScrubbingWidth ? "Nib Size" : "Ink Flow"}
              </span>
              <span className="text-5xl font-mono font-black text-white italic">
                {isScrubbingWidth ? `${strokeWidth}` : `${Math.round(opacity * 100)}%`}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="fixed top-6 left-6 z-[60] flex items-center gap-4 select-none" data-ui="true">
        <div className={cn(
          "pro-panel px-4 py-2.5 flex items-center gap-6 border-l-4 shadow-2xl transition-all duration-300",
          (isScrubbingWidth || isScrubbingOpacity) ? "border-blue-500 shadow-blue-500/20" : "border-zinc-700"
        )} style={{ borderLeftColor: color }}>
          
          {/* Tool Icon & Type */}
          <div className="flex flex-col gap-0.5">
            <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Type</span>
            <span className="text-xs font-black text-white uppercase tracking-tight">{tool}</span>
          </div>

          <div className="w-px h-6 bg-white/5" />

          {/* Size Scrubber with Visual Nib */}
          <div 
            onMouseDown={handleScrubWidth}
            className={cn(
              "flex items-center gap-3 cursor-ew-resize group/size px-2 py-1 -my-1 rounded-lg transition-all",
              isScrubbingWidth ? "bg-blue-500/10" : "hover:bg-white/5"
            )}
          >
            <div className="relative w-6 h-6 flex items-center justify-center bg-black/40 rounded-full border border-white/5">
              <div 
                className="rounded-full bg-white transition-all duration-75" 
                style={{ width: Math.max(2, strokeWidth / 4), height: Math.max(2, strokeWidth / 4) }} 
              />
            </div>
            <div className="flex flex-col">
              <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Size</span>
              <span className="text-xs font-mono font-black text-blue-400 leading-none">{strokeWidth}</span>
            </div>
          </div>

          <div className="w-px h-6 bg-white/5" />

          {/* Flow Scrubber with Liquid Level */}
          <div 
            onMouseDown={handleScrubOpacity}
            className={cn(
              "flex items-center gap-3 cursor-ew-resize group/flow px-2 py-1 -my-1 rounded-lg transition-all",
              isScrubbingOpacity ? "bg-blue-500/10" : "hover:bg-white/5"
            )}
          >
            <div className="relative w-2 h-6 bg-black/40 rounded-full border border-white/5 overflow-hidden">
              <div 
                className="absolute bottom-0 left-0 right-0 bg-zinc-400 transition-all duration-300" 
                style={{ height: `${opacity * 100}%` }} 
              />
            </div>
            <div className="flex flex-col">
              <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Flow</span>
              <span className="text-xs font-mono font-black text-zinc-200 leading-none">{Math.round(opacity * 100)}%</span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
