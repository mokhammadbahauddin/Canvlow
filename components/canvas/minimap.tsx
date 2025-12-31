import { useCanvasStore } from "@/lib/store/canvas-store"
import { useCanvasMath } from "@/hooks/use-canvas-math"
import { useEffect, useRef, useState, useMemo, useCallback } from "react"
import { Map, Minimize2, Maximize2 } from "lucide-react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"

import { useShallow } from "zustand/react/shallow"

export function Minimap() {
  const { paths, currentPath, panX, panY, scale, dockZone, isSplitView, isDocumentMode, splitRatio, hudRotation } = useCanvasStore(useShallow((s: any) => ({
    paths: s.paths,
    currentPath: s.currentPath,
    panX: s.panX,
    panY: s.panY,
    scale: s.scale,
    dockZone: s.dockZone,
    isSplitView: s.isSplitView,
    isDocumentMode: s.isDocumentMode,
    splitRatio: s.splitRatio,
    hudRotation: s.hudRotation
  })))
  const { setPan } = useCanvasStore()
  const { screenToWorld, getCanvasCenter } = useCanvasMath()
  const { resolvedTheme } = useTheme()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isOpen, setIsOpen] = useState(true)
  const [isDraggingViewport, setIsDraggingViewport] = useState(false)
  const [mapMetrics, setMapMetrics] = useState({ scale: 0.1, offsetX: 0, offsetY: 0, bounds: { x: 0, y: 0, w: 1, h: 1 } })

  const isDark = resolvedTheme === "dark"

  // 1. Calculate World Bounds & Metrics
  useEffect(() => {
    if (!isOpen || !canvasRef.current) return

    const allPaths = currentPath ? [...paths, currentPath] : paths
    if (allPaths.length === 0) return

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity

    allPaths.forEach((p: any) => {
      const [s] = p.points
      const e = p.points[p.points.length - 1]
      const w = p.width || 0
      const h = p.height || 0

      const px = [s.x, s.x + w, e?.x || s.x]
      const py = [s.y, s.y + h, e?.y || s.y]

      minX = Math.min(minX, ...px)
      minY = Math.min(minY, ...py)
      maxX = Math.max(maxX, ...px)
      maxY = Math.max(maxY, ...py)
    })

    const padding = 2000
    minX -= padding
    minY -= padding
    maxX += padding
    maxY += padding

    const worldW = maxX - minX
    const worldH = maxY - minY
    const canvasW = canvasRef.current.width
    const canvasH = canvasRef.current.height

    const fitScale = Math.min(canvasW / worldW, canvasH / worldH)

    setMapMetrics({
      scale: fitScale,
      offsetX: minX,
      offsetY: minY,
      bounds: { x: minX, y: minY, w: worldW, h: worldH }
    })

  }, [paths, currentPath, isOpen])

  // 2. Render Loop (Canvas)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !isOpen) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // THEME AWARE BACKGROUND
    ctx.fillStyle = isDark ? "rgba(20, 20, 23, 0.4)" : "rgba(241, 245, 249, 0.6)"
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const { scale: ms, offsetX, offsetY } = mapMetrics

    ctx.save()
    const allPaths = currentPath ? [...paths, currentPath] : paths

    allPaths.forEach((p: any) => {
      ctx.beginPath()
      // THEME AWARE CONTENT COLOR
      const color = p.color === "currentColor"
        ? (isDark ? "#a1a1aa" : "#475569")
        : p.color

      ctx.strokeStyle = color
      ctx.fillStyle = color
      ctx.lineWidth = Math.max(p.strokeWidth * ms, 1.5)
      ctx.globalAlpha = isDark ? 0.8 : 0.6

      const [start] = p.points
      const mapStart = { x: (start.x - offsetX) * ms, y: (start.y - offsetY) * ms }

      if (["rectangle", "circle", "frame", "sticky", "image"].includes(p.type)) {
        const w = (p.width || 100) * ms
        const h = (p.height || 100) * ms
        ctx.fillRect(mapStart.x, mapStart.y, w, h)
      } else {
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        const step = Math.ceil(p.points.length / 20)
        ctx.moveTo(mapStart.x, mapStart.y)
        for (let i = step; i < p.points.length; i += step) {
          const pt = p.points[i]
          ctx.lineTo((pt.x - offsetX) * ms, (pt.y - offsetY) * ms)
        }
        const end = p.points[p.points.length - 1]
        if (end) ctx.lineTo((end.x - offsetX) * ms, (end.y - offsetY) * ms)
        ctx.stroke()
      }
    })
    ctx.restore()

    // DRAW VIEWPORT (Camera) - Advanced Polygon Logic
    const splitOffset = (isSplitView && isDocumentMode) ? window.innerWidth * splitRatio : 0
    const activeWidth = window.innerWidth - splitOffset

    const corners = [
      { x: splitOffset, y: 0 },
      { x: window.innerWidth, y: 0 },
      { x: window.innerWidth, y: window.innerHeight },
      { x: splitOffset, y: window.innerHeight }
    ].map(p => screenToWorld(p))

    ctx.beginPath()
    corners.forEach((p, i) => {
      const mx = (p.x - offsetX) * ms
      const my = (p.y - offsetY) * ms
      if (i === 0) ctx.moveTo(mx, my)
      else ctx.lineTo(mx, my)
    })
    ctx.closePath()

    // THEME AWARE VIEWPORT
    ctx.fillStyle = isDark ? "rgba(129, 140, 248, 0.15)" : "rgba(99, 102, 241, 0.1)"
    ctx.fill()

    ctx.strokeStyle = isDark ? "#818cf8" : "#6366f1"
    ctx.lineWidth = 2
    ctx.stroke()

  }, [paths, currentPath, mapMetrics, panX, panY, scale, isOpen, isDark, isSplitView, isDocumentMode, splitRatio, screenToWorld])

  // 3. Interaction Logic
  const handlePointerDown = (e: React.PointerEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    // Simple approach: jumping is always safe
    jumpTo(x, y)
    setIsDraggingViewport(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const jumpTo = (mapX: number, mapY: number) => {
    const { scale: ms, offsetX, offsetY } = mapMetrics
    const worldX = (mapX / ms) + offsetX
    const worldY = (mapY / ms) + offsetY

    // We want worldX, worldY to be in the CENTER of the screen
    const center = getCanvasCenter("canvas")

    // Using simple Pan update, but needs to account for rotation?
    // Actually, setPan in store sets the PAN variable which is center-relative.
    // So panX = center - worldX * scale should be correct for non-rotated case.
    // For rotated case, it's more complex, but standard "jump" usually resets or centers.
    // Let's use the simplest logic that works with the new store structure.

    setPan(
      center.x - worldX * scale,
      center.y - worldY * scale
    )
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.buttons !== 1) return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    jumpTo(x, y)
  }

  // HUD ROTATION ADAPTIVITY
  const getPositionClasses = () => {
    // Dock avoidance logic combined with rotation
    // Default bias: Bottom-Right of the USER view
    switch (hudRotation) {
      case 90: return "top-6 right-6 items-end" // User BR is Screen TR
      case 180: return "top-6 left-6 items-start" // User BR is Screen TL
      case 270: return "bottom-6 left-6 items-start" // User BR is Screen BL
      case 0:
      default: return "bottom-6 right-6 items-end" // User BR is Screen BR
    }
  }

  return (
    <div
      className={cn(
        "fixed z-[60] flex flex-col gap-2 transition-all duration-1000 cubic-bezier(0.19, 1, 0.22, 1)",
        getPositionClasses(),
        useCanvasStore.getState().zenMode && "zen-ui group-hover/hud-hover:opacity-100 group-hover/hud-hover:filter-none group-hover/hud-hover:scale-100"
      )}
      style={{
        transform: `rotate(${hudRotation}deg)`
      }}
      onPointerDown={(e) => e.stopPropagation()}
      data-ui="true"
    >
      {isOpen ? (
        <div className="group relative">
          {/* Glass Container */}
          <div className="w-[200px] h-[140px] bg-background/60 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl overflow-hidden transition-all duration-300 hover:border-indigo-500/30">
            <canvas
              ref={canvasRef}
              width={200}
              height={140}
              className="w-full h-full cursor-crosshair touch-none"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={() => setIsDraggingViewport(false)}
            />
          </div>

          {/* Collapse Button (Hover only) */}
          <button
            onClick={() => setIsOpen(false)}
            className={cn(
              "absolute top-2 p-1.5 bg-background/80 hover:bg-foreground/10 text-foreground/50 hover:text-foreground rounded-lg opacity-0 group-hover:opacity-100 transition-all scale-90 group-hover:scale-100",
              dockZone === "corner-br" ? "left-2" : "right-2"
            )}
          >
            <Minimize2 size={14} />
          </button>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="w-12 h-12 rounded-2xl bg-background/60 backdrop-blur-xl border border-border/50 shadow-xl flex items-center justify-center text-foreground/60 hover:text-indigo-500 hover:border-indigo-500/30 transition-all hover:scale-110 active:scale-95"
        >
          <Map size={20} />
        </button>
      )}
    </div>
  )
}