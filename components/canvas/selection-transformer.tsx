"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useEffect, useState } from "react"
import { Trash2, Type, Palette, Move, ArrowUp, ArrowDown } from "lucide-react"
import { cn } from "@/lib/utils"

const QUICK_COLORS = ["#e4e4e7", "#3b82f6", "#10b981", "#ef4444", "#f59e0b", "#fef08a"]

export function SelectionTransformer() {
  const { selectedId, paths, deletePath, setSelectedId, updatePath, reorderPath, resizePath, scale, panX, panY } = useCanvasStore()
  const [bounds, setBounds] = useState<{ x: number; y: number; width: number; height: number } | null>(null)
  const [showQuickColors, setShowQuickColors] = useState(false)
  const [isResizing, setIsResizing] = useState(false)

  useEffect(() => {
    // ... logic same ...

    // ... logic same ...

    const path = paths.find((p) => p.id === selectedId)
    if (!path || path.points.length === 0) {
      setBounds(null)
      return
    }

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    path.points.forEach(p => {
      minX = Math.min(minX, p.x)
      minY = Math.min(minY, p.y)
      maxX = Math.max(maxX, p.x)
      maxY = Math.max(maxY, p.y)
    })

    const padding = (path.strokeWidth || 0) / 2 + 12

    setBounds({
      x: minX - padding,
      y: minY - padding,
      width: maxX - minX + padding * 2,
      height: maxY - minY + padding * 2,
    })
  }, [selectedId, paths])

  const selectedPath = paths.find(p => p.id === selectedId)

  const handleResizeStart = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    setIsResizing(true)

    const startX = e.clientX
    const startY = e.clientY
    const startWidth = bounds?.width || 0
    const startHeight = bounds?.height || 0

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!selectedId || !bounds) return
      const dx = (moveEvent.clientX - startX) / scale
      const dy = (moveEvent.clientY - startY) / scale
      resizePath(selectedId, startWidth + dx, startHeight + dy)
    }

    const onMouseUp = () => {
      setIsResizing(false)
      window.removeEventListener("mousemove", onMouseMove)
      window.removeEventListener("mouseup", onMouseUp)
    }

    window.addEventListener("mousemove", onMouseMove)
    window.addEventListener("mouseup", onMouseUp)
  }

  if (!bounds || !selectedPath) return null

  return (
    <>
      <div
        className={cn(
          "absolute pointer-events-none z-50 ring-2 ring-blue-500/50 ring-offset-4 ring-offset-transparent transition-[left,top,width,height] duration-100 ease-out rounded-sm",
          isResizing && "duration-0"
        )}
        style={{
          left: `${bounds.x}px`,
          top: `${bounds.y}px`,
          width: `${bounds.width}px`,
          height: `${bounds.height}px`,
        }}
      >
        {/* Resize Handles */}
        <div className="absolute -top-1 -left-1 w-2 h-2 bg-white border border-blue-500 rounded-sm shadow-sm cursor-nwse-resize pointer-events-auto" />
        <div className="absolute -top-1 -right-1 w-2 h-2 bg-white border border-blue-500 rounded-sm shadow-sm cursor-nesw-resize pointer-events-auto" />
        <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-white border border-blue-500 rounded-sm shadow-sm cursor-nesw-resize pointer-events-auto" />
        <div 
          onMouseDown={handleResizeStart}
          className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 border border-white rounded-sm shadow-sm cursor-nwse-resize pointer-events-auto hover:scale-125 transition-transform" 
        />
        
        {/* Floating Context Menu */}
        <div 
          className="absolute -top-14 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-zinc-900 border border-white/10 p-1 rounded-xl shadow-2xl pointer-events-auto backdrop-blur-xl"
          data-ui="true"
        >
          <div className="flex items-center gap-1 px-1 border-r border-white/5 mr-1">
             <button
              onClick={() => setShowQuickColors(!showQuickColors)}
              className={cn(
                "p-2 rounded-lg transition-colors",
                showQuickColors ? "bg-white/10 text-white" : "text-zinc-400 hover:text-white hover:bg-white/5"
              )}
              title="Quick Colors"
            >
              <Palette size={14} />
            </button>
            <div className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: selectedPath.color }} />
          </div>

          {showQuickColors && (
            <div className="absolute -top-12 left-0 flex gap-1.5 bg-zinc-900 border border-white/10 p-1.5 rounded-lg shadow-2xl animate-in zoom-in-95 duration-100">
              {QUICK_COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => updatePath(selectedId!, { color: c })}
                  className="w-5 h-5 rounded-full border border-white/10 hover:scale-110 transition-transform"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 mr-1 border-r border-white/5 pr-1">
            {[2, 4, 8].map(sw => (
              <button
                key={sw}
                onClick={() => updatePath(selectedId!, { strokeWidth: sw })}
                className={cn(
                  "w-7 h-7 flex items-center justify-center rounded-md text-[10px] font-bold transition-colors",
                  selectedPath.strokeWidth === sw ? "bg-blue-500 text-white" : "text-zinc-500 hover:text-zinc-200 hover:bg-white/5"
                )}
              >
                {sw}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 mr-1 border-r border-white/5 pr-1">
            <button
              onClick={() => reorderPath(selectedId!, "front")}
              className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              title="Bring to Front"
            >
              <ArrowUp size={14} />
            </button>
            <button
              onClick={() => reorderPath(selectedId!, "back")}
              className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              title="Send to Back"
            >
              <ArrowDown size={14} />
            </button>
          </div>

          <button
            onClick={() => {
              deletePath(selectedId!)
              setSelectedId(null)
            }}
            className="p-2 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>

        {/* Status indicator */}
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-blue-500 rounded-full text-[9px] font-bold text-white uppercase tracking-wider shadow-lg opacity-0 transition-opacity group-hover:opacity-100">
          Selected
        </div>
      </div>
    </>
  )
}
