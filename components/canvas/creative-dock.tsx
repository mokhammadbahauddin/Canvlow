"use client"

import { useState, useEffect, useRef, useMemo, useCallback } from "react"
import { useCanvasStore, type Tool, documentBinaryCache } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"
import {
  PenTool, Pencil, Highlighter, Eraser, Hand, Lasso,
  Square, Circle, Type, ArrowUpRight, StickyNote,
  SlidersHorizontal, X, MousePointer2, Pipette, GripVertical, Image as ImageIcon, Shapes, Ruler, Frame,
  ChevronLeft, ChevronRight, MonitorPlay, Upload, RotateCcw, Maximize, Magnet, Layers, Palette, Eye, EyeOff, Check
} from "lucide-react"
import { Slider } from "@/components/ui/slider"
import ColorWheel from "./color-wheel"

const allTools: { tool: Tool; icon: React.ReactNode; label: string; category: "action" | "object" }[] = [
  { tool: "select", icon: <MousePointer2 size={18} />, label: "Select", category: "action" },
  { tool: "hand", icon: <Hand size={18} />, label: "Pan", category: "action" },
  { tool: "lasso", icon: <Lasso size={18} />, label: "Lasso", category: "action" },
  { tool: "eraser", icon: <Eraser size={18} />, label: "Eraser", category: "action" },
  { tool: "pen", icon: <PenTool size={18} className="rotate-180" />, label: "Ink", category: "object" },
  { tool: "pencil", icon: <Pencil size={18} />, label: "Pencil", category: "object" },
  { tool: "marker", icon: <Highlighter size={18} />, label: "Marker", category: "object" },
  { tool: "fill", icon: <Palette size={18} />, label: "Fill", category: "object" }, // Moved after brushes, better icon
  { tool: "pentool", icon: <PenTool size={18} />, label: "Pen Path", category: "object" },
  { tool: "rectangle", icon: <Square size={18} />, label: "Rect", category: "object" },
  { tool: "circle", icon: <Circle size={18} />, label: "Circle", category: "object" },
  { tool: "arrow", icon: <ArrowUpRight size={18} />, label: "Arrow", category: "object" },
  { tool: "sticky", icon: <StickyNote size={18} />, label: "Note", category: "object" },
  { tool: "text", icon: <Type size={18} />, label: "Text", category: "object" },
  { tool: "frame", icon: <Frame size={18} />, label: "Frame", category: "object" },
]

type DockZone = "bottom" | "top" | "left" | "right" | "corner-tl" | "corner-tr" | "corner-bl" | "corner-br" | "floating"

import { useShallow } from "zustand/react/shallow"

