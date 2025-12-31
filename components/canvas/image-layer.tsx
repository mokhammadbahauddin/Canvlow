"use client"

import { useCanvasStore, Path, Layer } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"

export function ImageLayer() {
  const { paths, layers, selectedIds, setSelectedIds, tool, hoveredId, setHoveredId } = useCanvasStore()

  const renderImage = (path: Path, layerOpacity: number) => {
    if (path.type !== "image" || !path.src) return null

    const isSelected = selectedIds.includes(path.id)
    const isHovered = hoveredId === path.id
    const [point] = path.points
    const finalOpacity = (path.opacity ?? 1) * layerOpacity

    return (
      <g key={path.id}>
        {/* SVG NATIVE IMAGE with CSS Slicing */}
        <image
          href={path.src}
          xlinkHref={path.src}
          x={point.x}
          y={point.y}
          width={path.width}
          height={path.height}
          opacity={finalOpacity}
          preserveAspectRatio="none"
          style={{
            pointerEvents: tool === "select" ? "auto" : "none",
            cursor: tool === "select" ? "pointer" : "default",
            clipPath: path.clipPath ? `url(#clip-${path.id})` : 'none',
          }}
          onClick={(e) => {
            if (tool === "select") {
              e.stopPropagation()
              setSelectedIds([path.id])
            }
          }}
          onMouseEnter={() => setHoveredId(path.id)}
          onMouseLeave={() => setHoveredId(null)}
        />

        {/* Professional Selection Frame */}
        {(isSelected || isHovered) && (
          <rect
            x={point.x - 2}
            y={point.y - 2}
            width={(path.width || 0) + 4}
            height={(path.height || 0) + 4}
            fill="none"
            stroke={isSelected ? "var(--primary)" : "rgba(129, 140, 248, 0.3)"}
            strokeWidth={isSelected ? 2 : 1}
            strokeDasharray={isSelected ? "none" : "4 4"}
            className="pointer-events-none"
            rx={4}
          />
        )}
      </g>
    )
  }

  return (
    <g>
      {layers.map((layer: Layer) => {
        if (!layer.visible) return null
        return (
          <g key={layer.id}>
            {paths
              .filter((p: Path) => layer.paths.includes(p.id) && p.type === "image")
              .map((path: Path) => renderImage(path, layer.opacity ?? 1))}
          </g>
        )
      })}
    </g>
  )
}
