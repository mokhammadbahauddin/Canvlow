"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"

export function GridLayer() {
  const { scale, showGrid, panX, panY } = useCanvasStore()

  if (!showGrid) return null

  const gridOpacity = Math.max(0.05, Math.min(0.15, scale * 0.1))
  const gridSpacing = 100 // Major grid
  const subSpacing = 20  // Minor grid

  return (
    <div className="absolute inset-0 pointer-events-none overflow-visible">
      <svg
        style={{
          width: "20000px",
          height: "20000px",
          left: "-10000px",
          top: "-10000px",
          position: "absolute",
          opacity: gridOpacity,
        }}
      >
        <defs>
          <pattern id="grid-minor" width={subSpacing} height={subSpacing} patternUnits="userSpaceOnUse">
            <path d={`M ${subSpacing} 0 L 0 0 0 ${subSpacing}`} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" />
          </pattern>
          <pattern id="grid-major" width={gridSpacing} height={gridSpacing} patternUnits="userSpaceOnUse">
            <rect width={gridSpacing} height={gridSpacing} fill="url(#grid-minor)" />
            <path d={`M ${gridSpacing} 0 L 0 0 0 ${gridSpacing}`} fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid-major)" />
        
        {/* Origin Axis */}
        <g transform="translate(10000, 10000)" opacity="0.5">
          <line x1="-10000" y1="0" x2="10000" y2="0" stroke="#3b82f6" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="0" y1="-10000" x2="0" y2="10000" stroke="#3b82f6" strokeWidth="1" strokeDasharray="4 4" />
        </g>
      </svg>

      {/* Coordinate Tooltip (Professional Concepts Detail) */}
      <div 
        className="fixed top-24 left-1/2 -translate-x-1/2 pro-panel px-3 py-1 opacity-20 pointer-events-none"
        style={{ transform: `translateX(-50%) translateY(${Math.min(20, scale * 10)}px)` }}
      >
        <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-tighter">
          X: {Math.round(-panX/scale)} Y: {Math.round(-panY/scale)}
        </span>
      </div>
    </div>
  )
}
