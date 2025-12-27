"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { Maximize2, Plus, Minus } from "lucide-react"

export function ZoomControl() {
  const { scale, setScale, setPan } = useCanvasStore()

  const resetZoom = () => {
    setScale(1)
    setPan(window.innerWidth / 2, window.innerHeight / 2)
  }

  const adjustZoom = (factor: number) => {
    const newScale = Math.min(Math.max(0.05, scale * factor), 20)
    setScale(newScale)
  }

  return (
    <div className="flex items-center gap-2" data-ui="true">
      <div className="pro-panel h-10 flex items-center px-2 gap-1 border-white/5 shadow-2xl bg-black/40 backdrop-blur-3xl">
        <button
          onClick={() => adjustZoom(0.8)}
          className="w-7 h-7 rounded-lg flex items-center justify-center btn-pro text-zinc-500 hover:text-white"
        >
          <Minus size={14} />
        </button>
        
        <button 
          onClick={resetZoom}
          className="px-2 h-7 rounded-lg flex items-center justify-center btn-pro hover:bg-white/5 transition-colors"
        >
          <span className="text-[11px] font-mono font-bold text-blue-400 w-10 text-center">
            {Math.round(scale * 100)}%
          </span>
        </button>

        <button
          onClick={() => adjustZoom(1.2)}
          className="w-7 h-7 rounded-lg flex items-center justify-center btn-pro text-zinc-500 hover:text-white"
        >
          <Plus size={14} />
        </button>

        <div className="w-px h-4 bg-white/10 mx-1" />

        <button
          onClick={resetZoom}
          className="w-7 h-7 rounded-lg flex items-center justify-center btn-pro text-zinc-500 hover:text-blue-400"
          title="Recenter"
        >
          <Maximize2 size={14} />
        </button>
      </div>
    </div>
  )
}
