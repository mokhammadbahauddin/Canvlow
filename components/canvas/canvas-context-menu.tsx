"use client"

import { useCanvasStore, Path } from "@/lib/store/canvas-store"
import { useEffect, useRef } from "react"
import { Copy, Trash2, Lock, Unlock, ArrowUp, ArrowDown, Layers, Ungroup, Group } from "lucide-react"

interface CanvasContextMenuProps {
  x: number
  y: number
  onClose: () => void
}

export function CanvasContextMenu({ x, y, onClose }: CanvasContextMenuProps) {
  const {
    selectedIds, deletePaths, duplicatePath, reorderPath,
    toggleLayerLock, activeLayerId, groupSelected, ungroupSelected,
    paths
  } = useCanvasStore()

  const menuRef = useRef<HTMLDivElement>(null)
  const hasSelection = selectedIds.length > 0
  const isMulti = selectedIds.length > 1

  // Check if selection is a group
  const isGroup = hasSelection && paths.find((p: Path) => p.id === selectedIds[0])?.groupId

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    window.addEventListener("mousedown", handleClickOutside)
    return () => window.removeEventListener("mousedown", handleClickOutside)
  }, [onClose])

  const handleAction = (action: () => void) => {
    action()
    onClose()
  }

  if (!hasSelection) return null

  return (
    <div
      ref={menuRef}
      className="fixed z-[9999] min-w-[180px] bg-background/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-1.5 animate-in fade-in zoom-in-95 duration-100 flex flex-col gap-1"
      style={{ left: x, top: y }}
    >
      <div className="px-2 py-1.5 text-[10px] font-bold text-foreground/30 uppercase tracking-widest border-b border-border/50 mb-1">
        Object Actions
      </div>

      <button
        onClick={() => handleAction(() => selectedIds.forEach((id: string) => duplicatePath(id)))}
        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-indigo-500/10 hover:text-indigo-500 text-sm font-medium transition-colors text-foreground/80 text-left"
      >
        <Copy size={14} /> Duplicate
      </button>

      {isMulti ? (
        <button
          onClick={() => handleAction(groupSelected)}
          className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-indigo-500/10 hover:text-indigo-500 text-sm font-medium transition-colors text-foreground/80 text-left"
        >
          <Group size={14} /> Group Selection
        </button>
      ) : isGroup ? (
        <button
          onClick={() => handleAction(ungroupSelected)}
          className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-indigo-500/10 hover:text-indigo-500 text-sm font-medium transition-colors text-foreground/80 text-left"
        >
          <Ungroup size={14} /> Ungroup
        </button>
      ) : null}

      <div className="h-px bg-border/50 my-1" />

      <button
        onClick={() => handleAction(() => selectedIds.forEach((id: string) => reorderPath(id, "front")))}
        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-foreground/5 text-sm font-medium transition-colors text-foreground/80 text-left"
      >
        <ArrowUp size={14} /> Bring to Front
      </button>
      <button
        onClick={() => handleAction(() => selectedIds.forEach((id: string) => reorderPath(id, "back")))}
        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-foreground/5 text-sm font-medium transition-colors text-foreground/80 text-left"
      >
        <ArrowDown size={14} /> Send to Back
      </button>

      <div className="h-px bg-border/50 my-1" />

      <button
        onClick={() => handleAction(() => deletePaths(selectedIds))}
        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-red-500/10 hover:text-red-500 text-sm font-medium transition-colors text-red-500/80 text-left"
      >
        <Trash2 size={14} /> Delete
      </button>
    </div>
  )
}
