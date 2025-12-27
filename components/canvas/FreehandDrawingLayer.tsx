"use client"

import * as React from "react"
import { getStroke } from "perfect-freehand"
import { useCanvasStore } from "@/lib/store/canvas-store"

function getSvgPathFromStroke(stroke: number[][]) {
  if (!stroke.length) return ""

  const d = stroke.reduce(
    (acc: (string | number)[], [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length]
      acc.push("C", (x0 + x1) / 2, (y0 + y1) / 2, x1, y1)
      return acc
    },
    ["M", ...stroke[0]],
  )

  d.push("Z")
  return d.join(" ")
}

export function FreehandDrawingLayer() {
  const currentPath = useCanvasStore((s) => s.currentPath)
  const color = useCanvasStore((s) => s.color)
  const strokeWidth = useCanvasStore((s) => s.strokeWidth)
  const opacity = useCanvasStore((s) => s.opacity)

  if (!currentPath || currentPath.points.length === 0) {
    return null
  }

  if (currentPath.type === "path") {
  const pathData = getSvgPathFromStroke(
    getStroke(currentPath.points, {
      size: strokeWidth,
      thinning: 0.6, // Higher thinning for velocity sensitivity
      smoothing: 0.7, // Smoother edges
      streamline: 0.8, // "Concepts" style liquid follow
      easing: (t) => t,
      start: {
        taper: strokeWidth * 1.5,
        cap: true,
      },
      end: {
        taper: strokeWidth * 1.5,
        cap: true,
      },
      simulatePressure: true, // Key for non-tablet drawing smoothness
    }),
  )

    return (
      <path
        d={pathData}
        stroke={color}
        fill={color}
        strokeWidth={0}
        opacity={opacity}
        strokeLinecap="round"
        strokeLinejoin="round"
        shapeRendering="geometricPrecision"
      />
    )
  }

  // Handle preview for shapes
  if (["rectangle", "circle", "line", "arrow"].includes(currentPath.type)) {
    const [start, end] = currentPath.points
    if (!end) return null

    if (currentPath.type === "rectangle") {
      return (
        <rect
          x={Math.min(start.x, end.x)}
          y={Math.min(start.y, end.y)}
          width={Math.abs(end.x - start.x)}
          height={Math.abs(end.y - start.y)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          opacity={opacity * 0.5}
        />
      )
    }

    if (currentPath.type === "circle") {
      const cx = (start.x + end.x) / 2
      const cy = (start.y + end.y) / 2
      const rx = Math.abs(end.x - start.x) / 2
      const ry = Math.abs(end.y - start.y) / 2
      return (
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          opacity={opacity * 0.5}
        />
      )
    }

    if (currentPath.type === "line" || currentPath.type === "arrow") {
      return (
        <g opacity={opacity * 0.5}>
          <line
            x1={start.x}
            y1={start.y}
            x2={end.x}
            y2={end.y}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          {currentPath.type === "arrow" && (
            <path
              d={(() => {
                const angle = Math.atan2(end.y - start.y, end.x - start.x)
                const headSize = 10 + strokeWidth * 2
                const x1 = end.x - headSize * Math.cos(angle - Math.PI / 6)
                const y1 = end.y - headSize * Math.sin(angle - Math.PI / 6)
                const x2 = end.x - headSize * Math.cos(angle + Math.PI / 6)
                const y2 = end.y - headSize * Math.sin(angle + Math.PI / 6)
                return `M ${x1} ${y1} L ${end.x} ${end.y} L ${x2} ${y2}`
              })()}
              fill="none"
              stroke={color}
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
