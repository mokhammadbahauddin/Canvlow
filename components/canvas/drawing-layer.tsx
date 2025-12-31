"use client"

import React, { memo, useMemo } from "react"
import { useCanvasStore, Path, Layer } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"
import * as LucideIcons from "lucide-react"
import { useCanvasMath } from "@/hooks/use-canvas-math"
import { SketchyShapeRenderer } from "./sketchy-shape-renderer"

interface PathComponentProps {
  path: Path
  layerOpacity: number
  tool: string
  isSelected: boolean
  isHovered: boolean
  isConnectorTool: boolean
  setSelectedIds: (ids: string[]) => void
  setHoveredId: (id: string | null) => void
  setEditingId: (id: string | null) => void
}

const PathComponent = memo(({
  path,
  layerOpacity,
  tool,
  isSelected,
  isHovered,
  isConnectorTool,
  setSelectedIds,
  setHoveredId,
  setEditingId
}: PathComponentProps) => {

  // Generate path SVG commands - supports bezier handles for smooth curves
  const generateSmoothPath = (points: { x: number; y: number }[], bezierHandles?: { cp1?: { x: number; y: number }; cp2?: { x: number; y: number } }[]): string => {
    if (points.length < 2) return ""

    // If bezierHandles exist, use proper cubic bezier curves
    if (bezierHandles && bezierHandles.length > 0) {
      let d = `M ${points[0].x} ${points[0].y}`
      for (let i = 1; i < points.length; i++) {
        const handles = bezierHandles[i - 1]
        if (handles && handles.cp1 && handles.cp2) {
          // Cubic bezier: C cp1x,cp1y cp2x,cp2y x,y
          d += ` C ${handles.cp1.x},${handles.cp1.y} ${handles.cp2.x},${handles.cp2.y} ${points[i].x},${points[i].y}`
        } else if (handles && handles.cp1) {
          // Quadratic bezier: Q cpx,cpy x,y
          d += ` Q ${handles.cp1.x},${handles.cp1.y} ${points[i].x},${points[i].y}`
        } else {
          d += ` L ${points[i].x} ${points[i].y}`
        }
      }
      return d
    }

    // Auto-smooth: Generate smooth curves automatically using catmull-rom style
    if (points.length === 2) {
      return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`
    }

    let d = `M ${points[0].x} ${points[0].y}`
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1]
      const curr = points[i]
      // Simple smooth: use midpoint of previous segment as control point
      const cpX = (prev.x + curr.x) / 2
      const cpY = (prev.y + curr.y) / 2
      if (i === 1) {
        d += ` L ${curr.x} ${curr.y}`
      } else {
        d += ` Q ${prev.x},${prev.y} ${cpX},${cpY}`
      }
    }
    // Final point
    const last = points[points.length - 1]
    d += ` L ${last.x} ${last.y}`
    return d
  }

  const isSelectable = tool === "select" || tool === "eraser" || tool === "bucket"

  const visualStyle = useMemo(() => ({
    mixBlendMode: path.blendMode || "normal",
    pointerEvents: (isSelectable ? (path.type === "path" || path.type === "bezier" ? "stroke" : "auto") : "none") as any,
    cursor: tool === "select" ? "pointer" : (tool === "eraser" || tool === "bucket") ? "crosshair" : "default",
    clipPath: path.clipPath ? `url(#clip-${path.id})` : 'none',
  }), [isSelectable, path.type, path.id, path.clipPath, tool, path.blendMode])

  const commonProps = {
    "data-path-id": path.id,
    className: cn("canvas-path transition-all duration-300", isSelected && "drop-shadow-lg"),
    onClick: (e: React.MouseEvent) => {
      if (tool === "select") {
        e.stopPropagation()
        setSelectedIds([path.id])
      }
    },
    style: visualStyle
  }

  const finalOpacity = (path.opacity ?? 1) * layerOpacity
  const strokeColor = path.color === "currentColor" ? "var(--foreground)" : path.color
  const rotation = path.rotation || 0

  // --- Bounding Box Calculation ---
  const bbox = useMemo(() => {
    if (!path.points || path.points.length === 0) return { x: 0, y: 0, w: 0, h: 0 }
    const s = path.points[0]
    const e = path.points[path.points.length - 1]

    if (["rectangle", "image", "icon", "text", "sticky", "triangle", "document", "frame", "circle"].includes(path.type)) {
      const w = path.width || (e ? Math.abs(e.x - s.x) : 0) || 100
      const h = path.height || (e ? Math.abs(e.y - s.y) : 0) || 100
      const x = (path.points.length > 1) ? Math.min(s.x, e.x) : s.x
      const y = (path.points.length > 1) ? Math.min(s.y, e.y) : s.y
      return { x, y, w, h }
    } else {
      const xs = path.points.map((p: any) => p.x)
      const ys = path.points.map((p: any) => p.y)
      const minX = Math.min(...xs), maxX = Math.max(...xs)
      const minY = Math.min(...ys), maxY = Math.max(...ys)
      return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
    }
  }, [path.points, path.type, path.width, path.height])

  const cx = bbox.x + bbox.w / 2
  const cy = bbox.y + bbox.h / 2

  const transformStyle = useMemo(() => {
    if (!rotation && !path.scaleX && !path.scaleY) return undefined
    return {
      transform: `rotate(${rotation}deg) scale(${path.scaleX || 1}, ${path.scaleY || 1})`,
      transformOrigin: `${cx}px ${cy}px`
    }
  }, [rotation, path.scaleX, path.scaleY, cx, cy])

  const SelectionBox = () => (
    (isHovered && !isSelected) ? (
      <ellipse
        cx={bbox.x + bbox.w / 2}
        cy={bbox.y + bbox.h / 2}
        rx={bbox.w / 2 + 8}
        ry={bbox.h / 2 + 8}
        fill="none"
        stroke="#6366f1"
        strokeWidth={1}
        strokeDasharray="4 4"
        className="pointer-events-none opacity-50"
      />
    ) : null
  )

  const SnapPorts = () => {
    if (!isConnectorTool || !["document", "sticky", "text", "rectangle", "circle", "triangle", "frame", "image"].includes(path.type)) return null
    const isVisible = isHovered || isSelected
    const ports = [
      { x: bbox.x + bbox.w / 2, y: bbox.y },
      { x: bbox.x + bbox.w / 2, y: bbox.y + bbox.h },
      { x: bbox.x, y: bbox.y + bbox.h / 2 },
      { x: bbox.x + bbox.w, y: bbox.y + bbox.h / 2 }
    ]
    return (
      <g className="snap-ports pointer-events-none">
        {ports.map((p, i) => (
          <g key={i} className={cn("transition-all duration-500", isVisible ? "opacity-100 scale-110" : "opacity-40")}>
            <circle cx={p.x} cy={p.y} r={isVisible ? 8 : 5} fill="#6366f1" opacity={0.2} className="animate-pulse" />
            <circle cx={p.x} cy={p.y} r={isVisible ? 5 : 3} fill="white" stroke="#6366f1" strokeWidth={2} />
            {isVisible && <circle cx={p.x} cy={p.y} r={2} fill="#6366f1" />}
          </g>
        ))}
      </g>
    )
  }

  // RENDER LOGIC BASED ON TYPE
  if (path.type === "path" || path.type === "bezier") {
    const pathD = generateSmoothPath(path.points, path.bezierHandles)
    const fillColor = path.fill ? (path.fill === "currentColor" ? strokeColor : path.fill) : "none"
    return (
      <g style={transformStyle}>
        <SelectionBox />
        <SnapPorts />
        <path
          {...commonProps}
          d={path.closed ? `${pathD} Z` : pathD}
          stroke={path.strokeWidth > 0 ? strokeColor : "none"}
          strokeWidth={path.strokeWidth}
          opacity={finalOpacity}
          fill={path.strokeWidth === 0 ? strokeColor : (path.fill ? fillColor : (path.closed ? `${strokeColor}20` : "none"))}
          strokeLinecap="butt"
          strokeLinejoin="miter"
          strokeMiterlimit="100"
        />
      </g>
    )
  }

  if (path.type === "rectangle" || path.type === "triangle" || path.type === "frame") {
    const [start, end] = path.points
    const fillColor = path.fill ? (path.fill === "currentColor" ? strokeColor : path.fill) : "none"
    const x = Math.min(start.x, end.x)
    const y = Math.min(start.y, end.y)
    const w = Math.abs(end.x - start.x)
    const h = Math.abs(end.y - start.y)

    if (path.type === "rectangle" || path.type === "frame") {
      return (
        <g>
          <SelectionBox />
          <SnapPorts />
          <rect
            {...commonProps}
            x={x}
            y={y}
            width={w}
            height={h}
            stroke={strokeColor}
            strokeWidth={path.strokeWidth}
            opacity={path.type === "frame" ? 0.8 : finalOpacity}
            fill={path.type === "frame" ? "rgba(129, 140, 248, 0.02)" : fillColor}
            rx={path.type === "frame" ? 12 : (path.cornerRadius || 0)}
          />
          {path.type === "frame" && (
            <foreignObject x={x + 12} y={y - 32} width={w} height={30} className="pointer-events-none">
              <div className="flex items-center gap-2">
                <span className="bg-indigo-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-lg uppercase tracking-widest">
                  {path.frameTitle || "Page"}
                </span>
              </div>
            </foreignObject>
          )}
        </g>
      )
    } else {
      const d = `M ${x + w / 2} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`
      return (
        <g>
          <SelectionBox />
          <path
            {...commonProps}
            d={d}
            stroke={strokeColor}
            strokeWidth={path.strokeWidth}
            opacity={finalOpacity}
            fill={fillColor}
            strokeLinejoin="miter"
            strokeLinecap="butt"
            strokeMiterlimit="100"
          />
        </g>
      )
    }
  }

  if (path.type === "circle") {
    const [start, end] = path.points
    const cx_circ = (start.x + end.x) / 2
    const cy_circ = (start.y + end.y) / 2
    const rx_circ = Math.abs(end.x - start.x) / 2
    const ry_circ = Math.abs(end.y - start.y) / 2
    const fillColor = path.fill ? (path.fill === "currentColor" ? strokeColor : path.fill) : "none"
    return (
      <g style={transformStyle}>
        <SelectionBox />
        <SnapPorts />
        <ellipse
          {...commonProps}
          cx={cx_circ}
          cy={cy_circ}
          rx={rx_circ}
          ry={ry_circ}
          stroke={strokeColor}
          strokeWidth={path.strokeWidth}
          opacity={finalOpacity}
          fill={fillColor}
        />
      </g>
    )
  }

  if (path.type === "line" || path.type === "arrow") {
    const [start, end] = path.points
    return (
      <g style={transformStyle}>
        <SelectionBox />
        <line
          {...commonProps}
          x1={start.x}
          y1={start.y}
          x2={end.x}
          y2={end.y}
          stroke={strokeColor}
          strokeWidth={path.strokeWidth}
          opacity={finalOpacity}
          strokeLinecap="round"
        />
        {path.type === "arrow" && (
          <path
            d={(() => {
              const angle = Math.atan2(end.y - start.y, end.x - start.x)
              const headLength = Math.max(12, 10 + path.strokeWidth * 2)
              const headWidth = Math.max(8, 6 + path.strokeWidth * 1.5)
              const x1 = end.x - headLength * Math.cos(angle - 0.4)
              const y1 = end.y - headLength * Math.sin(angle - 0.4)
              const x2 = end.x - headLength * Math.cos(angle + 0.4)
              const y2 = end.y - headLength * Math.sin(angle + 0.4)
              return `M ${x1} ${y1} L ${end.x} ${end.y} L ${x2} ${y2}`
            })()}
            fill="none"
            stroke={strokeColor}
            strokeWidth={path.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={path.opacity}
          />
        )}
      </g>
    )
  }

  if (path.type === "image") {
    if (!path.src) return null
    const [point] = path.points
    return (
      <g
        onMouseEnter={() => setHoveredId(path.id)}
        onMouseLeave={() => setHoveredId(null)}
        onClick={(e) => {
          if (tool === "select") {
            e.stopPropagation()
            setSelectedIds([path.id])
          }
        }}
        style={{
          pointerEvents: tool === "select" ? "auto" : "none",
          cursor: tool === "select" ? "pointer" : "default",
          ...transformStyle
        }}
      >
        <SelectionBox />
        <SnapPorts />
        <image
          href={path.src}
          x={point.x}
          y={point.y}
          width={path.width}
          height={path.height}
          preserveAspectRatio="none"
          style={{ opacity: finalOpacity }}
        />
      </g>
    )
  }

  if (path.type === "icon") {
    const [point] = path.points
    const IconComponent = (LucideIcons as any)[path.iconName || "HelpCircle"]
    return (
      <g
        onMouseEnter={() => setHoveredId(path.id)}
        onMouseLeave={() => setHoveredId(null)}
        onClick={(e) => {
          if (tool === "select") {
            e.stopPropagation()
            setSelectedIds([path.id])
          }
        }}
        style={{
          pointerEvents: tool === "select" ? "auto" : "none",
          cursor: tool === "select" ? "pointer" : "default",
          ...transformStyle
        }}
      >
        <SelectionBox />
        <SnapPorts />
        <g transform={`translate(${point.x}, ${point.y})`}>
          {IconComponent && (
            <IconComponent
              size={path.width || 64}
              stroke="currentColor"
              fill={path.fill ? (path.fill === "currentColor" ? "currentColor" : path.fill) : "none"}
              strokeWidth={path.strokeWidth || 2}
              strokeLinecap="butt"
              strokeLinejoin="miter"
              style={{ opacity: finalOpacity, color: strokeColor }}
            />
          )}
        </g>
        <rect x={point.x} y={point.y} width={path.width} height={path.height} fill="transparent" />
      </g>
    )
  }

  if (path.type === "sticky" || path.type === "text") {
    const [point] = path.points
    const isSticky = path.type === "sticky"
    return (
      <g
        style={transformStyle}
        onMouseEnter={() => setHoveredId(path.id)}
        onMouseLeave={() => setHoveredId(null)}
        onDoubleClick={(e) => { e.stopPropagation(); setEditingId(path.id) }}
      >
        <SelectionBox />
        <SnapPorts />
        {isSticky ? (
          <rect
            {...commonProps}
            x={point.x}
            y={point.y}
            width={path.width || 180}
            height={path.height || 180}
            fill={path.color}
            rx={4}
            stroke={isHovered ? "var(--primary)" : "transparent"}
            strokeWidth={2}
            style={{
              ...commonProps.style,
              filter: isHovered ? "drop-shadow(0 0 8px rgba(129,140,248,0.5))" : "drop-shadow(0 4px 6px rgba(0,0,0,0.1))",
            }}
            opacity={finalOpacity}
          />
        ) : (
          <rect
            {...commonProps}
            x={point.x - 5}
            y={point.y - 5}
            width={(path.text?.length || 10) * 12 + 20}
            height={40}
            fill="transparent"
            className="pointer-events-auto cursor-text"
          />
        )}
        <foreignObject
          x={point.x + (isSticky ? 10 : 0)}
          y={point.y + (isSticky ? 10 : 0)}
          width={isSticky ? (path.width || 180) - 20 : 1000}
          height={isSticky ? (path.height || 180) - 20 : 100}
          className="pointer-events-none"
          opacity={finalOpacity}
        >
          <div className={cn(
            "select-none overflow-hidden",
            isSticky ? "w-full h-full flex items-center justify-center text-center text-zinc-900 font-medium text-sm leading-tight break-words"
              : "text-foreground font-bold"
          )} style={{ fontSize: path.fontSize || (isSticky ? 14 : 24), color: isSticky ? undefined : strokeColor }}>
            {path.text || (isSticky ? "New Note" : "Type something...")}
          </div>
        </foreignObject>
      </g>
    )
  }

  if (path.type === "document") {
    return (
      <g style={transformStyle}>
        <SelectionBox />
        <SnapPorts />
      </g>
    )
  }

  return null
})

PathComponent.displayName = "PathComponent"

import { useShallow } from "zustand/react/shallow"

interface DrawingLayerProps {
  paths?: Path[]
}

export function DrawingLayer({ paths: propPaths }: DrawingLayerProps) {
  const {
    paths: storePaths,
    layers = [],
    selectedIds,
    setSelectedIds,
    tool,
    hoveredId,
    setHoveredId,
    setEditingId,
    panX, panY, scale, canvasRotation
  } = useCanvasStore(useShallow(s => ({
    paths: s.paths,
    layers: s.layers,
    selectedIds: s.selectedIds,
    setSelectedIds: s.setSelectedIds,
    tool: s.tool,
    hoveredId: s.hoveredId,
    setHoveredId: s.setHoveredId,
    setEditingId: s.setEditingId,
    panX: s.panX,
    panY: s.panY,
    scale: s.scale,
    canvasRotation: s.canvasRotation
  })))

  const paths = propPaths ?? (storePaths || [])

  const [viewport, setViewport] = React.useState({ minX: -Infinity, minY: -Infinity, maxX: Infinity, maxY: Infinity })
  const { screenToWorld } = useCanvasMath()

  React.useEffect(() => {
    const w = window.innerWidth
    const h = window.innerHeight
    const tl = screenToWorld({ x: 0, y: 0 })
    const tr = screenToWorld({ x: w, y: 0 })
    const br = screenToWorld({ x: w, y: h })
    const bl = screenToWorld({ x: 0, y: h })
    const xs = [tl.x, tr.x, br.x, bl.x]
    const ys = [tl.y, tr.y, br.y, bl.y]
    const margin = 1000 / scale
    setViewport({
      minX: Math.min(...xs) - margin,
      maxX: Math.max(...xs) + margin,
      minY: Math.min(...ys) - margin,
      maxY: Math.max(...ys) + margin
    })
  }, [panX, panY, scale, canvasRotation, screenToWorld])

  const visiblePaths = useMemo(() => {
    return paths.filter((p: Path) => {
      if (selectedIds.includes(p.id) || p.id === hoveredId) return true
      let minX, maxX, minY, maxY
      if (["rectangle", "image", "icon", "text", "sticky", "triangle", "document", "frame"].includes(p.type)) {
        const s = p.points[0]
        const e = p.points[p.points.length - 1] || s
        const w = p.width || Math.abs(e.x - s.x) || 100
        const h = p.height || Math.abs(e.y - s.y) || 100
        const x = (p.points.length > 1) ? Math.min(s.x, e.x) : s.x
        const y = (p.points.length > 1) ? Math.min(s.y, e.y) : s.y
        minX = x; maxX = x + w; minY = y; maxY = y + h
      } else {
        if (p.points.length === 0) return false
        const xs = p.points.map((pt: any) => pt.x)
        const ys = p.points.map((pt: any) => pt.y)
        minX = Math.min(...xs); maxX = Math.max(...xs)
        minY = Math.min(...ys); maxY = Math.max(...ys)
      }
      return maxX >= viewport.minX && minX <= viewport.maxX && maxY >= viewport.minY && minY <= viewport.maxY
    })
  }, [paths, viewport, selectedIds, hoveredId])

  const isConnectorTool = tool === "arrow" || tool === "line"

  // Types that can be rendered in sketchy mode
  const sketchyTypes = ["rectangle", "circle", "triangle", "line", "arrow"]
  const sketchyMode = useCanvasStore(s => s.sketchyMode)

  return (
    <g className="pointer-events-auto">
      {(layers || []).map((layer: Layer) => {
        if (!layer.visible) return null
        const layerVisiblePaths = visiblePaths.filter((p: Path) => layer.paths.includes(p.id))
        return (
          <g key={layer.id}>
            {layerVisiblePaths.map((path: Path) => {
              // Render sketchy version for supported shape types
              const canBeSkitchy = sketchyTypes.includes(path.type) && path.type !== "frame"

              if (sketchyMode && canBeSkitchy) {
                const seed = path.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
                return <SketchyShapeRenderer key={path.id} path={path} seed={seed} />
              }

              return (
                <PathComponent
                  key={path.id}
                  path={path}
                  layerOpacity={layer.opacity ?? 1}
                  tool={tool}
                  isSelected={selectedIds.includes(path.id)}
                  isHovered={hoveredId === path.id}
                  isConnectorTool={isConnectorTool}
                  setSelectedIds={setSelectedIds}
                  setHoveredId={setHoveredId}
                  setEditingId={setEditingId}
                />
              )
            })}
          </g>
        )
      })}
    </g>
  )
}