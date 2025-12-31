"use client"

import { useCanvasStore, Path, Layer } from "@/lib/store/canvas-store"
import { Eye, EyeOff, Lock, Unlock, Plus, Trash2, X, Layers as LayersIcon, LayoutTemplate, MapPin } from "lucide-react"
import { cn } from "@/lib/utils"
import { useState, useEffect, useMemo } from "react"
import { Slider } from "@/components/ui/slider"

interface LayersPanelProps {
  onClose?: () => void
}

function PageThumbnail({ frame }: { frame: any }) {
  return (
    <div className="w-10 h-8 rounded bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
      <LayoutTemplate size={14} className="text-indigo-500" />
    </div>
  )
}

function LayerThumbnail({ pathIds }: { pathIds: string[] }) {
  const paths = useCanvasStore(s => s.paths)
  const layerPaths = paths.filter((p: Path) => pathIds.includes(p.id))

  if (layerPaths.length === 0) return (
    <div className="w-10 h-8 rounded bg-foreground/5 border border-border flex items-center justify-center">
      <div className="w-4 h-0.5 bg-foreground/10 rounded-full" />
    </div>
  )

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  layerPaths.forEach((p: Path) => p.points.forEach((pt: { x: number; y: number }) => {
    minX = Math.min(minX, pt.x); minY = Math.min(minY, pt.y)
    maxX = Math.max(maxX, pt.x); maxY = Math.max(maxY, pt.y)
  }))

  const padding = 10
  const width = maxX - minX + padding * 2
  const height = maxY - minY + padding * 2
  const viewBox = `${minX - padding} ${minY - padding} ${width} ${height}`

  return (
    <div className="w-10 h-8 rounded bg-background/50 border border-border overflow-hidden flex-shrink-0 flex items-center justify-center group-hover:bg-background transition-colors">
      <svg viewBox={viewBox} className="w-full h-full p-0.5 drop-shadow-sm">
        {layerPaths.map((path: Path) => {
          const strokeColor = path.color === "currentColor" ? "var(--foreground)" : path.color
          if (path.type === "path") {
            const d = path.points.reduce((acc: string, pt: any, i: number) => i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`, "")
            return <path key={path.id} d={d} stroke={strokeColor} strokeWidth={Math.max(4, path.strokeWidth)} fill="none" strokeLinecap="round" />
          }
          if (path.type === "rectangle" || path.type === "circle") {
            const [s, e] = path.points
            return <rect key={path.id} x={Math.min(s.x, e.x)} y={Math.min(s.y, e.y)} width={Math.abs(e.x - s.x)} height={Math.abs(e.y - s.y)} fill={strokeColor} opacity={0.5} />
          }
          return null
        })}
      </svg>
    </div>
  )
}

export function LayersPanelMVP({ onClose }: LayersPanelProps) {
  const {
    layers, activeLayerId, setActiveLayerId, addLayer,
    deleteLayer, toggleLayerVisibility, toggleLayerLock, setLayerOpacity,
    panelPositions, setPanelPosition, paths, fitToFrame, updatePath
  } = useCanvasStore()

  const [activeTab, setActiveTab] = useState<"layers" | "pages">("layers")
  const pos = panelPositions["layers"] || { x: 0, y: 0 }
  const [isDragging, setIsDragging] = useState(false)

  const frames = useMemo(() => {
    return paths
      .filter((p: Path) => p.type === "frame")
      .sort((a: Path, b: Path) => {
        const aPoint = a.points[0]
        const bPoint = b.points[0]
        if (Math.abs(aPoint.y - bPoint.y) > 100) return aPoint.y - bPoint.y
        return aPoint.x - bPoint.x
      })
  }, [paths])

  const handleDragStart = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement
    if (target.closest('button') || target.closest('.layer-item') || target.closest('.slider-root')) return

    setIsDragging(true)
    const startX = e.clientX - pos.x
    const startY = e.clientY - pos.y

    const onMove = (m: MouseEvent) => {
      setPanelPosition("layers", m.clientX - startX, m.clientY - startY)
    }
    const onUp = () => {
      setIsDragging(false)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  return (
    <div
      onMouseDown={handleDragStart}
      className={cn(
        "fixed z-[1200] pro-panel p-0 w-80 max-h-[calc(100vh-200px)] flex flex-col shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] border border-border bg-background/95 select-none touch-none overflow-hidden",
        !isDragging && "transition-all duration-500 cubic-bezier(0.19, 1, 0.22, 1)",
        isDragging ? "cursor-grabbing scale-95 opacity-90" : "cursor-grab"
      )}
      style={{
        right: `calc(24px - ${pos.x}px)`,
        top: `calc(80px + ${pos.y}px)`,
      }}
      data-ui="true"
    >
      {/* Header Tabs */}
      <div className="flex border-b border-border bg-muted/30">
        <button
          onClick={() => setActiveTab("layers")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 text-[10px] font-black uppercase tracking-[0.2em] transition-all",
            activeTab === "layers" ? "bg-background text-indigo-500" : "text-foreground/30 hover:text-foreground/60"
          )}
        >
          <LayersIcon size={12} /> Layers
        </button>
        <button
          onClick={() => setActiveTab("pages")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 text-[10px] font-black uppercase tracking-[0.2em] transition-all border-l border-border",
            activeTab === "pages" ? "bg-background text-indigo-500" : "text-foreground/30 hover:text-foreground/60"
          )}
        >
          <LayoutTemplate size={12} /> Pages
        </button>
      </div>

      <div className="p-4 flex-1 overflow-hidden flex flex-col">
        {activeTab === "layers" ? (
          <>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-border/50">
              <h3 className="text-[10px] font-bold text-foreground/40 uppercase tracking-widest">Active Canvas Stack</h3>
              <button onClick={addLayer} className="w-7 h-7 rounded-lg hover:bg-foreground/5 flex items-center justify-center text-foreground/40 hover:text-foreground transition-colors btn-tactile"><Plus size={16} /></button>
            </div>

            <div className="space-y-3 overflow-y-auto pr-1 custom-scrollbar">
              {layers.map((layer: Layer) => (
                <div key={layer.id} className="flex flex-col gap-2">
                  <div
                    onClick={() => setActiveLayerId(layer.id)}
                    className={cn(
                      "layer-item group flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all",
                      activeLayerId === layer.id ? "bg-indigo-500/10 border border-indigo-500/20" : "hover:bg-foreground/5 border border-transparent",
                      !layer.visible && "opacity-50"
                    )}
                    data-testid="layer-item"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <LayerThumbnail pathIds={layer.paths} />
                      <div className="flex flex-col min-w-0">
                        <span className={cn(
                          "text-sm font-bold truncate",
                          activeLayerId === layer.id ? "text-indigo-500" : "text-foreground/80"
                        )}>{layer.name}</span>
                        <span className="text-[9px] font-mono text-foreground/30 uppercase tracking-tighter">{layer.paths.length} objs</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleLayerVisibility(layer.id) }}
                        className={cn(
                          "w-7 h-7 rounded-lg flex items-center justify-center transition-colors",
                          layer.visible ? "text-foreground/40 hover:text-foreground hover:bg-foreground/5" : "text-indigo-500 bg-indigo-500/10"
                        )}
                      >
                        {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>

                      <button
                        onClick={(e) => { e.stopPropagation(); toggleLayerLock(layer.id) }}
                        className={cn(
                          "w-7 h-7 rounded-lg flex items-center justify-center transition-colors",
                          layer.locked ? "text-amber-500 bg-amber-500/10" : "text-foreground/40 hover:text-foreground hover:bg-foreground/5"
                        )}
                      >
                        {layer.locked ? <Lock size={14} /> : <Unlock size={14} />}
                      </button>

                      {layers.length > 1 && (
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteLayer(layer.id) }}
                          className="w-7 h-7 rounded-lg hover:bg-red-500/10 flex items-center justify-center text-foreground/40 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="px-3 flex items-center gap-3">
                    <Slider
                      className="slider-root"
                      value={[(layer.opacity ?? 1) * 100]}
                      min={0} max={100} step={1}
                      onValueChange={([v]) => setLayerOpacity(layer.id, v / 100)}
                    />
                  </div>
                  <div className="h-px bg-border/50 mx-2 mt-1" />
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-border/50">
              <h3 className="text-[10px] font-bold text-foreground/40 uppercase tracking-widest">Document Sequence</h3>
              <span className="text-[9px] font-black text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded">{frames.length} Pages</span>
            </div>

            <div className="space-y-2 overflow-y-auto pr-1 custom-scrollbar">
              {frames.length > 0 ? (
                frames.map((frame: Path, idx: number) => (
                  <div
                    key={frame.id}
                    onClick={() => fitToFrame(frame.id)}
                    className="group flex items-center justify-between p-2.5 rounded-xl border border-transparent hover:border-indigo-500/20 hover:bg-indigo-500/5 cursor-pointer transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <PageThumbnail frame={frame} />
                      <div className="flex flex-col">
                        <input
                          value={frame.frameTitle || `Page ${idx + 1}`}
                          onChange={(e) => updatePath(frame.id, { frameTitle: e.target.value })}
                          onClick={(e) => e.stopPropagation()}
                          className="text-sm font-bold bg-transparent border-none outline-none focus:text-indigo-500 w-32"
                        />
                        <span className="text-[9px] font-mono text-foreground/20 uppercase">Click to Teleport</span>
                      </div>
                    </div>
                    <MapPin size={14} className="text-foreground/10 group-hover:text-indigo-500 transition-colors" />
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <LayoutTemplate size={32} className="text-foreground/5 mb-4" />
                  <p className="text-[10px] font-bold text-foreground/20 uppercase leading-relaxed">No Frames found.<br />Use the Frame tool to create pages.</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div className="p-3 bg-muted/20 border-t border-border flex justify-between items-center">
        <button onClick={onClose} className="text-[9px] font-black text-foreground/30 hover:text-foreground uppercase tracking-widest transition-all">Close Panel</button>
        <span className="text-[9px] font-mono text-foreground/10 uppercase tracking-tighter">Studio v1.0</span>
      </div>
    </div>
  )
}