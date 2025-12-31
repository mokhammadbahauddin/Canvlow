"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"

export function StrokeWidthPicker() {
  const { strokeWidth, setStrokeWidth, availableStrokeWidths } = useCanvasStore()

  return (
    <div className="glass-panel rounded-xl p-3 space-y-2" data-ui="true">
      <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider px-1">Stroke Width</div>
      <div className="flex flex-col gap-1.5">
        {availableStrokeWidths.map((width: number) => (
          <button
            key={width}
            onClick={() => setStrokeWidth(width)}
            className={cn(
              "w-full h-8 rounded-lg flex items-center justify-center transition-all hover:bg-zinc-800",
              strokeWidth === width && "bg-primary text-primary-foreground",
            )}
          >
            <div
              className="rounded-full bg-current transition-all"
              style={{
                width: `${Math.min(width * 2, 24)}px`,
                height: `${width}px`,
              }}
            />
          </button>
        ))}
      </div>
      <div className="text-[10px] text-zinc-500 text-center pt-1">{strokeWidth}px</div>
    </div>
  )
}
