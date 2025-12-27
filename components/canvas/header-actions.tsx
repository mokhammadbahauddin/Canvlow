"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { Layers, Download, Undo2, Redo2, Grid3x3, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface HeaderActionsProps {
  onToggleLayers: () => void
  layersOpen: boolean
}

export function HeaderActions({ onToggleLayers, layersOpen }: HeaderActionsProps) {
  const { undo, redo, historyIndex, history, exportPNG, exportSVG, showGrid, toggleGrid, clearCanvas } = useCanvasStore()

  const canUndo = historyIndex > 0
  const canRedo = historyIndex < history.length - 1

  return (
    <div className="flex items-center gap-2" data-ui="true">
      {/* History Group */}
      <div className="pro-panel h-10 flex items-center px-1.5 gap-1 shadow-xl bg-black/40 backdrop-blur-3xl border-white/5">
        <button
          onClick={undo}
          disabled={!canUndo}
          className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-zinc-400 hover:text-white disabled:opacity-10"
          title="Undo"
        >
          <Undo2 size={16} />
        </button>
        <button
          onClick={redo}
          disabled={!canRedo}
          className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-zinc-400 hover:text-white disabled:opacity-10"
          title="Redo"
        >
          <Redo2 size={16} />
        </button>
      </div>

      {/* View & Layer Group */}
      <div className="pro-panel h-10 flex items-center px-1.5 gap-1 shadow-xl bg-black/40 backdrop-blur-3xl border-white/5">
        <button
          onClick={toggleGrid}
          className={cn(
            "w-8 h-8 rounded-lg flex items-center justify-center btn-pro transition-colors",
            showGrid ? "text-blue-400 bg-blue-400/10" : "text-zinc-500 hover:text-zinc-200"
          )}
          title="Grid"
        >
          <Grid3x3 size={16} />
        </button>

        <button
          onClick={onToggleLayers}
          className={cn(
            "w-8 h-8 rounded-lg flex items-center justify-center btn-pro transition-colors",
            layersOpen ? "text-blue-400 bg-blue-400/10" : "text-zinc-500 hover:text-zinc-200"
          )}
          title="Layers"
        >
          <Layers size={16} />
        </button>
      </div>

      {/* Export & Clear Group */}
      <div className="pro-panel h-10 flex items-center px-1.5 gap-1 shadow-xl bg-black/40 backdrop-blur-3xl border-white/5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-zinc-400 hover:text-blue-400">
              <Download size={16} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="bottom" className="bg-zinc-900 border-zinc-800 text-zinc-200 mt-2">
            <DropdownMenuItem onClick={exportPNG} className="cursor-pointer">Export PNG</DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => {
                const svg = exportSVG()
                const blob = new Blob([svg], { type: "image/svg+xml" })
                const a = document.createElement("a")
                a.href = URL.createObjectURL(blob)
                a.download = `concept-${Date.now()}.svg`
                a.click()
              }} 
              className="cursor-pointer"
            >
              Export SVG
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <button
          onClick={() => { if (confirm("Clear Canvas?")) clearCanvas() }}
          className="w-8 h-8 rounded-lg flex items-center justify-center btn-pro text-zinc-500 hover:text-red-400"
          title="Clear"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  )
}