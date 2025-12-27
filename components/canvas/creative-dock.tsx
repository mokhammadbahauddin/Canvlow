"use client"

import type React from "react"
import { useState } from "react"
import { useCanvasStore, type Tool } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"
import {
  PenTool, Pencil, Highlighter, Eraser, Hand, Lasso,
  Square, Circle, Minus, Type, ArrowUpRight, StickyNote,
  ChevronUp, Palette, Frame, SlidersHorizontal
} from "lucide-react"
import { Slider } from "@/components/ui/slider"

const drawingTools: { tool: Tool; icon: React.ReactNode; label: string }[] = [
  { tool: "select", icon: <Lasso size={18} />, label: "Select" },
  { tool: "hand", icon: <Hand size={18} />, label: "Pan" },
  { tool: "pen", icon: <PenTool size={18} />, label: "Pen" },
  { tool: "pencil", icon: <Pencil size={18} />, label: "Pencil" },
  { tool: "marker", icon: <Highlighter size={18} />, label: "Marker" },
  { tool: "eraser", icon: <Eraser size={18} />, label: "Eraser" },
]

const shapeTools: { tool: Tool; icon: React.ReactNode; label: string }[] = [
  { tool: "rectangle", icon: <Square size={18} />, label: "Rectangle" },
  { tool: "circle", icon: <Circle size={18} />, label: "Circle" },
  { tool: "arrow", icon: <ArrowUpRight size={18} />, label: "Arrow" },
  { tool: "sticky", icon: <StickyNote size={18} />, label: "Sticky Note" },
  { tool: "frame", icon: <Frame size={18} />, label: "Frame" },
  { tool: "text", icon: <Type size={18} />, label: "Text" },
]

const COPIC_MATRIX = [
  { family: "Neutrals", shades: ["#f8f9fa", "#dee2e6", "#adb5bd", "#495057", "#212529", "#000000"] },
  { family: "Reds", shades: ["#ffcdd2", "#ef9a9a", "#e57373", "#ef5350", "#f44336", "#d32f2f"] },
  { family: "Oranges", shades: ["#ffe0b2", "#ffcc80", "#ffb74d", "#ffa726", "#ff9800", "#fb8c00"] },
  { family: "Yellows", shades: ["#fff9c4", "#fff59d", "#fff176", "#ffee58", "#ffeb3b", "#fdd835"] },
  { family: "Greens", shades: ["#c8e6c9", "#a5d6a7", "#81c784", "#66bb6a", "#4caf50", "#388e3c"] },
  { family: "Blues", shades: ["#bbdefb", "#90caf9", "#64b5f6", "#42a5f5", "#2196f3", "#1976d2"] },
  { family: "Violets", shades: ["#e1bee7", "#ce93d8", "#ba68c8", "#ab47bc", "#9c27b0", "#7b1fa2"] },
]

