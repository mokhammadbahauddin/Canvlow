"use client"

import type React from "react"

import { useCanvasStore, type Tool } from "@/lib/store/canvas-store"
import { Square, Circle, Triangle, Minus, Type, ArrowUpRight, StickyNote } from "lucide-react"
import { cn } from "@/lib/utils"

const shapes: { tool: Tool; icon: React.ReactNode; label: string }[] = [
  { tool: "rectangle", icon: <Square size={18} />, label: "Rectangle" },
  { tool: "triangle", icon: <Triangle size={18} />, label: "Triangle" },
  { tool: "circle", icon: <Circle size={18} />, label: "Circle" },
  { tool: "line", icon: <Minus size={18} />, label: "Line" },
  { tool: "arrow", icon: <ArrowUpRight size={18} />, label: "Arrow" },
  { tool: "sticky", icon: <StickyNote size={18} />, label: "Sticky Note" },
  { tool: "text", icon: <Type size={18} />, label: "Text" },
]

export function ShapeTools() {
  const { tool: currentTool, setTool } = useCanvasStore()

  return (
    <div className="flex flex-col gap-1 glass-panel rounded-xl p-1" data-ui="true">
      <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider px-2 py-1">Shapes</div>
      {shapes.map(({ tool, icon, label }) => (
        <button
          key={tool}
          onClick={() => setTool(tool)}
          className={cn(
            "tool-btn group relative w-14 h-12 flex items-center justify-center rounded-lg transition-all duration-200 ease-out",
            currentTool === tool
              ? "bg-primary text-primary-foreground shadow-sm"
              : "hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200",
          )}
        >
          {icon}
          <span className="absolute left-16 glass-panel text-zinc-200 text-[10px] font-semibold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none tracking-tight z-50">
            {label}
          </span>
        </button>
      ))}
    </div>
  )
}
