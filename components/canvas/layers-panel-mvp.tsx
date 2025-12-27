"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { Eye, EyeOff, Lock, Unlock, Plus, Trash2, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface LayersPanelProps {
  onClose?: () => void
}

export function LayersPanelMVP({ onClose }: LayersPanelProps) {
  const { layers, activeLayerId, setActiveLayerId, addLayer, deleteLayer, toggleLayerVisibility, toggleLayerLock } =
    useCanvasStore()

  return (
    <div className="glass-panel rounded-2xl p-4 w-72 max-h-[calc(100vh-200px)] overflow-y-auto shadow-2xl animate-in slide-in-from-right-4 duration-200" data-ui="true">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/5">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Layers</h3>
          <span className="px-1.5 py-0.5 rounded-md bg-zinc-800 text-[10px] font-bold text-zinc-500">
            {layers.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={addLayer}
            className="w-7 h-7 rounded-lg hover:bg-white/5 flex items-center justify-center text-zinc-400 hover:text-zinc-200 transition-colors btn-tactile"
            title="Add Layer"
          >
            <Plus size={16} />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-lg hover:bg-white/5 flex items-center justify-center text-zinc-400 hover:text-zinc-200 transition-colors btn-tactile ml-1"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1">
        {layers.map((layer) => (
          <div
            key={layer.id}
            onClick={() => setActiveLayerId(layer.id)}
            className={cn(
              "flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors",
              activeLayerId === layer.id ? "bg-primary/20 border border-primary/30" : "hover:bg-zinc-800/50",
            )}
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <span className="text-sm text-zinc-200 truncate">{layer.name}</span>
              <span className="text-[10px] text-zinc-500">{layer.paths.length}</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  toggleLayerVisibility(layer.id)
                }}
                className="w-6 h-6 rounded hover:bg-zinc-700 flex items-center justify-center text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation()
                  toggleLayerLock(layer.id)
                }}
                className="w-6 h-6 rounded hover:bg-zinc-700 flex items-center justify-center text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                {layer.locked ? <Lock size={14} /> : <Unlock size={14} />}
              </button>

              {layers.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteLayer(layer.id)
                  }}
                  className="w-6 h-6 rounded hover:bg-red-500/20 flex items-center justify-center text-zinc-400 hover:text-red-400 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}