export function CreativeDock() {
  const { tool: currentTool, setTool, color, setColor, strokeWidth, setStrokeWidth, opacity, setOpacity } = useCanvasStore()
  const [showShapes, setShowShapes] = useState(false)
  const [showColors, setShowColors] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  return (
    <div className="flex flex-col items-center gap-4" data-ui="true">
      <div className="flex gap-4 items-end">
        {showSettings && (
          <div className="pro-panel p-4 rounded-2xl w-64 shadow-2xl animate-in slide-in-from-bottom-4 duration-200 flex flex-col gap-4 border border-white/10 bg-black/60 backdrop-blur-3xl">
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                <span>Size</span>
                <span>{strokeWidth}px</span>
              </div>
              <Slider 
                value={[strokeWidth]} 
                onValueChange={([v]) => setStrokeWidth(v)} 
                min={1} max={100} step={1} 
              />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                <span>Opacity</span>
                <span>{Math.round(opacity * 100)}%</span>
              </div>
              <Slider 
                value={[opacity * 100]} 
                onValueChange={([v]) => setOpacity(v / 100)} 
                min={1} max={100} step={1} 
              />
            </div>
          </div>
        )}

        {showShapes && (
          <div className="pro-panel p-2 rounded-2xl flex gap-1 shadow-2xl animate-in slide-in-from-bottom-4 duration-200 border border-white/10 bg-black/60 backdrop-blur-3xl">
            {shapeTools.map((t) => (
              <button
                key={t.tool}
                onClick={() => { setTool(t.tool); setShowShapes(false) }}
                className={cn(
                  "w-10 h-10 flex items-center justify-center rounded-xl transition-all btn-pro",
                  currentTool === t.tool ? "tool-active-glow" : "hover:bg-white/10 text-zinc-400"
                )}
                title={t.label}
              >
                {t.icon}
              </button>
            ))}
          </div>
        )}

        {showColors && (
          <div className="pro-panel p-3 rounded-[24px] shadow-2xl animate-in zoom-in-95 duration-200 border border-white/10 bg-black/80 backdrop-blur-3xl">
            <div className="flex flex-col gap-2">
              {COPIC_MATRIX.map((group) => (
                <div key={group.family} className="flex gap-1.5 items-center">
                  <span className="w-12 text-[7px] font-black text-zinc-600 uppercase tracking-tighter">{group.family}</span>
                  <div className="flex gap-1">
                    {group.shades.map((c) => (
                      <button
                        key={c}
                        onClick={() => { setColor(c); setShowColors(false) }}
                        className={cn(
                          "w-6 h-6 rounded-md transition-all hover:scale-110 active:scale-95 border",
                          color === c ? "border-white scale-110 shadow-[0_0_10px_rgba(255,255,255,0.3)]" : "border-white/5"
                        )}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="pro-panel p-1.5 rounded-[24px] flex items-center gap-1 shadow-2xl border border-white/10 bg-black/40 backdrop-blur-2xl">
        <div className="flex items-center gap-1 px-1 border-r border-white/5 mr-1">
          <button
            onClick={() => { setShowColors(!showColors); setShowShapes(false) }}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all hover:bg-white/5 btn-pro"
          >
            <div className="w-5 h-5 rounded-full border border-white/20 shadow-inner" style={{ backgroundColor: color }} />
          </button>
        </div>

        {drawingTools.map((t) => (
          <button
            key={t.tool}
            onClick={() => { setTool(t.tool); setShowShapes(false); setShowColors(false); setShowSettings(false) }}
            className={cn(
              "w-12 h-12 flex flex-col items-center justify-center rounded-[14px] btn-pro relative group",
              currentTool === t.tool ? "tool-active-glow scale-105" : "text-zinc-500 hover:text-zinc-200"
            )}
          >
            {t.icon}
            <span className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-all bg-zinc-900 text-[10px] font-bold px-2 py-1 rounded-md text-white border border-white/10 whitespace-nowrap pointer-events-none tracking-wider uppercase">
              {t.label}
            </span>
          </button>
        ))}

        <div className="w-px h-6 bg-white/5 mx-1" />

        <button
          onClick={() => { setShowSettings(!showSettings); setShowShapes(false); setShowColors(false) }}
          className={cn(
            "w-12 h-12 flex items-center justify-center rounded-[14px] btn-pro transition-all",
            showSettings ? "tool-active-glow scale-105" : "text-zinc-500 hover:text-zinc-200"
          )}
          title="Settings"
        >
          <SlidersHorizontal size={18} />
        </button>

        <button
          onClick={() => { setShowShapes(!showShapes); setShowColors(false); setShowSettings(false) }}
          className={cn(
            "w-12 h-12 flex items-center justify-center rounded-[14px] btn-pro transition-all",
            shapeTools.some(s => s.tool === currentTool) ? "tool-active-glow scale-105" : "text-zinc-500 hover:text-zinc-200"
          )}
        >
          {shapeTools.find(s => s.tool === currentTool)?.icon || <Square size={18} />}
          <ChevronUp size={12} className={cn("ml-0.5 transition-transform duration-300", showShapes && "rotate-180")} />
        </button>
      </div>
    </div>
  )
}
