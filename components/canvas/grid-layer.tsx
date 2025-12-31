"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useTheme } from "next-themes"
import { useEffect, useState, useMemo } from "react"
import { cn } from "@/lib/utils"

import { useShallow } from "zustand/react/shallow"

export function GridLayer() {
  const { showGrid, gridType, isPresenting, selectedIds, paths, hudRotation, isDocumentMode } = useCanvasStore(useShallow((state: any) => ({
    showGrid: state.showGrid,
    gridType: state.gridType,
    isPresenting: state.isPresenting,
    selectedIds: state.selectedIds,
    paths: state.paths,
    hudRotation: state.hudRotation,
    isDocumentMode: state.isDocumentMode
  })))
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  const isFrameSelected = useMemo(() => {
    return selectedIds.length > 0 && paths.some((p: any) => p.type === "frame" && selectedIds.includes(p.id))
  }, [selectedIds, paths])

  const isDimmed = isPresenting || isFrameSelected

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!showGrid || !mounted || isDocumentMode) return null

  const isDark = resolvedTheme === "dark"
  const gridColor = "var(--grid-color)"

  // FIXED Screen-Space Dimensions (Independent of Zoom)
  const minorSize = 20
  const majorSize = 100
  const superSize = 1000

  // Fixed Opacity (Independent of Zoom)
  const dimMultiplier = isDimmed ? 0 : 1
  const minorOpacity = (isDark ? 0.6 : 0.7) * dimMultiplier
  const majorOpacity = (isDark ? 0.8 : 0.9) * dimMultiplier
  const superOpacity = (isDark ? 1.0 : 1.0) * dimMultiplier

  // Screen-space stroke widths
  const strokeW = 1.2
  const majorStrokeW = 1.8
  const superStrokeW = 2.2

  const dotSize = 3.2

  return (
    <div
      className={cn(
        "absolute inset-0 pointer-events-none z-0 overflow-hidden transition-opacity duration-1000",
        isDimmed && "opacity-0"
      )}
    >
      <svg width="100%" height="100%">
        <defs>
          {gridType === "dots" ? (
            <>
              <pattern id="grid-minor-dots" x={0} y={0} width={minorSize} height={minorSize} patternUnits="userSpaceOnUse" patternTransform={`rotate(${hudRotation})`}>
                <circle cx={minorSize / 2} cy={minorSize / 2} r={dotSize * 0.45} fill={gridColor} opacity={minorOpacity * 0.7} />
              </pattern>
              <pattern id="grid-major-dots" x={0} y={0} width={majorSize} height={majorSize} patternUnits="userSpaceOnUse" patternTransform={`rotate(${hudRotation})`}>
                <circle cx={majorSize / 2} cy={majorSize / 2} r={dotSize * 0.9} fill={gridColor} opacity={majorOpacity * 0.8} />
              </pattern>
            </>
          ) : (
            <>
              <pattern id="grid-minor" x={0} y={0} width={minorSize} height={minorSize} patternUnits="userSpaceOnUse" patternTransform={`rotate(${hudRotation})`}>
                <path d={`M ${minorSize} 0 L 0 0 0 ${minorSize}`} fill="none" stroke={gridColor} strokeWidth={strokeW} opacity={minorOpacity} />
              </pattern>
              <pattern id="grid-major" x={0} y={0} width={majorSize} height={majorSize} patternUnits="userSpaceOnUse" patternTransform={`rotate(${hudRotation})`}>
                <path d={`M ${majorSize} 0 L 0 0 0 ${majorSize}`} fill="none" stroke={gridColor} strokeWidth={majorStrokeW} opacity={majorOpacity} />
              </pattern>
              <pattern id="grid-super" x={0} y={0} width={superSize} height={superSize} patternUnits="userSpaceOnUse" patternTransform={`rotate(${hudRotation})`}>
                <path d={`M ${superSize} 0 L 0 0 0 ${superSize}`} fill="none" stroke={gridColor} strokeWidth={superStrokeW} opacity={superOpacity} />
              </pattern>
            </>
          )}
        </defs>

        {gridType === "dots" ? (
          <>
            <rect width="100%" height="100%" fill="url(#grid-minor-dots)" />
            <rect width="100%" height="100%" fill="url(#grid-major-dots)" />
          </>
        ) : (
          <>
            <rect width="100%" height="100%" fill="url(#grid-minor)" />
            <rect width="100%" height="100%" fill="url(#grid-major)" />
            <rect width="100%" height="100%" fill="url(#grid-super)" />
          </>
        )}
      </svg>
    </div>
  )
}
