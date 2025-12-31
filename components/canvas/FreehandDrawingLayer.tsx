"use client"

import * as React from "react"
import { getStroke } from "perfect-freehand"
import { useCanvasStore, Point } from "@/lib/store/canvas-store"

function getSvgPathFromStroke(stroke: number[][]) {
  if (!stroke.length) return ""
  // USE LINEAR (L) FOR TRUE SHARP EDGES
  return stroke.reduce((acc, pt, i) => (i === 0 ? `M ${pt[0]} ${pt[1]}` : `${acc} L ${pt[0]} ${pt[1]}`), "") + " Z"
}

export function FreehandDrawingLayer() {
  const currentPath = useCanvasStore((s) => s.currentPath)
  const color = useCanvasStore((s) => s.color)
  const strokeWidth = useCanvasStore((s) => s.strokeWidth)
  const opacity = useCanvasStore((s) => s.opacity)
  const tool = useCanvasStore((s) => s.tool)
  const isDrawing = useCanvasStore((s) => s.isDrawing)

  if (!currentPath || currentPath.points.length === 0) {
    return null
  }

  // While drawing with pen tools, the DrawingInteractionLayer handles the preview via Canvas for zero-latency
  if (isDrawing && ["pen", "pencil", "marker", "fill"].includes(tool)) {
    return null
  }

  const strokeColor = color === "currentColor" ? "var(--foreground)" : color

  // 1. PENTOOL & SAVED BEZIER PATHS (Clean Vector)
  if (currentPath.type === "bezier") {
    const d = currentPath.points.reduce(
      (acc: string, pt: Point, i: number) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`),
      ""
    )
    return (
      <path
        d={currentPath.closed ? `${d} Z` : d}
        stroke={strokeColor}
        fill={currentPath.closed ? (currentPath.fill ? currentPath.fill : `${strokeColor}20`) : "none"}
        strokeWidth={strokeWidth}
        opacity={opacity}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none"
      />
    )
  }

  // 2. ORGANIC INK (Pen, Pencil, Marker)
  if (currentPath.type === "path") {
    // SEPARATION OF CONCERNS: 
    // - Marker: Uses pressure simulation for "ink" feel.
    // - Pen/Pencil: Uses RAW vector path for technical/wireframe precision (Concept-style).

    const isMarker = tool === "marker"

    if (isMarker) {
      const pathData = getSvgPathFromStroke(
        getStroke(currentPath.points, {
          size: strokeWidth,
          thinning: 0.5,
          smoothing: 0,
          streamline: 0,
          easing: (t) => t,
          start: { taper: 0, cap: true },
          end: { taper: 0, cap: true },
          simulatePressure: true,
        }),
      )
      return (
        <path
          d={pathData}
          fill={strokeColor}
          stroke="none"
          opacity={opacity}
          className="pointer-events-none"
        />
      )
    }

    // RAW VECTOR MODE (Pen, Pencil) - Sharp Pointed Ends (Runjing)
    const pathData = getSvgPathFromStroke(
      getStroke(currentPath.points, {
        size: strokeWidth,
        thinning: 0.5,
        smoothing: 0,
        streamline: 0,
        easing: (t) => t,
        start: { taper: strokeWidth * 3, cap: true },
        end: { taper: strokeWidth * 3, cap: true },
        simulatePressure: true,
      }),
    )

    return (
      <path
        d={pathData}
        fill={strokeColor}
        stroke="none"
        opacity={opacity}
        className="pointer-events-none"
      />
    )
  }


  // Handle preview for shapes
  if (["rectangle", "circle", "triangle", "line", "arrow"].includes(currentPath.type)) {
    const [start, end] = currentPath.points
    if (!end) return null

    const x = Math.min(start.x, end.x)
    const y = Math.min(start.y, end.y)
    const w = Math.abs(end.x - start.x)
    const h = Math.abs(end.y - start.y)
    const rot = currentPath.rotation || 0

    const cx = x + w / 2
    const cy = y + h / 2
    const transform = rot ? `rotate(${rot} ${cx} ${cy})` : undefined

    if (currentPath.type === "rectangle") {
      return (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          opacity={opacity * 0.5}
          transform={transform}
          className="pointer-events-none"
        />
      )
    }

    if (currentPath.type === "triangle") {
      const d = `M ${x + w / 2} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`
      return (
        <path
          d={d}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          opacity={opacity * 0.5}
          strokeLinejoin="miter"
          strokeLinecap="butt"
          transform={transform}
          className="pointer-events-none"
        />
      )
    }

    if (currentPath.type === "circle") {
      const cx = (start.x + end.x) / 2
      const cy = (start.y + end.y) / 2
      const rx = Math.abs(end.x - start.x) / 2
      const ry = Math.abs(end.y - start.y) / 2
      // Circles rotation doesn't change geometry visually unless elliptical, 
      // but bounding box matters for selection later.
      return (
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          opacity={opacity * 0.5}
          transform={transform}
          className="pointer-events-none"
        />
      )
    }

    if (currentPath.type === "line" || currentPath.type === "arrow") {
      return (
        <g opacity={opacity * 0.5} className="pointer-events-none">
          <line
            x1={start.x}
            y1={start.y}
            x2={end.x}
            y2={end.y}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          {currentPath.type === "arrow" && (
            <path
              d={(() => {
                const angle = Math.atan2(end.y - start.y, end.x - start.x)
                const headLength = Math.max(12, 10 + strokeWidth * 2)

                const x1 = end.x - headLength * Math.cos(angle - 0.4)
                const y1 = end.y - headLength * Math.sin(angle - 0.4)
                const x2 = end.x - headLength * Math.cos(angle + 0.4)
                const y2 = end.y - headLength * Math.sin(angle + 0.4)

                return `M ${x1} ${y1} L ${end.x} ${end.y} L ${x2} ${y2}`
              })()}
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>
      )
    }
  }
  return null
}