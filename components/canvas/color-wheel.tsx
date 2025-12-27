"use client"
import { useState } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"

const presetColors = [
  "#e4e4e7",
  "#a1a1aa",
  "#78716c",
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#10b981",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#d946ef",
  "#ec4899",
]

export function ColorWheel() {
  const { color, setColor } = useCanvasStore()
  const [showPicker, setShowPicker] = useState(false)

  return (
    <div className="relative group" data-ui="true">
      <button
        onClick={() => setShowPicker(!showPicker)}
        className="w-20 h-20 rounded-full glass-panel flex items-center justify-center shadow-xl hover:scale-105 transition-transform duration-300"
      >
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{
            background: `conic-gradient(
              from 0deg, 
              #ef4444, #f97316, #f59e0b, 
              #10b981, #06b6d4, #3b82f6, 
              #8b5cf6, #d946ef, #ec4899, 
              #ef4444
            )`,
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.1)",
          }}
        >
          <div
            className="w-8 h-8 rounded-full border-2 border-zinc-800 shadow-inner transition-colors duration-200"
            style={{ backgroundColor: color }}
          />
        </div>
      </button>

      {showPicker && (
        <div className="absolute top-0 left-24 glass-panel rounded-xl p-3 shadow-2xl">
          <div className="grid grid-cols-3 gap-2">
            {presetColors.map((c) => (
              <button
                key={c}
                onClick={() => {
                  setColor(c)
                  setShowPicker(false)
                }}
                className="w-8 h-8 rounded-lg border-2 border-transparent hover:border-zinc-600 transition-colors"
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      )}

      <div className="absolute top-0 left-24 opacity-0 group-hover:opacity-100 transition-opacity glass-panel text-zinc-200 text-[10px] font-bold px-2 py-1 rounded-md tracking-widest uppercase pointer-events-none whitespace-nowrap">
        {color.toUpperCase()}
      </div>
    </div>
  )
}