export function CreativeDock() {
  const {
    tool: currentTool, strokeWidth, opacity, color, panelPositions, panX, panY, scale,
    showRuler, canvasRotation, zenMode, selectedIds, paths, isPresenting,
    isDrawing, isPanning, hudRotation, eraserStyle, brushStyle
  } = useCanvasStore(useShallow((s: any) => ({
    tool: s.tool,
    strokeWidth: s.strokeWidth,
    opacity: s.opacity,
    color: s.color,
    panelPositions: s.panelPositions,
    panX: s.panX,
    panY: s.panY,
    scale: s.scale,
    showRuler: s.showRuler,
    canvasRotation: s.canvasRotation,
    zenMode: s.zenMode,
    selectedIds: s.selectedIds,
    paths: s.paths,
    isPresenting: s.isPresenting,
    isDrawing: s.isDrawing,
    isPanning: s.isPanning,
    hudRotation: s.hudRotation,
    eraserStyle: s.eraserStyle,
    brushStyle: s.brushStyle
  })))

  const {
    setTool, setStrokeWidth, setOpacity,
    setColor, setPanelPosition, addImage, addDocument,
    toggleRuler, setDockZone, fitToFrame,
    setEraserStyle, setBrushStyle
  } = useCanvasStore()

  const isVerticalRot = hudRotation % 180 !== 0
  const uiWidth = typeof window !== 'undefined' ? (isVerticalRot ? window.innerHeight : window.innerWidth) : 1920
  const uiHeight = typeof window !== 'undefined' ? (isVerticalRot ? window.innerWidth : window.innerHeight) : 1080

  const getSnapCoords = (z: DockZone) => {
    const off = 80
    if (z === "corner-tl") return { x: off, y: off }
    if (z === "corner-tr") return { x: uiWidth - off, y: off }
    if (z === "corner-bl") return { x: off, y: uiHeight - off }
    if (z === "corner-br") return { x: uiWidth - off, y: uiHeight - off }
    return null
  }

  const [mounted, setMounted] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [zone, setZone] = useState<DockZone>("bottom")
  const [previewZone, setPreviewZone] = useState<DockZone | null>(null)
  const [rotation, setRotation] = useState(0)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isAutoRevealed, setIsAutoRevealed] = useState(false)
  const [pullOffset, setPullOffset] = useState({ x: 0, y: 0 })
  const dragRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const revealTimeoutRef = useRef<any>(null)

  const settingsPos = panelPositions["settings"] || { x: 0, y: 0 }
  const [isDraggingSettings, setIsDraggingSettings] = useState(false)

  const isZenActive = zenMode || isDrawing || isPanning

  const stylePresets = [
    { color: "#3b82f6", width: 2, opacity: 1, label: "Drafting" },
    { color: "#ef4444", width: 4, opacity: 0.8, label: "Warning" },
    { color: "#10b981", width: 12, opacity: 0.4, label: "Matrix" },
    { color: "#eab308", width: 1, opacity: 0.6, label: "Hazard" },
  ]

  const isPresetActive = (preset: any) => {
    return preset.width === strokeWidth && Math.abs(preset.opacity - opacity) < 0.05
  }

  const frames = useMemo(() => paths.filter((p: any) => p.type === "frame").sort((a: any, b: any) => a.points[0].y - b.points[0].y), [paths])
  const selectedPaths = useMemo(() => paths.filter((p: any) => selectedIds.includes(p.id)), [paths, selectedIds])

  const nextFrame = useCallback(() => {
    if (currentIndex < frames.length - 1) {
      const n = currentIndex + 1;
      setCurrentIndex(n);
      fitToFrame(frames[n].id)
    }
  }, [currentIndex, frames, fitToFrame])

  const prevFrame = useCallback(() => {
    if (currentIndex > 0) {
      const p = currentIndex - 1;
      setCurrentIndex(p);
      fitToFrame(frames[p].id)
    }
  }, [currentIndex, fitToFrame])

  const context = useMemo(() => {
    if (selectedPaths.length === 0) return "creation"
    const type = selectedPaths[0].type
    if (type === "document") return "document"
    if (type === "sticky" || type === "text") return "text"
    return "selection"
  }, [selectedPaths])

  const filteredTools = useMemo(() => {
    if (context === "creation") return allTools
    if (context === "document") return allTools.filter((t: any) => ["select", "pen", "pencil", "marker", "eraser"].includes(t.tool))
    if (context === "text") return allTools.filter((t: any) => ["select", "sticky", "text", "arrow"].includes(t.tool))
    return allTools.filter((t: any) => ["select", "hand"].includes(t.tool))
  }, [context])

  const actionTools = useMemo(() => filteredTools.filter((t: any) => t.category === "action"), [filteredTools])
  const objectTools = useMemo(() => filteredTools.filter((t: any) => t.category === "object"), [filteredTools])

  const isCorner = zone.startsWith("corner")
  const isVertical = zone === "left" || zone === "right"

  const handleClick = (tool: Tool) => {
    setTool(tool)
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
  }

  const calculateZone = (x: number, y: number): DockZone => {
    const t = 180, w = uiWidth, h = uiHeight
    if (x < t && y < t) return "corner-tl"
    if (x > w - t && y < t) return "corner-tr"
    if (x < t && y > h - t) return "corner-bl"
    if (x > w - t && y > h - t) return "corner-br"
    if (x < t) return "left"
    if (x > w - t) return "right"
    if (y < t) return "top"
    return "bottom"
  }

  useEffect(() => {
    setMounted(true)
    const saved = panelPositions["dock"]
    if (saved) {
      setPosition(saved)
      const initialZone = calculateZone(saved.x, saved.y)
      setZone(initialZone)
      setDockZone(initialZone)
    } else {
      setPosition({ x: window.innerWidth / 2, y: window.innerHeight - 120 })
    }
  }, [panelPositions])

  useEffect(() => {
    setDockZone(zone)
  }, [zone, setDockZone])

  // --- ADAPTIVE ROTATION HANDLER ---
  useEffect(() => {
    // When rotation changes significantly (e.g. landscape <-> portrait)
    // We force the dock to a valid corner if it's in a problematic spot (like center)
    // or just re-calculate its position based on the new dimensions.

    if (isVerticalRot) {
      // In Vertical Mode (90/270), force to a corner (defaulting to Bottom-Right for ergonomics)
      // unless user already put it in a corner.
      if (!zone.startsWith("corner")) {
        const newZone = "corner-br"
        setZone(newZone)
        const coords = getSnapCoords(newZone)
        if (coords) {
          setPosition(coords)
          setPanelPosition("dock", coords.x, coords.y)
        }
      } else {
        // If already in a corner, just re-snap to new dimensions
        const coords = getSnapCoords(zone)
        if (coords) {
          setPosition(coords)
          setPanelPosition("dock", coords.x, coords.y)
        }
      }
    } else {
      // In Landscape Mode (0/180), if we were in a corner, we might stay there or move to bottom?
      // Let's just re-snap to valid coords for current zone.
      if (zone === "bottom") {
        setPosition({ x: uiWidth / 2, y: uiHeight - 120 })
      } else {
        const coords = getSnapCoords(zone)
        if (coords) setPosition(coords)
      }
    }
  }, [hudRotation, isVerticalRot, uiWidth, uiHeight])
  // ---------------------------------

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        if (isPresenting) {
          e.preventDefault()
          if (e.key === "ArrowRight" || e.key === "ArrowDown") nextFrame()
          else prevFrame()
          return
        }

        e.preventDefault()
        const currentIndex = filteredTools.findIndex(t => t.tool === currentTool)
        let nextIndex = currentIndex
        if (e.key === "ArrowRight" || e.key === "ArrowDown") nextIndex = (currentIndex + 1) % filteredTools.length
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") nextIndex = (currentIndex - 1 + filteredTools.length) % filteredTools.length
        const nextTool = filteredTools[nextIndex]
        setTool(nextTool.tool)
        if (isCorner) setRotation(-(nextIndex / filteredTools.length) * 360)

        setIsAutoRevealed(true)
        if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current)
        revealTimeoutRef.current = setTimeout(() => setIsAutoRevealed(false), 2000)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      if (revealTimeoutRef.current) clearTimeout(revealTimeoutRef.current)
    }
  }, [currentTool, filteredTools, isCorner, setTool, isPresenting, nextFrame, prevFrame])

  if (!mounted) return null

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const isImage = file.type.startsWith('image/')
    const reader = new FileReader()
    if (isImage) {
      reader.onload = (event) => {
        const img = new Image()
        img.onload = () => {
          const worldX = (window.innerWidth / 2 - panX) / scale
          const worldY = (window.innerHeight / 2 - panY) / scale
          addImage({ x: worldX - img.width / 4, y: worldY - img.height / 4 }, event.target?.result as string, img.width / 2, img.height / 2)
        }
        img.src = event.target?.result as string
      }
      reader.readAsDataURL(file)
    } else {
      reader.onload = (event) => {
        const buffer = event.target?.result as ArrayBuffer
        const fileId = `binary-${Math.random().toString(36).substring(7)}`
        documentBinaryCache.set(fileId, buffer)
        const previewUrl = URL.createObjectURL(new Blob([buffer], { type: file.type }))
        const worldX = (window.innerWidth / 2 - panX) / scale
        const worldY = (window.innerHeight / 2 - panY) / scale
        addDocument({ x: worldX, y: worldY }, previewUrl, file.name, file.type, undefined, fileId)
      }
      reader.readAsArrayBuffer(file)
    }
    e.target.value = ""
  }

  const handleDragStart = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('.slider-root')) return

    // GUIDANCE: Capture pointer to maintain 'grab' even if pen/mouse moves fast
    // Added safety check and try-catch to prevent "No active pointer" crash
    try {
      if (e.pointerId !== undefined) {
        e.currentTarget.setPointerCapture(e.pointerId)
      }
    } catch (err) {
      // Silently handle if pointer capture fails (not critical)
    }

    setIsDragging(true)
    const sX = e.clientX - position.x, sY = e.clientY - position.y
    const initialZone = zone

    const onMove = (m: PointerEvent) => {
      const nX = m.clientX - sX, nY = m.clientY - sY
      const nZ = calculateZone(nX, nY)
      const snap = getSnapCoords(nZ)
      if (snap) {
        const dist = Math.sqrt(Math.pow(nX - snap.x, 2) + Math.pow(nY - snap.y, 2))
        if (initialZone.startsWith("corner")) {
          if (dist < 160) {
            const pullX = (nX - snap.x) * 0.3
            const pullY = (nY - snap.y) * 0.3
            setPosition(snap)
            setPullOffset({ x: pullX, y: pullY })
            setPreviewZone(nZ)
            if (nZ !== zone) { setZone(nZ); setDockZone(nZ) }
          } else {
            setPosition({ x: nX, y: nY })
            setPullOffset({ x: 0, y: 0 })
            setPreviewZone(null)
            const fallbackZone = calculateZone(nX, nY)
            if (fallbackZone !== zone) { setZone(fallbackZone); setDockZone(fallbackZone) }
          }
        } else {
          if (dist < 120) {
            setPosition(snap)
            setPreviewZone(nZ)
            if (nZ !== zone) { setZone(nZ); setDockZone(nZ) }
          } else {
            setPosition({ x: nX, y: nY })
            setPreviewZone(null)
            if (nZ !== zone) { setZone(nZ); setDockZone(nZ) }
          }
        }
      } else {
        setPosition({ x: nX, y: nY })
        setPullOffset({ x: 0, y: 0 })
        setPreviewZone(null)
        if (nZ !== zone) { setZone(nZ); setDockZone(nZ) }
      }
    }

    const onUp = (mu: PointerEvent) => {
      setIsDragging(false)
      setPreviewZone(null)
      setPullOffset({ x: 0, y: 0 })

      const off = 80, sOff = 40
      let snapX = mu.clientX - sX, snapY = mu.clientY - sY
      const fZ = calculateZone(snapX, snapY)

      if (fZ.startsWith("corner")) {
        const sc = getSnapCoords(fZ)!
        snapX = sc.x; snapY = sc.y
      } else {
        snapX = Math.max(sOff, Math.min(uiWidth - sOff, snapX))
        snapY = Math.max(sOff, Math.min(uiHeight - sOff, snapY))
      }

      setPosition({ x: snapX, y: snapY });
      setPanelPosition("dock", snapX, snapY)

      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp)
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp)
  }

  const startDraggingSettings = (e: React.PointerEvent) => {
    e.stopPropagation()
    const target = e.target as HTMLElement
    if (target.closest('button') || target.closest('.slider-root')) return

    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDraggingSettings(true)
    const startX = e.clientX - settingsPos.x
    const startY = e.clientY - settingsPos.y

    const onMove = (m: PointerEvent) => setPanelPosition("settings", m.clientX - startX, m.clientY - startY)
    const onUp = () => {
      setIsDraggingSettings(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp)
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp)
  }

  const handleWheelRotate = (e: React.WheelEvent) => { if (isCorner) { e.stopPropagation(); setRotation(prev => prev + (e.deltaY > 0 ? -1 : 1) * (360 / filteredTools.length)) } }
  const toggleSettings = () => { setShowSettings(!showSettings) }
  const getSafeOrientation = (): any => { if (!isCorner) return isVertical ? (zone === "left" ? "right" : "left") : "up"; return (zone.includes('tl') || zone.includes('tr')) ? "down" : "up" }
  const pickColor = async () => { if (typeof window === 'undefined' || !(window as any).EyeDropper) return; const eyeDropper = new (window as any).EyeDropper(); try { const result = await eyeDropper.open(); setColor(result.sRGBHex) } catch (e) { } }

  const pullDist = Math.sqrt(pullOffset.x ** 2 + pullOffset.y ** 2)
  const springScale = 1 + (pullDist / 400)

  return (
    <>
      {isDragging && ["corner-tl", "corner-tr", "corner-bl", "corner-br"].map(z => {
        const coords = getSnapCoords(z as DockZone)!
        const isActive = previewZone === z
        return (
          <div
            key={z}
            className={cn(
              "fixed w-24 h-24 rounded-full border-2 border-dashed transition-all duration-300 pointer-events-none z-[999]",
              isActive ? "border-indigo-500 bg-indigo-500/10 scale-110 opacity-100" : "border-foreground/10 bg-foreground/5 opacity-40 scale-100"
            )}
            style={{ left: coords.x, top: coords.y, transform: "translate(-50%, -50%)" }}
          />
        )
      })}

      <div
        ref={dragRef}
        onPointerDown={(e) => {
          e.stopPropagation()
          handleDragStart(e)
        }}
        className={cn(
          "fixed z-[1000] select-none touch-none rounded-full pointer-events-auto",
          (isZenActive && !isAutoRevealed) && "zen-ui group-hover/hud-hover:opacity-100 group-hover/hud-hover:filter-none group-hover/hud-hover:scale-100",
          isAutoRevealed && "scale-[1.02]",
          !isDragging ? "transition-all duration-[500ms] cubic-bezier(0.19, 1, 0.22, 1)" : "scale-[1.05]",
          isDragging ? "cursor-grabbing opacity-95" : "cursor-grab"
        )}
        style={{
          left: position.x,
          top: position.y,
          transform: `translate(calc(-50% + ${pullOffset.x}px), calc(-50% + ${pullOffset.y}px)) scale(${springScale})`,
          willChange: "transform, left, top",
          transitionProperty: isDragging ? "none" : "all",
          transformOrigin: "center"
        }}
        data-ui="true"
        data-tour="tool-dock"
      >
        <input type="file" ref={fileInputRef} className="hidden" accept="image/*,.pdf,.docx,.pptx" onChange={handleImport} />
        {isPresenting ? (
          <div className="p-1.5 flex items-center gap-1 bg-muted/80 backdrop-blur-3xl border border-border rounded-[24px] animate-in zoom-in-95 duration-500 shadow-xl">
            <button onClick={() => { useCanvasStore.getState().setIsPresenting(false); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }} className="w-10 h-10 flex items-center justify-center text-foreground/40 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"><X size={18} /></button>
            <div className="w-px h-6 bg-border mx-1" />
            <button disabled={currentIndex === 0} onClick={() => { prevFrame(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }} className="w-10 h-10 flex items-center justify-center text-foreground/60 hover:text-accent disabled:opacity-20 rounded-xl transition-all"><ChevronLeft size={20} /></button>
            <div className="px-4 min-w-[100px] text-center"><span className="text-[10px] font-black text-accent block uppercase tracking-tighter mb-0.5">{frames[currentIndex]?.frameTitle || `Page ${currentIndex + 1}`}</span><span className="text-xs font-mono font-bold tabular-nums">{currentIndex + 1} / {frames.length}</span></div>
            <button disabled={currentIndex === frames.length - 1} onClick={() => { nextFrame(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }} className="w-10 h-10 flex items-center justify-center text-foreground/60 hover:text-accent disabled:opacity-20 rounded-xl transition-all"><ChevronRight size={20} /></button>
          </div>
        ) : (
          <>
            <div className={cn("transition-all duration-500 rounded-full", isCorner ? "opacity-100 scale-100 rotate-0" : "opacity-0 scale-50 -rotate-45 pointer-events-none absolute inset-0")}>
              <div onWheel={handleWheelRotate} className="relative w-[360px] h-[360px] flex items-center justify-center group rounded-full">
                <div className="absolute inset-0 rounded-full shadow-[0_32px_64px_rgba(0,0,0,0.6)] border-[12px] border-border/40 bg-muted/80 backdrop-blur-3xl ring-1 ring-white/10">
                  <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/20 pointer-events-none rounded-full" />
                </div>
                <div className="relative w-full h-full transition-transform duration-1000" style={{ transform: `rotate(${rotation}deg)` }}>
                  {filteredTools.map((t, i) => {
                    const angle = (i / filteredTools.length) * 360, radius = 130
                    const tx = Math.cos((angle * Math.PI) / 180) * radius, ty = Math.sin((angle * Math.PI) / 180) * radius
                    return (
                      <button key={t.tool} onClick={() => handleClick(t.tool)} className={cn("absolute w-14 h-14 rounded-full flex flex-col items-center justify-center shadow-xl border transition-all duration-500 hover:scale-110 active:scale-90", currentTool === t.tool ? "tool-active-glow scale-125 z-20" : "text-foreground bg-background/80 border-border backdrop-blur-xl z-10")} style={{ left: `calc(50% + ${tx}px)`, top: `calc(50% + ${ty}px)`, transform: `translate(-50%, -50%) rotate(${-rotation - angle - hudRotation}deg)`, transitionDelay: `${i * 10}ms` }}>
                        <div className={cn("transition-transform duration-300", currentTool === t.tool && "scale-110")}>{t.icon}</div>
                        <span className={cn("text-[7px] font-black uppercase tracking-tighter mt-1", currentTool === t.tool ? "text-accent-foreground/60" : "text-foreground dark:opacity-40")}>{t.label}</span>
                      </button>
                    )
                  })}
                </div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 scale-[1.6] z-[60]">
                  <div className="relative group/hub rounded-full">
                    <div className="p-1 rounded-full bg-background/40 backdrop-blur-md border border-white/10 shadow-inner">
                      <ColorWheel orientation={getSafeOrientation()} />
                    </div>
                    <button onClick={() => { toggleSettings(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }} className="absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-foreground/40 hover:text-accent shadow-2xl border border-accent/20 transition-all opacity-0 group-hover/hub:opacity-100 scale-110 bg-background z-40"><SlidersHorizontal size={10} /></button>
                    <button onClick={() => { pickColor(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }} className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-foreground/40 hover:text-accent shadow-2xl border border-accent/20 transition-all opacity-0 group-hover/hub:opacity-100 scale-110 bg-background z-40"><Pipette size={10} /></button>
                    <button onClick={() => { toggleRuler(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }} className={cn("absolute -bottom-1 -left-1 w-6 h-6 rounded-full flex items-center justify-center shadow-2xl border border-accent/20 transition-all opacity-0 group-hover/hub:opacity-100 scale-110 bg-background z-40", showRuler ? "text-accent bg-accent/10" : "text-foreground/40 hover:text-accent")}><Ruler size={10} /></button>
                    <button onClick={() => { fileInputRef.current?.click(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }} className="absolute -top-1 -left-1 w-6 h-6 rounded-full flex items-center justify-center text-foreground/40 hover:text-accent shadow-2xl border border-accent/20 transition-all opacity-0 group-hover/hub:opacity-100 scale-110 bg-background z-40" title="Import Image/Doc"><Upload size={10} /></button>
                  </div>
                </div>
              </div>
            </div>
            <div className={cn("transition-all duration-500 rounded-full", !isCorner ? "opacity-100 scale-100" : "opacity-0 scale-90 pointer-events-none absolute inset-0")}>
              <div className={cn("p-2 shadow-2xl flex items-center gap-1.5 bg-muted/80 backdrop-blur-2xl border border-border", isVertical ? "flex-col w-16 py-4" : "flex-row px-4", "rounded-full")}>
                <div className="px-1.5 py-2 text-foreground/40 cursor-grab active:text-accent hover:text-foreground/70 transition-all hover:scale-110"><GripVertical size={18} /></div>
                <div className={cn("px-1 border-r border-border mr-1", isVertical && "border-r-0 border-b pb-2 mb-2 mr-0")}><ColorWheel orientation={getSafeOrientation()} /></div>
                <div className={cn("flex gap-1.5", isVertical ? "flex-col" : "flex-row")}>
                  <div className={cn("flex gap-1.5", isVertical ? "flex-col" : "flex-row")}>
                    {actionTools.map((t) => (
                      <button
                        key={t.tool}
                        onClick={() => handleClick(t.tool)}
                        className={cn("w-11 h-11 flex items-center justify-center rounded-full btn-pro transition-all", currentTool === t.tool ? "bg-accent text-accent-foreground shadow-lg shadow-accent/40" : "text-foreground hover:bg-foreground/5")}
                        data-testid={`tool-${t.tool}`}
                      >
                        {t.icon}
                      </button>
                    ))}
                  </div>
                  {(actionTools.length > 0 && objectTools.length > 0) && (
                    <div className={cn("w-px h-6 bg-border mx-1 self-center", isVertical && "w-6 h-px my-1 mx-0")} />
                  )}
                  <div className={cn("flex gap-1.5", isVertical ? "flex-col" : "flex-row")}>
                    {objectTools.map((t) => (
                      <button
                        key={t.tool}
                        onClick={() => handleClick(t.tool)}
                        className={cn("w-11 h-11 flex items-center justify-center rounded-full btn-pro transition-all", currentTool === t.tool ? "bg-accent text-accent-foreground shadow-lg shadow-accent/40" : "text-foreground hover:bg-foreground/5")}
                        data-testid={`tool-${t.tool}`}
                      >
                        {t.icon}
                      </button>
                    ))}
                  </div>
                  <div className={cn("w-px h-6 bg-border mx-1 self-center", isVertical && "w-6 h-px my-1 mx-0")} />
                  <div className={cn("flex gap-1.5", isVertical ? "flex-col" : "flex-row")}>
                    <button
                      onClick={() => { fileInputRef.current?.click(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }}
                      className="w-11 h-11 flex items-center justify-center rounded-full btn-pro text-foreground hover:text-accent transition-all"
                      title="Import Image/Doc"
                    >
                      <Upload size={18} />
                    </button>
                    <button
                      onClick={() => { pickColor(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }}
                      className="w-11 h-11 flex items-center justify-center rounded-full btn-pro text-foreground hover:text-foreground transition-all"
                    >
                      <Pipette size={18} />
                    </button>
                    <button
                      onClick={() => { toggleRuler(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }}
                      className={cn("w-11 h-11 flex items-center justify-center rounded-full btn-pro transition-all", showRuler ? "bg-accent text-accent-foreground shadow-lg shadow-accent/40" : "text-foreground hover:text-foreground")}
                    >
                      <Ruler size={18} />
                    </button>
                    <button
                      onClick={() => { toggleSettings(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }}
                      className={cn("w-11 h-11 flex items-center justify-center rounded-full btn-pro", showSettings ? "bg-accent text-accent-foreground shadow-lg shadow-accent/40" : "text-foreground")}
                    >
                      <SlidersHorizontal size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
        {showSettings && (
          <div onPointerDown={startDraggingSettings} className={cn("absolute z-[1200] pointer-events-auto select-none touch-none", !isDraggingSettings && "transition-all duration-500 cubic-bezier(0.19, 1, 0.22, 1)", isDraggingSettings ? "cursor-grabbing scale-95 opacity-90" : "cursor-grab")} style={{ left: settingsPos.x, top: settingsPos.y, transform: 'translate(-50%, -50%)' }}>
            <div className="pro-panel p-6 rounded-[42px] w-[280px] flex flex-col gap-4 border-white/10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] bg-background/95 backdrop-blur-3xl relative group/settings overflow-hidden">
              <div className="flex items-center justify-between px-2">
                <span className="text-[10px] font-black text-foreground/20 uppercase tracking-[0.3em]">Style Presets</span>
                <button onClick={() => setShowSettings(false)} className="w-7 h-7 rounded-full bg-foreground/5 flex items-center justify-center text-foreground/40 hover:text-foreground transition-all"><X size={14} /></button>
              </div>
              <div className="grid grid-cols-2 gap-2 animate-in fade-in zoom-in-95 duration-300">
                {stylePresets.map((preset, i) => {
                  const active = isPresetActive(preset)
                  return (
                    <button
                      key={i}
                      onClick={() => { setColor(preset.color); setStrokeWidth(preset.width); setOpacity(preset.opacity); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-2xl transition-all border group/preset relative",
                        active
                          ? "bg-indigo-500/10 border-indigo-500/40 shadow-[0_0_15px_rgba(129,140,248,0.2)]"
                          : "bg-foreground/5 border-transparent hover:bg-indigo-500/5 hover:border-indigo-500/20"
                      )}
                    >
                      <div className="w-10 h-10 rounded-xl bg-background/50 shadow-inner flex items-center justify-center overflow-hidden border border-foreground/5">
                        <svg width="32" height="32" viewBox="0 0 32 32" className="overflow-visible">
                          <path d="M 6 22 C 10 10, 22 22, 26 10" fill="none" stroke={preset.color} strokeWidth={Math.max(1.5, preset.width / 2)} strokeLinecap="round" opacity={preset.opacity} className="drop-shadow-sm" />
                        </svg>
                      </div>
                      <div className="flex flex-col items-start">
                        <span className={cn("text-[9px] font-black uppercase tracking-tighter", active ? "text-indigo-500" : "text-foreground dark:text-foreground/40")}>{preset.label}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] font-mono font-bold text-foreground dark:text-foreground/60">{preset.width}px</span>
                          <div className="w-1 h-1 rounded-full bg-foreground/10" />
                          <span className="text-[10px] font-mono font-bold text-foreground dark:text-foreground/60">{Math.round(preset.opacity * 100)}%</span>
                        </div>
                      </div>
                      {active && (
                        <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-indigo-500 flex items-center justify-center shadow-lg animate-in zoom-in-50 duration-300">
                          <Check size={10} className="text-white stroke-[4]" />
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Eraser Style Picker */}
              <div className="mt-4 border-t border-foreground/10 pt-4">
                <span className="text-[10px] font-black text-foreground/20 uppercase tracking-[0.3em] px-2 mb-2 block">Eraser Style</span>
                <div className="grid grid-cols-3 gap-1">
                  {(["stroke", "point", "precision", "area", "hardMask", "softMask"] as const).map((style) => (
                    <button
                      key={style}
                      onClick={() => setEraserStyle(style)}
                      className={cn(
                        "p-2 rounded-xl text-[8px] font-bold uppercase transition-all",
                        eraserStyle === style
                          ? "bg-indigo-500/20 text-indigo-500 border border-indigo-500/40"
                          : "bg-foreground/5 text-foreground/60 hover:bg-indigo-500/10"
                      )}
                    >
                      {style === "hardMask" ? "Hard" : style === "softMask" ? "Soft" : style}
                    </button>
                  ))}
                </div>
              </div>

              {/* Brush Style Picker */}
              <div className="mt-4 border-t border-foreground/10 pt-4">
                <span className="text-[10px] font-black text-foreground/20 uppercase tracking-[0.3em] px-2 mb-2 block">Brush Style</span>
                <div className="grid grid-cols-2 gap-2">
                  {(["solid", "textured", "airbrush", "calligraphy"] as const).map((style) => (
                    <button
                      key={style}
                      onClick={() => { setBrushStyle(style); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }}
                      className={cn(
                        "h-12 rounded-xl flex items-center justify-center transition-all border group/brush overflow-hidden relative",
                        brushStyle === style
                          ? "bg-indigo-500/10 border-indigo-500/40 shadow-[0_0_15px_rgba(129,140,248,0.2)]"
                          : "bg-foreground/5 border-transparent hover:bg-indigo-500/5 hover:border-indigo-500/20"
                      )}
                      title={style.charAt(0).toUpperCase() + style.slice(1)}
                    >
                      <div className="absolute inset-0 flex items-center justify-center opacity-80 group-hover/brush:opacity-100 transition-opacity">
                        {style === "solid" && (
                          <svg width="40" height="10" viewBox="0 0 40 10" className="overflow-visible">
                            <path d="M 0 5 Q 20 0 40 5" stroke={brushStyle === style ? "#6366f1" : "currentColor"} strokeWidth="3" fill="none" strokeLinecap="round" />
                          </svg>
                        )}
                        {style === "textured" && (
                          <svg width="40" height="10" viewBox="0 0 40 10" className="overflow-visible">
                            <path d="M 0 5 Q 20 10 40 5" stroke={brushStyle === style ? "#6366f1" : "currentColor"} strokeWidth="3" fill="none" strokeLinecap="round" strokeDasharray="1 3" />
                            <path d="M 2 5 Q 22 0 42 5" stroke={brushStyle === style ? "#6366f1" : "currentColor"} strokeWidth="2" fill="none" strokeLinecap="round" strokeDasharray="2 4" opacity="0.6" />
                          </svg>
                        )}
                        {style === "airbrush" && (
                          <div className={cn("w-10 h-2 rounded-full blur-[2px]", brushStyle === style ? "bg-indigo-500" : "bg-foreground/60")} />
                        )}
                        {style === "calligraphy" && (
                          <svg width="40" height="10" viewBox="0 0 40 10" className="overflow-visible">
                            <path d="M 0 8 C 10 0, 30 10, 40 2" stroke={brushStyle === style ? "#6366f1" : "currentColor"} strokeWidth="4" fill="none" style={{ transform: "skewX(-20deg)" }} />
                          </svg>
                        )}
                      </div>
                      {brushStyle === style && <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-indigo-500 shadow-lg" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}