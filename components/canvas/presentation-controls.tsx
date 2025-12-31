"use client"

import { useCanvasStore, Path } from "@/lib/store/canvas-store"
import { useMemo, useState, useEffect } from "react"
import { Play, ChevronLeft, ChevronRight, X, Presentation, MonitorPlay } from "lucide-react"
import { cn } from "@/lib/utils"

export function PresentationControls() {
  const { paths, isPresenting, setIsPresenting, fitToFrame, zenMode } = useCanvasStore()
  const [currentIndex, setCurrentIndex] = useState(0)

  // Find all frames and sort them spatially (Top to Bottom, then Left to Right)
  const frames = useMemo(() => {
    return paths
      .filter((p: Path) => p.type === "frame")
      .sort((a: Path, b: Path) => {
        const aPoint = a.points[0]
        const bPoint = b.points[0]
        if (Math.abs(aPoint.y - bPoint.y) > 100) {
          return aPoint.y - bPoint.y
        }
        return aPoint.x - bPoint.x
      })
  }, [paths])

  const nextFrame = () => {
    if (currentIndex < frames.length - 1) {
      const nextIdx = currentIndex + 1
      setCurrentIndex(nextIdx)
      fitToFrame(frames[nextIdx].id)
    }
  }

  const prevFrame = () => {
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1
      setCurrentIndex(prevIdx)
      fitToFrame(frames[prevIdx].id)
    }
  }

  const startPresentation = () => {
    if (frames.length > 0) {
      setIsPresenting(true)
      setCurrentIndex(0)
      fitToFrame(frames[0].id)
    }
  }

  const stopPresentation = () => {
    setIsPresenting(false)
  }

  if (frames.length === 0) return null

  return (
    <div
      className={cn(
        "fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] transition-all duration-500",
        zenMode && !isPresenting && "opacity-20 hover:opacity-100 scale-95"
      )}
      data-ui="true"
    >
      {!isPresenting ? (
        <button
          onClick={startPresentation}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-[0_20px_40px_-12px_rgba(79,70,229,0.4)] font-black text-xs uppercase tracking-widest transition-all hover:scale-105 active:scale-95 group"
        >
          <MonitorPlay size={18} className="group-hover:animate-pulse" />
          Present {frames.length} Pages
        </button>
      ) : (
        <div className="flex items-center gap-1 p-1.5 bg-background/80 backdrop-blur-2xl border border-border shadow-2xl rounded-2xl animate-in slide-in-from-bottom-4">
          <button
            onClick={stopPresentation}
            className="w-10 h-10 flex items-center justify-center text-foreground/40 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
            title="Exit Presentation"
          >
            <X size={18} />
          </button>

          <div className="w-px h-6 bg-border mx-1" />

          <button
            disabled={currentIndex === 0}
            onClick={prevFrame}
            className="w-10 h-10 flex items-center justify-center text-foreground/60 hover:text-indigo-600 disabled:opacity-20 rounded-xl transition-all"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="px-4 min-w-[100px] text-center">
            <span className="text-[10px] font-black text-indigo-500 block uppercase tracking-tighter mb-0.5">
              {frames[currentIndex].frameTitle || `Page ${currentIndex + 1}`}
            </span>
            <span className="text-xs font-mono font-bold tabular-nums">
              {currentIndex + 1} / {frames.length}
            </span>
          </div>

          <button
            disabled={currentIndex === frames.length - 1}
            onClick={nextFrame}
            className="w-10 h-10 flex items-center justify-center text-foreground/60 hover:text-indigo-600 disabled:opacity-20 rounded-xl transition-all"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  )
}
