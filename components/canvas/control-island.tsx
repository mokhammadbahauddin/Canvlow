"use client"

import { useCanvasStore, Path } from "@/lib/store/canvas-store"
import {
  Layers, Grid3X3, Undo2, Redo2,
  ChevronDown, MousePointer2, Magnet, MonitorPlay, Trash2, Zap, Pencil, Users, Circle, Share2, Eye
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useState, useEffect, useMemo } from "react"
import { toast } from "sonner"

interface ControlIslandProps {
  onToggleLayers: () => void
  layersOpen: boolean
  presenceStates?: { userId: string; userName: string; userColor: string; isOnline: boolean }[]
  onShare?: () => void
}

export function ControlIsland({ onToggleLayers, layersOpen, presenceStates = [], onShare }: ControlIslandProps) {
  const [mounted, setMounted] = useState(false)
  const {
    undo, redo, clearCanvas, toggleGrid, toggleSnap, showGrid, snapToGrid, gridType, setGridType,
    historyIndex, history, zenMode, isPresenting, setIsPresenting, paths, fitToFrame, dockZone,
    toggleFocusMode, focusMode, sketchyMode, toggleSketchyMode, toggleZenMode
  } = useCanvasStore()

  // Deep Work Mode: 0 = Off, 1 = Focus, 2 = Focus + Zen
  const getDeepWorkLevel = () => {
    if (focusMode && zenMode) return 2
    if (focusMode) return 1
    return 0
  }

  const cycleDeepWork = () => {
    const level = getDeepWorkLevel()
    if (level === 0) {
      // Off → Focus
      toggleFocusMode()
    } else if (level === 1) {
      // Focus → Focus + Zen
      toggleZenMode()
    } else {
      // Focus + Zen → Off
      toggleFocusMode()
      toggleZenMode()
    }
  }

  const frames = useMemo(() => paths.filter((p: Path) => p.type === "frame").sort((a: Path, b: Path) => a.points[0].y - b.points[0].y), [paths])

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  const canUndo = historyIndex > 0
  const canRedo = historyIndex < history.length - 1

  return (
    <div
      className={cn(
        "fixed z-[1100] flex items-center gap-2 pointer-events-auto transition-all duration-1000 cubic-bezier(0.19, 1, 0.22, 1)",
        dockZone === "corner-tr" ? "bottom-6 left-6" : "top-6 right-6",
        zenMode && "zen-ui group-hover/hud-hover:opacity-100 group-hover/hud-hover:filter-none group-hover/hud-hover:scale-100"
      )}
      onPointerDown={(e) => e.stopPropagation()}
      data-ui="true"
    >

      {/* 1. HISTORY & UTILITY GROUP */}
      <div className="bg-background/60 backdrop-blur-xl border border-border/50 rounded-full shadow-lg flex items-center p-1.5 h-12">
        <Button
          variant="ghost"
          size="icon"
          onClick={undo}
          onPointerDown={(e) => e.stopPropagation()}
          disabled={!canUndo}
          className="h-10 w-10 rounded-full text-foreground/60 hover:text-foreground disabled:opacity-20 transition-all"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 size={18} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={redo}
          onPointerDown={(e) => e.stopPropagation()}
          disabled={!canRedo}
          className="h-10 w-10 rounded-full text-foreground/60 hover:text-foreground disabled:opacity-20 transition-all"
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 size={18} />
        </Button>

        <div className="w-px h-5 bg-border/50 mx-1.5" />

        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            clearCanvas()
            toast.success("Canvas cleared", {
              description: "You can undo this action from the history panel.",
              action: {
                label: "Undo",
                onClick: () => undo()
              }
            })
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="h-9 w-9 rounded-full text-red-500/60 hover:text-red-500 hover:bg-red-500/10 transition-all"
          title="Clear Canvas"
        >
          <Trash2 size={18} />
        </Button>
      </div>

      {/* 2. NAVIGATION & VIEW GROUP */}
      <div className="bg-background/60 backdrop-blur-xl border border-border/50 rounded-full shadow-lg flex items-center p-1.5 h-12 gap-1 px-3">

        {/* Grid Settings Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onPointerDown={(e) => e.stopPropagation()}
              className={cn(
                "h-9 w-9 rounded-full transition-all",
                showGrid ? "text-accent bg-accent/10" : "text-foreground/60"
              )}
            >
              <Grid3X3 size={18} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 backdrop-blur-xl bg-background/95 border-border/40 rounded-2xl shadow-2xl p-2">
            <DropdownMenuLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/60 px-3 py-2">Grid Dynamics</DropdownMenuLabel>
            <DropdownMenuItem onClick={toggleGrid} className="cursor-pointer justify-between rounded-xl px-3 py-2 focus:bg-accent focus:text-white transition-colors">
              <span>Show Grid Overlay</span>
              <div className={cn("w-2 h-2 rounded-full", showGrid ? "bg-accent" : "bg-muted")} />
            </DropdownMenuItem>
            <DropdownMenuItem onClick={toggleSnap} className="cursor-pointer justify-between rounded-xl px-3 py-2 focus:bg-accent focus:text-white transition-colors">
              <span className="flex items-center gap-2 font-bold uppercase text-[10px] tracking-tight"><Magnet size={14} /> Magnetic Snap</span>
              <span className={cn("text-[8px] font-black px-1.5 py-0.5 rounded-md", snapToGrid ? "bg-accent text-white" : "bg-muted text-muted-foreground")}>
                {snapToGrid ? "ACTIVE" : "OFF"}
              </span>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-border/40 my-1" />
            <div className="p-1 flex gap-1">
              {["dots", "graph"].map((t) => (
                <button
                  key={t}
                  onClick={() => setGridType(t as any)}
                  onPointerDown={(e) => e.stopPropagation()}
                  className={cn(
                    "flex-1 py-1.5 text-[9px] font-black uppercase rounded-lg transition-all tracking-widest",
                    gridType === t ? "bg-accent text-white shadow-lg" : "bg-muted/50 text-muted-foreground hover:bg-muted"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="w-px h-5 bg-border/50 mx-1" />

        {/* Layers Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleLayers}
          onPointerDown={(e) => e.stopPropagation()}
          className={cn(
            "h-9 w-9 rounded-full transition-all",
            layersOpen ? "text-accent bg-accent/10 shadow-inner" : "text-foreground/60 hover:text-foreground"
          )}
          title="Toggle Layers"
        >
          <Layers size={18} />
        </Button>

        {/* Sketchy Mode Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSketchyMode}
          onPointerDown={(e) => e.stopPropagation()}
          className={cn(
            "h-9 w-9 rounded-full transition-all",
            sketchyMode ? "text-amber-500 bg-amber-500/10 shadow-inner" : "text-foreground/60 hover:text-foreground"
          )}
          title="Sketchy Mode (Hand-drawn)"
        >
          <Pencil size={18} />
        </Button>

        {/* Deep Work Mode Toggle (Focus → Zen → Off) */}
        <Button
          variant="ghost"
          size="icon"
          onClick={cycleDeepWork}
          onPointerDown={(e) => e.stopPropagation()}
          className={cn(
            "h-9 w-9 rounded-full transition-all",
            getDeepWorkLevel() === 2 && "text-indigo-500 bg-indigo-500/10 shadow-inner",
            getDeepWorkLevel() === 1 && "text-accent bg-accent/10 shadow-inner",
            getDeepWorkLevel() === 0 && "text-foreground/60 hover:text-foreground"
          )}
          title={getDeepWorkLevel() === 0 ? "Focus Mode" : getDeepWorkLevel() === 1 ? "Zen Mode (tap again)" : "Exit Deep Work"}
        >
          {getDeepWorkLevel() === 2 ? <Eye size={18} /> : <Zap size={18} />}
        </Button>

        {/* Presentation Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            if (frames.length === 0) {
              toast.error("Please create a Frame first to start presentation.")
              return
            }
            setIsPresenting(!isPresenting)
            if (!isPresenting) fitToFrame(frames[0].id)
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className={cn(
            "h-9 w-9 rounded-full transition-all",
            isPresenting ? "text-accent bg-accent/10 shadow-inner" : "text-foreground/60 hover:text-accent",
            frames.length === 0 && "opacity-20 cursor-not-allowed"
          )}
          title={frames.length === 0 ? "Create a frame to present" : "Presentation Mode"}
        >
          <MonitorPlay size={18} />
        </Button>
      </div>

      {/* 3. PRESENCE INDICATOR */}
      <div className="bg-background/60 backdrop-blur-xl border border-border/50 rounded-full shadow-lg flex items-center p-1.5 h-12 gap-2 px-3">
        <div className="flex items-center gap-2">
          <Users size={16} className="text-muted-foreground" />
          <span className="text-sm font-medium">{presenceStates.filter(u => u.isOnline).length || 1}</span>
        </div>

        {/* User Avatars */}
        <div className="flex -space-x-2">
          {presenceStates.filter(u => u.isOnline).slice(0, 3).map((user) => (
            <div
              key={user.userId}
              className="w-7 h-7 rounded-full border-2 border-background flex items-center justify-center text-xs font-medium text-white relative"
              style={{ backgroundColor: user.userColor }}
              title={user.userName}
            >
              {user.userName.charAt(0).toUpperCase()}
              <Circle size={6} className="absolute bottom-0 right-0 fill-green-500 text-green-500" />
            </div>
          ))}
          {presenceStates.filter(u => u.isOnline).length === 0 && (
            <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center text-xs font-medium text-white">
              U
            </div>
          )}
        </div>

        <div className="w-px h-5 bg-border/50 mx-1" />

        {/* Share Button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onShare}
          onPointerDown={(e) => e.stopPropagation()}
          className="h-9 w-9 rounded-full text-accent hover:bg-accent/10 transition-all"
          title="Share & Collaborate"
        >
          <Share2 size={18} />
        </Button>
      </div>
    </div>
  )
}