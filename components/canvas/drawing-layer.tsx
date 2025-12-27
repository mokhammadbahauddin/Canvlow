"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useMemo } from "react"

export function DrawingLayer() {
  const { paths, currentPath, setSelectedId, tool, hoveredId, setHoveredId, setEditingId } = useCanvasStore()

  console.log("[v0] DrawingLayer render - paths:", paths.length, "currentPath:", currentPath?.points.length)

  const generateSmoothPath = (points: { x: number; y: number }[]): string => {
    if (points.length < 2) return ""

    let d = `M ${points[0].x} ${points[0].y}`

    if (points.length === 2) {
      d += ` L ${points[1].x} ${points[1].y}`
      return d
    }

    for (let i = 1; i < points.length - 1; i++) {
      const xc = (points[i].x + points[i + 1].x) / 2
      const yc = (points[i].y + points[i + 1].y) / 2
      d += ` Q ${points[i].x} ${points[i].y}, ${xc} ${yc}`
    }

    const last = points[points.length - 1]
    d += ` L ${last.x} ${last.y}`

    return d
  }

  const allPaths = useMemo(() => {
    // Only include paths from the store, currentPath is handled by FreehandDrawingLayer while drawing
    return paths
  }, [paths])

  const renderPath = (path: any) => {
    if (path.type === "path") {
      const pathD = generateSmoothPath(path.points)
      return (
        <path
          key={path.id}
          data-path-id={path.id}
          className="canvas-path"
          d={pathD}
          stroke={path.color}
          strokeWidth={path.strokeWidth}
          opacity={path.opacity}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            mixBlendMode: "normal",
            pointerEvents: tool === "select" || tool === "eraser" ? "stroke" : "none",
            cursor: tool === "select" ? "pointer" : tool === "eraser" ? "crosshair" : "default",
          }}
          onClick={() => {
            if (tool === "select") setSelectedId(path.id)
          }}
        />
      )
    }

    if (path.type === "rectangle") {
      const [start, end] = path.points
      return (
        <rect
          key={path.id}
          data-path-id={path.id}
          className="canvas-path"
          x={Math.min(start.x, end.x)}
          y={Math.min(start.y, end.y)}
          width={Math.abs(end.x - start.x)}
          height={Math.abs(end.y - start.y)}
          stroke={path.color}
          strokeWidth={path.strokeWidth}
          opacity={path.opacity}
          fill="none"
          style={{
            pointerEvents: tool === "select" || tool === "eraser" ? "auto" : "none",
            cursor: tool === "select" ? "pointer" : tool === "eraser" ? "crosshair" : "default",
          }}
          onClick={() => {
            if (tool === "select") setSelectedId(path.id)
          }}
        />
      )
    }

    if (path.type === "circle") {
      const [start, end] = path.points
      const cx = (start.x + end.x) / 2
      const cy = (start.y + end.y) / 2
      const rx = Math.abs(end.x - start.x) / 2
      const ry = Math.abs(end.y - start.y) / 2
      return (
        <ellipse
          key={path.id}
          data-path-id={path.id}
          className="canvas-path"
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          stroke={path.color}
          strokeWidth={path.strokeWidth}
          opacity={path.opacity}
          fill="none"
          style={{
            pointerEvents: tool === "select" || tool === "eraser" ? "auto" : "none",
            cursor: tool === "select" ? "pointer" : tool === "eraser" ? "crosshair" : "default",
          }}
          onClick={() => {
            if (tool === "select") setSelectedId(path.id)
          }}
        />
      )
    }

    if (path.type === "line" || path.type === "arrow") {
      const [start, end] = path.points
      return (
        <g key={path.id}>
          <line
            data-path-id={path.id}
            className="canvas-path"
            x1={start.x}
            y1={start.y}
            x2={end.x}
            y2={end.y}
            stroke={path.color}
            strokeWidth={path.strokeWidth}
            opacity={path.opacity}
            strokeLinecap="round"
            style={{
              pointerEvents: tool === "select" || tool === "eraser" ? "stroke" : "none",
              cursor: tool === "select" ? "pointer" : tool === "eraser" ? "crosshair" : "default",
            }}
            onClick={() => {
              if (tool === "select") setSelectedId(path.id)
            }}
          />
          {path.type === "arrow" && (
            <path
              d={(() => {
                const angle = Math.atan2(end.y - start.y, end.x - start.x)
                const headSize = 10 + (path.strokeWidth || 2) * 2
                const x1 = end.x - headSize * Math.cos(angle - Math.PI / 6)
                const y1 = end.y - headSize * Math.sin(angle - Math.PI / 6)
                const x2 = end.x - headSize * Math.cos(angle + Math.PI / 6)
                const y2 = end.y - headSize * Math.sin(angle + Math.PI / 6)
                return `M ${x1} ${y1} L ${end.x} ${end.y} L ${x2} ${y2}`
              })()}
              fill="none"
              stroke={path.color}
              strokeWidth={path.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={path.opacity}
            />
          )}
        </g>
      )
    }

    if (path.type === "sticky") {
      const [point] = path.points
      // Use the last 3 characters of ID as a seed for consistent random rotation
      const rotation = (parseInt(path.id.slice(-3), 36) % 4) - 2 
      const isHovered = hoveredId === path.id
      return (
        <g 
          key={path.id} 
          style={{ transform: `rotate(${rotation}deg)`, transformOrigin: `${point.x + 90}px ${point.y + 90}px` }}
          onMouseEnter={() => setHoveredId(path.id)}
          onMouseLeave={() => setHoveredId(null)}
          onDoubleClick={() => setEditingId(path.id)}
        >
          <rect
            data-path-id={path.id}
            className="canvas-path transition-all duration-200"
            x={point.x}
            y={point.y}
            width={path.width || 180}
            height={path.height || 180}
            fill={path.color}
            rx={4}
            stroke={isHovered ? "#3b82f6" : "transparent"}
            strokeWidth={2}
            style={{
              filter: isHovered ? "drop-shadow(0 0 8px rgba(59,130,246,0.5))" : "drop-shadow(0 4px 6px rgba(0,0,0,0.3))",
              pointerEvents: tool === "select" || tool === "eraser" ? "auto" : "none",
              cursor: tool === "select" ? "pointer" : tool === "eraser" ? "crosshair" : "default",
            }}
            onClick={() => {
              if (tool === "select") setSelectedId(path.id)
            }}
          />
          <foreignObject
            x={point.x + 10}
            y={point.y + 10}
            width={(path.width || 180) - 20}
            height={(path.height || 180) - 20}
            className="pointer-events-none"
          >
            <div className="w-full h-full flex items-center justify-center text-center text-zinc-900 font-medium text-sm leading-tight break-words select-none overflow-hidden">
              {path.text || "Type something..."}
            </div>
          </foreignObject>
        </g>
      )
    }

    if (path.type === "frame") {
      const [point] = path.points
      const isHovered = hoveredId === path.id
      return (
        <g 
          key={path.id}
          onMouseEnter={() => setHoveredId(path.id)}
          onMouseLeave={() => setHoveredId(null)}
        >
          <rect
            data-path-id={path.id}
            className="canvas-path transition-all duration-200"
            x={point.x}
            y={point.y}
            width={path.width || 400}
            height={path.height || 300}
            fill="rgba(255, 255, 255, 0.03)"
            stroke={isHovered ? "#3b82f6" : "rgba(255, 255, 255, 0.1)"}
            strokeWidth={2}
            rx={8}
            style={{
              pointerEvents: tool === "select" || tool === "eraser" ? "auto" : "none",
              cursor: tool === "select" ? "pointer" : tool === "eraser" ? "crosshair" : "default",
            }}
            onClick={() => {
              if (tool === "select") setSelectedId(path.id)
            }}
          />
          <text
            x={point.x + 12}
            y={point.y - 10}
            fill="rgba(255, 255, 255, 0.4)"
            fontSize="12"
            fontWeight="bold"
            className="select-none uppercase tracking-widest"
          >
            {path.text || "Untitled Frame"}
          </text>
        </g>
      )
    }

    if (path.type === "text") {
      const [point] = path.points
      const isHovered = hoveredId === path.id
      return (
        <text
          key={path.id}
          data-path-id={path.id}
          className="canvas-path transition-all duration-200"
          x={point.x}
          y={point.y}
          fill={path.color}
          fontSize={path.fontSize || 24}
          opacity={path.opacity}
          fontWeight="500"
          fontFamily="system-ui, -apple-system, sans-serif"
          onMouseEnter={() => setHoveredId(path.id)}
          onMouseLeave={() => setHoveredId(null)}
          onDoubleClick={() => setEditingId(path.id)}
          style={{
            filter: isHovered ? "drop-shadow(0 0 4px rgba(255,255,255,0.5))" : "none",
            pointerEvents: tool === "select" || tool === "eraser" ? "auto" : "none",
            cursor: tool === "select" ? "pointer" : tool === "eraser" ? "crosshair" : "default",
          }}
          onClick={() => {
            if (tool === "select") setSelectedId(path.id)
          }}
        >
          {path.text}
        </text>
      )
    }

    return null
  }

  return (
    <svg
      id="drawing-svg"
      className="absolute pointer-events-none overflow-visible"
      style={{
        width: "20000px",
        height: "20000px",
        left: "-10000px",
        top: "-10000px",
      }}
    >
      <g transform="translate(10000, 10000)">
        {allPaths.map(renderPath)}
      </g>
    </svg>
  )
}
