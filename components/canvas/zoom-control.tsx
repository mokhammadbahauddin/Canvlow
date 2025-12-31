"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useCanvasMath } from "@/hooks/use-canvas-math"
import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import { Plus, Minus, Maximize, Scan, RotateCw, Smartphone } from "lucide-react"

import { useShallow } from "zustand/react/shallow"

export function ZoomControl() {
  const { scale, paths, panX, panY, canvasRotation, zenMode, hudRotation } = useCanvasStore(useShallow((s: any) => ({
    scale: s.scale,
    paths: s.paths,
    panX: s.panX,
    panY: s.panY,
    canvasRotation: s.canvasRotation,
    zenMode: s.zenMode,
    hudRotation: s.hudRotation
  })))
  const { setScale, setPan, setCanvasRotation, setHudRotation } = useCanvasStore()
  const { getCanvasCenter } = useCanvasMath()
  const [mounted, setMounted] = useState(false)
  const [isRotating, setIsRotating] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleZoomIn = () => {
    const newScale = Math.min(scale * 1.2, 20)
    const center = getCanvasCenter("canvas")
    const dScale = newScale - scale

    // Use unified center for zoom
    setScale(newScale)
    setPan(panX - (center.x - panX) / scale * dScale, panY - (center.y - panY) / scale * dScale)
  }

  const handleZoomOut = () => {
    const newScale = Math.max(scale * 0.8, 0.05)
    const center = getCanvasCenter("canvas")
    const dScale = newScale - scale

    setScale(newScale)
    setPan(panX - (center.x - panX) / scale * dScale, panY - (center.y - panY) / scale * dScale)
  }

  const handleReset = () => {
    const center = getCanvasCenter("canvas")
    if (paths.length === 0) {
      setScale(1)
      setPan(center.x, center.y)
      return
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    paths.forEach((p: any) => {
      p.points.forEach((pt: any) => {
        minX = Math.min(minX, pt.x); minY = Math.min(minY, pt.y)
        maxX = Math.max(maxX, pt.x); maxY = Math.max(maxY, pt.y)
      })
      if (p.width) {
        maxX = Math.max(maxX, p.points[0].x + p.width)
        maxY = Math.max(maxY, p.points[0].y + (p.height || 0))
      }
    })
    const padding = 100
    const contentW = maxX - minX + padding * 2
    const contentH = maxY - minY + padding * 2

    // Account for split-view dimensions
    const viewportWidth = window.innerWidth * (useCanvasStore.getState().isSplitView ? (1 - useCanvasStore.getState().splitRatio) : 1)
    const viewportHeight = window.innerHeight

    const fitScale = Math.min(viewportWidth / contentW, viewportHeight / contentH, 1)
    setScale(fitScale)
    setPan(center.x - ((minX + maxX) / 2 * fitScale), center.y - ((minY + maxY) / 2 * fitScale))
  }

  const handleRotateStart = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    setIsRotating(true)
    const startY = e.clientY
    const startRot = canvasRotation
    const onMove = (m: MouseEvent) => {
      setCanvasRotation(Math.round(startRot + (m.clientY - startY)))
    }
    const onUp = () => {
      setIsRotating(false)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  if (!mounted) return null

  // HUD ADAPTIVITY: varying position based on rotation
  const getPositionClasses = () => {
    switch (hudRotation) {
      case 90: return "bottom-6 left-1/2 -translate-x-1/2 flex-row"
      case 180: return "left-6 top-1/2 -translate-y-1/2 flex-col"
      case 270: return "top-6 left-1/2 -translate-x-1/2 flex-row"
      case 0:
      default: return "right-6 top-1/2 -translate-y-1/2 flex-col"
    }
  }

  return (
    <div
      className={cn(
        "fixed z-[60] flex items-center gap-2 pointer-events-auto transition-all duration-500",
        getPositionClasses(),
        zenMode && "zen-ui group-hover/hud-hover:opacity-100 group-hover/hud-hover:filter-none group-hover/hud-hover:scale-100"
      )}
      style={{
        transform: `rotate(${hudRotation}deg) ${hudRotation === 90 || hudRotation === 270 ? 'translate(0, 0)' : 'translate(0, 0)'}` // Transform handled by classes mostly, but rotation needed
      }}
      onPointerDown={(e) => e.stopPropagation()}
      data-ui="true"
      data-tour="zoom-control"
    >
      <div className={cn(
        "pro-panel p-2 flex items-center gap-1.5 shadow-2xl bg-background/80 backdrop-blur-md border-border rounded-full py-4 min-w-12",
        (hudRotation === 90 || hudRotation === 270) ? "flex-row px-4 min-h-12" : "flex-col"
      )}>

        {/* ROTATION DIAL */}
        <div className="relative flex items-center justify-center w-10 h-10 group">
          <button
            onMouseDown={handleRotateStart}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { if (!isRotating) setCanvasRotation(0) }}
            className="w-10 h-10 rounded-full border border-accent/20 flex items-center justify-center text-accent hover:bg-accent/10 transition-all shadow-inner"
            style={{ transform: `rotate(${canvasRotation}deg)` }}
            title="Drag to Rotate Canvas, Click to Reset"
          >
            <RotateCw size={18} />
          </button>
          {canvasRotation !== 0 && (
            <div className="absolute right-14 bg-background/95 border border-border text-foreground text-[10px] font-black px-2.5 py-1 rounded-full shadow-2xl opacity-0 group-hover:opacity-100 transition-all whitespace-nowrap pointer-events-none translate-x-2 group-hover:translate-x-0">
              {Math.round(canvasRotation)}°
            </div>
          )}
        </div>

        <div className={cn("bg-border", (hudRotation === 90 || hudRotation === 270) ? "h-6 w-px mx-1" : "w-6 h-px my-1")} />

        {/* ZOOM CONTROLS */}
        <button
          onClick={handleZoomIn}
          onPointerDown={(e) => e.stopPropagation()}
          className="w-10 h-10 rounded-full flex items-center justify-center btn-pro text-foreground/60 hover:text-foreground hover:bg-foreground/5 transition-all"
          title="Zoom In"
        >
          <Plus size={20} />
        </button>

        <div className="h-8 flex items-center justify-center">
          <span className="text-xs font-mono font-black text-accent bg-accent/10 px-2.5 py-1 rounded-full border border-accent/20 tabular-nums shadow-sm">
            {Math.round(scale * 100)}%
          </span>
        </div>

        <button
          onClick={handleZoomOut}
          onPointerDown={(e) => e.stopPropagation()}
          className="w-10 h-10 rounded-full flex items-center justify-center btn-pro text-foreground/60 hover:text-foreground hover:bg-foreground/5 transition-all"
          title="Zoom Out"
        >
          <Minus size={20} />
        </button>

        <div className={cn("bg-border", (hudRotation === 90 || hudRotation === 270) ? "h-6 w-px mx-1" : "w-6 h-px my-1")} />

        {/* HUD ROTATION */}
        <button
          onClick={() => setHudRotation((hudRotation + 90) % 360)}
          onPointerDown={(e) => e.stopPropagation()}
          className="w-10 h-10 rounded-full flex items-center justify-center btn-pro text-foreground/60 hover:text-foreground hover:bg-foreground/5 transition-all"
          title={`Rotate HUD (Current: ${hudRotation}°)`}
        >
          <Smartphone size={20} style={{ transform: `rotate(${hudRotation + 90}deg)`, transition: 'transform 0.3s' }} />
        </button>

        <div className={cn("bg-border", (hudRotation === 90 || hudRotation === 270) ? "h-6 w-px mx-1" : "w-6 h-px my-1")} />

        {/* RESET/FIT VIEW */}
        <button
          onClick={handleReset}
          onPointerDown={(e) => e.stopPropagation()}
          className="w-10 h-10 rounded-full flex items-center justify-center btn-pro text-foreground/60 hover:text-accent hover:bg-accent/5 transition-all"
          title="Fit to Screen"
        >
          {paths.length > 0 ? <Scan size={20} /> : <Maximize size={20} />}
        </button>
      </div>
    </div>
  )
}
