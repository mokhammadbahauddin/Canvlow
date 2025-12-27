"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useEffect, useRef, useState, useCallback } from "react"
import { Navigation2, Map as MapIcon, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

export function Minimap() {
  const { paths, currentPath, panX, panY, scale, setPan } = useCanvasStore()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [mapInfo, setMapInfo] = useState({ mapScale: 1, minX: 0, minY: 0 })

  const updateMinimap = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d")
    if (!ctx || !canvasRef.current || isCollapsed) return

    const canvas = canvasRef.current
    const allPaths = currentPath ? [...paths, currentPath] : paths

    // 1. Clear Background
    ctx.fillStyle = "#09090b"
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // 2. Determine Content Bounds (Dynamic Fit)
    let minX = -1000, minY = -1000, maxX = 1000, maxY = 1000
    
    if (allPaths.length > 0) {
      let contentMinX = Infinity, contentMinY = Infinity, contentMaxX = -Infinity, contentMaxY = -Infinity
      allPaths.forEach(p => {
        p.points.forEach(pt => {
          contentMinX = Math.min(contentMinX, pt.x)
          contentMinY = Math.min(contentMinY, pt.y)
          contentMaxX = Math.max(contentMaxX, pt.x)
          contentMaxY = Math.max(contentMaxY, pt.y)
        })
      })
      // Set bounds with padding
      minX = contentMinX - 500
      minY = contentMinY - 500
      maxX = contentMaxX + 500
      maxY = contentMaxY + 500
    }

    const worldWidth = maxX - minX
    const worldHeight = maxY - minY
    const mapScale = Math.min(canvas.width / (worldWidth || 1), canvas.height / (worldHeight || 1))
    
    setMapInfo({ mapScale, minX, minY })

    ctx.save()
    ctx.scale(mapScale, mapScale)
    ctx.translate(-minX, -minY)

    // 3. Draw Objects with "BOOSTED" Visibility
    allPaths.forEach((path) => {
      if (path.points.length === 0) return
      
      ctx.strokeStyle = path.color
      // MAGIC: Force lines to be at least 5px wide in the miniature view
      ctx.lineWidth = Math.max(path.strokeWidth, 5 / mapScale) 
      ctx.globalAlpha = 1 
      ctx.lineCap = "round"
      ctx.lineJoin = "round"

      if (path.type === "path" || path.type === "line" || path.type === "arrow") {
        ctx.beginPath()
        path.points.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.y)
          else ctx.lineTo(pt.x, pt.y)
        })
        ctx.stroke()
        
        if (path.type === "arrow") {
          const [s, e] = [path.points[0], path.points[path.points.length-1]]
          const angle = Math.atan2(e.y - s.y, e.x - s.x)
          ctx.beginPath()
          ctx.moveTo(e.x, e.y)
          ctx.lineTo(e.x - 20 * Math.cos(angle - 0.5), e.y - 20 * Math.sin(angle - 0.5))
          ctx.moveTo(e.x, e.y)
          ctx.lineTo(e.x - 20 * Math.cos(angle + 0.5), e.y - 20 * Math.sin(angle + 0.5))
          ctx.stroke()
        }
      } else {
        const [s, e] = path.points
        const x = Math.min(s.x, e?.x ?? s.x), y = Math.min(s.y, e?.y ?? s.y)
        const w = path.width || Math.abs((e?.x ?? s.x) - s.x) || 100
        const h = path.height || Math.abs((e?.y ?? s.y) - s.y) || 100
        
        ctx.fillStyle = path.color
        ctx.globalAlpha = 0.6
        ctx.fillRect(x, y, w, h)
        ctx.globalAlpha = 1
        ctx.strokeRect(x, y, w, h)
      }
    })

    // 4. Draw Viewport Lens
    const viewX = -panX / scale
    const viewY = -panY / scale
    const viewW = window.innerWidth / scale
    const viewH = window.innerHeight / scale

    ctx.fillStyle = "rgba(59, 130, 246, 0.15)"
    ctx.strokeStyle = "#3b82f6"
    ctx.lineWidth = 2 / mapScale
    ctx.fillRect(viewX, viewY, viewW, viewH)
    ctx.strokeRect(viewX, viewY, viewW, viewH)
    
    ctx.restore()
  }, [paths, currentPath, panX, panY, scale, isCollapsed])

  useEffect(() => {
    const frame = requestAnimationFrame(updateMinimap)
    return () => cancelAnimationFrame(frame)
  }, [updateMinimap])

  const handleInteract = (e: React.MouseEvent | React.TouchEvent) => {
    if (!canvasRef.current || isCollapsed) return
    const rect = canvasRef.current.getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY
    
    const localX = clientX - rect.left
    const localY = clientY - rect.top

    const worldX = localX / mapInfo.mapScale + mapInfo.minX
    const worldY = localY / mapInfo.mapScale + mapInfo.minY

    setPan(window.innerWidth / 2 - worldX * scale, window.innerHeight / 2 - worldY * scale)
  }

  if (isCollapsed) {
    return (
      <button 
        onClick={() => setIsCollapsed(false)}
        className="absolute bottom-24 right-6 w-12 h-12 rounded-full glass-panel flex items-center justify-center text-zinc-400 hover:text-white shadow-2xl transition-all z-50 btn-tactile border border-white/10"
      >
        <MapIcon size={20} />
      </button>
    )
  }

  return (
    <div className="flex items-end gap-2 group" data-ui="true">
      <div className={cn(
        "glass-panel rounded-[20px] p-1 shadow-2xl border border-white/5 bg-black/40 backdrop-blur-3xl overflow-hidden transition-all duration-300",
        isCollapsed ? "w-10 h-10 rounded-full" : "w-[160px] h-[110px]"
      )}>
        {isCollapsed ? (
          <button 
            onClick={() => setIsCollapsed(false)}
            className="w-full h-full flex items-center justify-center text-zinc-500 hover:text-white transition-colors"
          >
            <MapIcon size={18} />
          </button>
        ) : (
          <div className="relative w-full h-full group/map">
            <canvas
              ref={canvasRef}
              width={152}
              height={102}
              onMouseDown={handleInteract}
              onMouseMove={(e) => e.buttons === 1 && handleInteract(e)}
              className="rounded-[14px] block cursor-crosshair"
            />
            <button 
              onClick={() => setIsCollapsed(true)}
              className="absolute top-1.5 right-1.5 w-5 h-5 rounded-md bg-black/50 text-white flex items-center justify-center opacity-0 group-hover/map:opacity-100 transition-opacity hover:bg-black"
            >
              <ChevronDown size={12} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}