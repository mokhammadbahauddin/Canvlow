"use client"

import { useCanvasStore, Path } from "@/lib/store/canvas-store"
import {
  X, Trash2, Type, Move, Layers, ArrowUp, ArrowDown,
  Grid3X3, Magnet, Copy, Group, Ungroup, RotateCw,
  Maximize2
} from "lucide-react"
import { Slider } from "@/components/ui/slider"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export function PropertiesPanel() {
  const {
    selectedIds, paths, deletePaths, setSelectedIds, updatePath,
    reorderPath, duplicatePath, gridType, showGrid, snapToGrid,
    setGridType, toggleGrid, toggleSnap, scale,
    groupSelected, ungroupSelected
  } = useCanvasStore()

  // Find selection
  const selectedPaths = paths.filter((p: Path) => selectedIds.includes(p.id))
  const firstPath = selectedPaths[0]
  const isMulti = selectedPaths.length > 1
  const hasSelection = selectedPaths.length > 0

  // Check if selection is a group
  const isGroup = hasSelection && !isMulti && !!firstPath.groupId &&
    paths.filter((p: Path) => p.groupId === firstPath.groupId).every((p: Path) => selectedIds.includes(p.id))

  // Determine panel content based on context
  if (!hasSelection) {
    // --- GLOBAL CANVAS SETTINGS ---
    return (
      <div className="fixed right-6 top-1/2 -translate-y-1/2 z-40 glass-panel rounded-2xl p-4 w-64 animate-in slide-in-from-right-10 duration-500" data-ui="true">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center">
            <Grid3X3 size={16} className="text-indigo-500" />
          </div>
          <div>
            <h3 className="text-xs font-black text-foreground uppercase tracking-wider">Canvas</h3>
            <p className="text-[10px] text-foreground/40 font-medium">Global Settings</p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Grid Controls */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold text-foreground/30 uppercase tracking-widest">Grid System</label>

            <div className="flex items-center justify-between p-2 rounded-xl bg-foreground/5 border border-transparent hover:border-indigo-500/20 transition-all">
              <span className="text-xs font-medium text-foreground/70">Show Grid</span>
              <button
                onClick={toggleGrid}
                className={cn(
                  "w-10 h-5 rounded-full relative transition-colors duration-300",
                  showGrid ? "bg-indigo-500" : "bg-foreground/20"
                )}
              >
                <div className={cn(
                  "absolute top-1 w-3 h-3 rounded-full bg-white transition-all duration-300",
                  showGrid ? "left-6" : "left-1"
                )} />
              </button>
            </div>

            <div className="flex items-center justify-between p-2 rounded-xl bg-foreground/5 border border-transparent hover:border-indigo-500/20 transition-all">
              <span className="text-xs font-medium text-foreground/70 flex items-center gap-2">
                <Magnet size={12} /> Snap to Grid
              </span>
              <button
                onClick={toggleSnap}
                className={cn(
                  "w-10 h-5 rounded-full relative transition-colors duration-300",
                  snapToGrid ? "bg-indigo-500" : "bg-foreground/20"
                )}
              >
                <div className={cn(
                  "absolute top-1 w-3 h-3 rounded-full bg-white transition-all duration-300",
                  snapToGrid ? "left-6" : "left-1"
                )} />
              </button>
            </div>

            <div className="flex gap-1 bg-foreground/5 p-1 rounded-xl">
              {["dots", "graph"].map((t) => (
                <button
                  key={t}
                  onClick={() => setGridType(t as any)}
                  className={cn(
                    "flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all",
                    gridType === t ? "bg-background shadow-sm text-indigo-500" : "text-foreground/40 hover:text-foreground"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

          <div className="flex justify-between items-center text-[10px] text-foreground/30 font-mono">
            <span>SCALE: {Math.round(scale * 100)}%</span>
            <span>OBJS: {paths.length}</span>
          </div>
        </div>
      </div>
    )
  }

  // --- OBJECT INSPECTOR ---
  return (
    <div className="fixed right-6 top-1/2 -translate-y-1/2 z-40 glass-panel rounded-2xl p-4 w-64 animate-in slide-in-from-right-10 duration-500" data-ui="true">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center">
            {isMulti ? <Layers size={16} className="text-indigo-500" /> : <Move size={16} className="text-indigo-500" />}
          </div>
          <div>
            <h3 className="text-xs font-black text-foreground uppercase tracking-wider">
              {isMulti ? "Selection" : (firstPath.type === "bezier" ? "Path" : firstPath.type)}
            </h3>
            <p className="text-[10px] text-foreground/40 font-medium">
              {isMulti ? `${selectedPaths.length} Objects` : `ID: ${firstPath.id.slice(0, 4)}`}
            </p>
          </div>
        </div>
        <button
          onClick={() => setSelectedIds([])}
          className="w-6 h-6 rounded-lg hover:bg-foreground/5 flex items-center justify-center text-foreground/40 hover:text-foreground transition-all"
        >
          <X size={14} />
        </button>
      </div>

      <div className="space-y-6">

        {/* Transform Controls */}
        <div className="grid grid-cols-2 gap-2">
          {!isMulti && (
            <>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-foreground/30 uppercase pl-1">Width</label>
                <div className="relative group">
                  <div className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-foreground/30 group-hover:text-indigo-500 transition-colors">W</div>
                  <input
                    type="number"
                    value={Math.round(firstPath.width || 0)}
                    onChange={(e) => updatePath(firstPath.id, { width: parseInt(e.target.value) })}
                    className="w-full bg-foreground/5 border border-transparent focus:border-indigo-500/30 rounded-lg py-1.5 pl-6 pr-2 text-xs font-mono text-foreground focus:outline-none transition-all"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-foreground/30 uppercase pl-1">Height</label>
                <div className="relative group">
                  <div className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-foreground/30 group-hover:text-indigo-500 transition-colors">H</div>
                  <input
                    type="number"
                    value={Math.round(firstPath.height || 0)}
                    onChange={(e) => updatePath(firstPath.id, { height: parseInt(e.target.value) })}
                    className="w-full bg-foreground/5 border border-transparent focus:border-indigo-500/30 rounded-lg py-1.5 pl-6 pr-2 text-xs font-mono text-foreground focus:outline-none transition-all"
                  />
                </div>
              </div>
            </>
          )}

          {/* Rotation Control - Available for Multi too */}
          <div className="col-span-2 space-y-1">
            <label className="text-[9px] font-bold text-foreground/30 uppercase pl-1">Rotation</label>
            <div className="relative group">
              <div className="absolute left-2 top-1/2 -translate-y-1/2 text-foreground/30 group-hover:text-indigo-500 transition-colors">
                <RotateCw size={10} />
              </div>
              <input
                type="number"
                value={Math.round(firstPath.rotation || 0)}
                onChange={(e) => selectedIds.forEach((id: string) => updatePath(id, { rotation: parseInt(e.target.value) }))}
                className="w-full bg-foreground/5 border border-transparent focus:border-indigo-500/30 rounded-lg py-1.5 pl-7 pr-2 text-xs font-mono text-foreground focus:outline-none transition-all"
              />
            </div>
          </div>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        {/* Style Controls */}
        <div className="space-y-4">
          <label className="text-[10px] font-bold text-foreground/30 uppercase tracking-widest">Appearance</label>

          {/* Opacity */}
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-xs text-foreground/60 font-medium">Opacity</span>
              <span className="text-[10px] font-mono text-foreground/40">{Math.round((firstPath.opacity || 1) * 100)}%</span>
            </div>
            <Slider
              value={[(firstPath.opacity || 1) * 100]}
              min={0}
              max={100}
              step={1}
              onValueChange={([val]) => selectedIds.forEach((id: string) => updatePath(id, { opacity: val / 100 }))}
              className="py-1"
            />
          </div>

          {/* Stroke Width */}
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-xs text-foreground/60 font-medium">Stroke</span>
              <span className="text-[10px] font-mono text-foreground/40">{firstPath.strokeWidth}px</span>
            </div>
            <Slider
              value={[firstPath.strokeWidth]}
              min={0}
              max={50}
              step={1}
              onValueChange={([val]) => selectedIds.forEach((id: string) => updatePath(id, { strokeWidth: val }))}
              className="py-1"
            />
          </div>

          {/* Color Presets */}
          <div className="flex flex-wrap gap-2 pt-1">
            {["currentColor", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#a855f7", "#ec4899", "#6366f1"].map((c) => (
              <button
                key={c}
                onClick={() => selectedIds.forEach((id: string) => updatePath(id, { color: c }))}
                className={cn(
                  "w-5 h-5 rounded-full border border-black/5 dark:border-white/10 transition-all hover:scale-110",
                  firstPath.color === c && "ring-2 ring-offset-2 ring-indigo-500 scale-110"
                )}
                style={{ backgroundColor: c === "currentColor" ? "var(--foreground)" : c }}
              />
            ))}
            <div className="relative w-5 h-5 rounded-full overflow-hidden border border-black/5 dark:border-white/10 cursor-pointer hover:scale-110 transition-transform">
              <input
                type="color"
                value={firstPath.color === "currentColor" ? "#000000" : firstPath.color}
                onChange={(e) => selectedIds.forEach((id: string) => updatePath(id, { color: e.target.value }))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="w-full h-full bg-gradient-to-br from-red-500 via-green-500 to-blue-500" />
            </div>
          </div>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

        {/* Actions */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-foreground/30 uppercase tracking-widest">Actions</label>

          <div className="grid grid-cols-4 gap-1">
            <button
              onClick={() => selectedIds.forEach((id: string) => reorderPath(id, "front"))}
              className="p-2 rounded-lg bg-foreground/5 hover:bg-foreground/10 text-foreground/60 hover:text-foreground transition-all flex justify-center" title="Bring to Front"
            >
              <ArrowUp size={14} />
            </button>
            <button
              onClick={() => selectedIds.forEach((id: string) => reorderPath(id, "back"))}
              className="p-2 rounded-lg bg-foreground/5 hover:bg-foreground/10 text-foreground/60 hover:text-foreground transition-all flex justify-center" title="Send to Back"
            >
              <ArrowDown size={14} />
            </button>
            <button
              onClick={() => selectedIds.forEach((id: string) => duplicatePath(id))}
              className="p-2 rounded-lg bg-foreground/5 hover:bg-foreground/10 text-foreground/60 hover:text-indigo-500 transition-all flex justify-center" title="Duplicate"
            >
              <Copy size={14} />
            </button>
            <button
              onClick={() => { deletePaths(selectedIds); setSelectedIds([]) }}
              className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500/60 hover:text-red-500 transition-all flex justify-center" title="Delete"
            >
              <Trash2 size={14} />
            </button>
          </div>

          {/* GROUPING BUTTONS */}
          {(isMulti || isGroup) && (
            <div className="pt-2">
              {isMulti ? (
                <button
                  onClick={groupSelected}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-500 rounded-lg text-xs font-bold transition-all"
                >
                  <Group size={14} /> Group Selection
                </button>
              ) : (
                <button
                  onClick={ungroupSelected}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-foreground/5 hover:bg-foreground/10 text-foreground/70 rounded-lg text-xs font-bold transition-all"
                >
                  <Ungroup size={14} /> Ungroup
                </button>
              )}
            </div>
          )}

          {/* Text Specific */}
          {firstPath.type === "text" && !isMulti && (
            <div className="pt-2">
              <Input
                value={firstPath.text || ""}
                onChange={(e) => updatePath(firstPath.id, { text: e.target.value })}
                className="bg-foreground/5 border-transparent text-xs"
                placeholder="Edit text content..."
              />
            </div>
          )}
        </div>
      </div>
    </div >
  )
}
