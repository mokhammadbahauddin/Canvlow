"use client"

import dynamic from "next/dynamic"
import { useCanvasStore, Path, Layer } from "@/lib/store/canvas-store"

const DocumentNode = dynamic(() => import("./document-node").then(mod => mod.DocumentNode), {
  ssr: false,
  loading: () => null
})

export function DocumentLayer() {
  const { paths = [], layers = [] } = useCanvasStore()

  return (
    <g>
      {(layers || []).map((layer: Layer) => {
        if (!layer.visible) return null
        return (
          <g key={layer.id} style={{ opacity: layer.opacity ?? 1 }}>
            {(paths || [])
              .filter((p: Path) => layer.paths.includes(p.id) && p.type === "document")
              .map((path: Path) => (
                <DocumentNode
                  key={path.id}
                  path={path}
                  layerOpacity={1} // Layer opacity is already applied to the parent group
                />
              ))}
          </g>
        )
      })}
    </g>
  )
}
