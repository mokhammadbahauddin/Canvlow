"use client"

import type React from "react"

import { useCanvasStore, type Tool } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"
import { PenTool, Pencil, Highlighter, Eraser, Hand, Lasso, Spline } from "lucide-react"

const tools: { tool: Tool; icon: React.ReactNode; label: string; inkColor?: string }[] = [
  { tool: "select", icon: <Lasso size={18} />, label: "Select" },
  { tool: "pen", icon: <PenTool size={18} />, label: "Pen", inkColor: "#e4e4e7" },
  { tool: "bezier", icon: <Spline size={18} />, label: "Bezier", inkColor: "#ec4899" },
  { tool: "pencil", icon: <Pencil size={18} />, label: "Pencil", inkColor: "#71717a" },
  { tool: "marker", icon: <Highlighter size={18} />, label: "Marker", inkColor: "#3b82f6" },
  { tool: "eraser", icon: <Eraser size={18} />, label: "Eraser" },
  { tool: "hand", icon: <Hand size={18} />, label: "Pan" },
]

export function Toolbar() {
  const { tool: currentTool, setTool } = useCanvasStore()

  return (
    <div className="flex flex-col gap-1 items-start glass-panel rounded-xl p-1" data-ui="true">
      {tools.map(({ tool, icon, label, inkColor }, index) => (
        <button
          key={tool}
          onClick={() => setTool(tool)}
          className={cn(
            "tool-btn group relative w-14 h-12 flex items-center justify-center rounded-lg transition-all duration-200 ease-out",
            currentTool === tool
              ? "bg-primary text-primary-foreground shadow-sm translate-x-0.5"
              : "hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200",
            index === 4 && "mt-4",
          )}
        >
          {inkColor && (
            <div className="w-1 h-8 rounded-full absolute left-2" style={{ backgroundColor: inkColor, opacity: 0.8 }} />
          )}

          {icon}

          <span className="absolute left-16 glass-panel text-zinc-200 text-[10px] font-semibold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none tracking-tight z-50">
            {label}
          </span>
        </button>
      ))}
    </div>
  )
}
