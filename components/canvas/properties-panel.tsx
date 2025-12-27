"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { X, Trash2, Type } from "lucide-react"
import { Slider } from "@/components/ui/slider"
import { Input } from "@/components/ui/input"

export function PropertiesPanel() {
  const { selectedId, paths, deletePath, setSelectedId, updatePath } = useCanvasStore()

  const selectedPath = paths.find((p) => p.id === selectedId)

  if (!selectedId || !selectedPath) return null

  return (
    <div className="absolute bottom-6 left-6 z-40 glass-panel rounded-xl p-4 shadow-2xl w-64 border border-white/10" data-ui="true">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-zinc-200">Properties</h3>
        <button
          onClick={() => setSelectedId(null)}
          className="w-6 h-6 rounded-md hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      <div className="space-y-4">
        {selectedPath.type === "text" && (
          <div>
            <label className="text-xs text-zinc-400 mb-2 flex items-center gap-1">
              <Type size={12} /> Text Content
            </label>
            <Input
              value={selectedPath.text || ""}
              onChange={(e) => updatePath(selectedId, { text: e.target.value })}
              className="bg-zinc-900/50 border-zinc-700 text-zinc-200 h-8 text-xs"
            />
          </div>
        )}

        <div>
          <label className="text-xs text-zinc-400 mb-2 block">Color</label>
          <div className="flex flex-wrap gap-2">
            {["#e4e4e7", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#a855f7"].map((c) => (
              <button
                key={c}
                onClick={() => updatePath(selectedId, { color: c })}
                className={`w-6 h-6 rounded-full border-2 ${
                  selectedPath.color === c ? "border-white" : "border-transparent"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
            <input
              type="color"
              value={selectedPath.color}
              onChange={(e) => updatePath(selectedId, { color: e.target.value })}
              className="w-6 h-6 rounded-full bg-transparent border-none cursor-pointer p-0"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between mb-2">
            <label className="text-xs text-zinc-400">Stroke Width</label>
            <span className="text-[10px] text-zinc-500">{selectedPath.strokeWidth}px</span>
          </div>
          <Slider
            value={[selectedPath.strokeWidth]}
            min={1}
            max={50}
            step={1}
            onValueChange={([val]) => updatePath(selectedId, { strokeWidth: val })}
          />
        </div>

        <div>
          <div className="flex justify-between mb-2">
            <label className="text-xs text-zinc-400">Opacity</label>
            <span className="text-[10px] text-zinc-500">{Math.round(selectedPath.opacity * 100)}%</span>
          </div>
          <Slider
            value={[selectedPath.opacity * 100]}
            min={0}
            max={100}
            step={1}
            onValueChange={([val]) => updatePath(selectedId, { opacity: val / 100 })}
          />
        </div>

        <button
          onClick={() => {
            deletePath(selectedPath.id)
            setSelectedId(null)
          }}
          className="w-full mt-2 px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-2"
        >
          <Trash2 size={12} />
          Delete Object
        </button>
      </div>
    </div>
  )
}
