"use client"

import { Path } from "@/lib/store/canvas-store"
import { Infinity as InfinityIcon } from "lucide-react"

export function MiniPreview({ paths }: { paths: Path[] }) {
    if (!paths || paths.length === 0) return <div className="w-full h-full flex items-center justify-center opacity-10"><InfinityIcon size={48} /></div>
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    let hasValidPoints = false
    paths.forEach(p => {
        p.points.forEach(pt => {
            minX = Math.min(minX, pt.x); minY = Math.min(minY, pt.y)
            maxX = Math.max(maxX, pt.x); maxY = Math.max(maxY, pt.y)
            hasValidPoints = true
        })
        if (p.width && p.height) {
            const [start] = p.points
            if (start) {
                minX = Math.min(minX, start.x); minY = Math.min(minY, start.y)
                maxX = Math.max(maxX, start.x + p.width); maxY = Math.max(maxY, start.y + p.height)
                hasValidPoints = true
            }
        }
    })
    if (!hasValidPoints) return <div className="w-full h-full flex items-center justify-center opacity-10"><InfinityIcon size={48} /></div>
    const width = maxX - minX
    const height = maxY - minY
    const size = Math.max(width, height, 100)
    const padding = size * 0.2
    const viewBox = `${minX - padding} ${minY - padding} ${width + padding * 2} ${height + padding * 2}`
    return (
        <svg viewBox={viewBox} className="w-full h-full drop-shadow-xl overflow-visible" preserveAspectRatio="xMidYMid meet">
            {paths.map((path) => {
                const strokeColor = path.color === "currentColor" ? "var(--accent)" : path.color
                const sw = path.strokeWidth
                const commonProps = {
                    stroke: strokeColor,
                    strokeWidth: sw,
                    fill: path.fill || (path.closed ? `${strokeColor}33` : "none"),
                    opacity: path.opacity,
                    strokeLinecap: "round" as any,
                    strokeLinejoin: "round" as any,
                }
                const renderTransform = path.rotation ? `rotate(${path.rotation} ${path.points[0].x + (path.width || 0) / 2} ${path.points[0].y + (path.height || 0) / 2})` : undefined
                switch (path.type) {
                    case "path":
                    case "bezier": {
                        const d = path.points.reduce((acc, pt, i) => i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`, "")
                        return <path key={path.id} d={path.closed ? `${d} Z` : d} {...commonProps} transform={renderTransform} />
                    }
                    case "rectangle":
                    case "frame":
                    case "image":
                    case "document": {
                        const [s] = path.points
                        return <rect key={path.id} x={s.x} y={s.y} width={path.width} height={path.height} {...commonProps} rx={path.type === 'frame' ? 12 : 4} transform={renderTransform} />
                    }
                    case "circle": {
                        const [s, e] = path.points
                        const rx = Math.abs(e.x - s.x) / 2, ry = Math.abs(e.y - s.y) / 2
                        return <ellipse key={path.id} cx={(s.x + e.x) / 2} cy={(s.y + e.y) / 2} rx={rx} ry={ry} {...commonProps} transform={renderTransform} />
                    }
                    case "triangle": {
                        const [s, e] = path.points
                        const pts = `${(s.x + e.x) / 2},${s.y} ${s.x},${e.y} ${e.x},${e.y}`
                        return <polygon key={path.id} points={pts} {...commonProps} transform={renderTransform} />
                    }
                    case "line":
                    case "arrow": {
                        const [s, e] = path.points
                        return (
                            <g key={path.id} transform={renderTransform}>
                                <line x1={s.x} y1={s.y} x2={e.x} y2={e.y} {...commonProps} />
                                {path.type === "arrow" && (
                                    <path
                                        d={`M ${e.x - sw * 3} ${e.y - sw * 1.5} L ${e.x} ${e.y} L ${e.x - sw * 3} ${e.y + sw * 1.5}`}
                                        fill="none" stroke={strokeColor} strokeWidth={sw}
                                    />
                                )}
                            </g>
                        )
                    }
                    case "sticky": {
                        const [s] = path.points
                        return <rect key={path.id} x={s.x} y={s.y} width={path.width} height={path.height} fill={path.color} stroke="none" opacity={0.9} rx={4} transform={renderTransform} />
                    }
                    case "text": {
                        const [s] = path.points
                        return <rect key={path.id} x={s.x} y={s.y} width={size / 3} height={sw * 2} fill={strokeColor} opacity={0.3} rx={2} transform={renderTransform} />
                    }
                    default: return null
                }
            })}
        </svg>
    )
}
