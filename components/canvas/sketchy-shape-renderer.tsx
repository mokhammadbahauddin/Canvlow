"use client"

/**
 * SketchyShapeRenderer
 * Renders shapes with hand-drawn aesthetic using rough.js
 * Used when sketchyMode is enabled
 */

import React, { memo, useRef, useEffect, useMemo } from "react"
import { useCanvasStore, Path } from "@/lib/store/canvas-store"
import rough from "roughjs"
import type { Options } from "roughjs/bin/core"

interface SketchyShapeRendererProps {
    path: Path
    seed?: number
}

// Sketchy options based on stroke width
const getSketchyOptions = (strokeWidth: number, color: string, fill?: string | null): Options => {
    return {
        roughness: 1.2,
        bowing: 0.8,
        stroke: color,
        strokeWidth: Math.max(1, strokeWidth * 0.7),
        fill: fill || undefined,
        fillStyle: fill ? 'hachure' : undefined,
        fillWeight: Math.max(0.5, strokeWidth * 0.3),
        hachureAngle: -41,
        hachureGap: Math.max(4, strokeWidth * 1.5),
    }
}

export const SketchyShapeRenderer = memo(({ path, seed = 1 }: SketchyShapeRendererProps) => {
    const svgRef = useRef<SVGGElement>(null)
    const sketchyMode = useCanvasStore(s => s.sketchyMode)

    const strokeColor = path.color === "currentColor" ? "var(--foreground)" : path.color
    const fillColor = path.fill ? (path.fill === "currentColor" ? strokeColor : path.fill) : null

    // Generate sketchy elements
    useEffect(() => {
        if (!svgRef.current || !sketchyMode) return

        // Clear previous content
        while (svgRef.current.firstChild) {
            svgRef.current.removeChild(svgRef.current.firstChild)
        }

        // Create rough.js SVG instance
        const svg = svgRef.current.ownerSVGElement
        if (!svg) return

        const rc = rough.svg(svg)
        const options = getSketchyOptions(path.strokeWidth, strokeColor, fillColor)

        let element: SVGGElement | null = null

        switch (path.type) {
            case "rectangle": {
                const [start, end] = path.points
                const x = Math.min(start.x, end.x)
                const y = Math.min(start.y, end.y)
                const w = Math.abs(end.x - start.x)
                const h = Math.abs(end.y - start.y)
                element = rc.rectangle(x, y, w, h, { ...options, seed })
                break
            }

            case "circle": {
                const [start, end] = path.points
                const cx = (start.x + end.x) / 2
                const cy = (start.y + end.y) / 2
                const width = Math.abs(end.x - start.x)
                const height = Math.abs(end.y - start.y)
                element = rc.ellipse(cx, cy, width, height, { ...options, seed })
                break
            }

            case "triangle": {
                const [start, end] = path.points
                const x = Math.min(start.x, end.x)
                const y = Math.min(start.y, end.y)
                const w = Math.abs(end.x - start.x)
                const h = Math.abs(end.y - start.y)
                element = rc.polygon([
                    [x + w / 2, y],
                    [x + w, y + h],
                    [x, y + h]
                ], { ...options, seed })
                break
            }

            case "line": {
                const [start, end] = path.points
                element = rc.line(start.x, start.y, end.x, end.y, { ...options, seed })
                break
            }

            case "arrow": {
                const [start, end] = path.points
                const g = document.createElementNS("http://www.w3.org/2000/svg", "g")

                // Main line
                const line = rc.line(start.x, start.y, end.x, end.y, { ...options, seed })
                g.appendChild(line)

                // Arrowhead
                const angle = Math.atan2(end.y - start.y, end.x - start.x)
                const headLength = Math.max(12, path.strokeWidth * 4)
                const headAngle = Math.PI / 6

                const head1X = end.x - headLength * Math.cos(angle - headAngle)
                const head1Y = end.y - headLength * Math.sin(angle - headAngle)
                const head2X = end.x - headLength * Math.cos(angle + headAngle)
                const head2Y = end.y - headLength * Math.sin(angle + headAngle)

                const arrowHead = rc.polygon([
                    [end.x, end.y],
                    [head1X, head1Y],
                    [head2X, head2Y]
                ], { ...options, fill: strokeColor, seed: seed + 1 })
                g.appendChild(arrowHead)

                element = g
                break
            }

            case "path":
            case "bezier": {
                // Convert points to path data
                if (path.points.length < 2) break

                let d = `M ${path.points[0].x} ${path.points[0].y}`
                for (let i = 1; i < path.points.length; i++) {
                    d += ` L ${path.points[i].x} ${path.points[i].y}`
                }

                element = rc.path(d, { ...options, fill: 'none', seed })
                break
            }

            default:
                break
        }

        if (element && svgRef.current) {
            svgRef.current.appendChild(element)
        }
    }, [path, strokeColor, fillColor, sketchyMode, seed])

    // Render container
    return (
        <g
            ref={svgRef}
            opacity={path.opacity ?? 1}
            style={{
                transform: path.rotation ? `rotate(${path.rotation}deg)` : undefined,
                transformOrigin: 'center center',
            }}
        />
    )
})

SketchyShapeRenderer.displayName = "SketchyShapeRenderer"

/**
 * Wrapper component that decides between sketchy and normal rendering
 */
interface SketchyOrNormalProps {
    path: Path
    normalRenderer: React.ReactNode
}

export const SketchyOrNormal = memo(({ path, normalRenderer }: SketchyOrNormalProps) => {
    const sketchyMode = useCanvasStore(s => s.sketchyMode)

    // Only apply sketchy mode to shapes, not text, images, sticky notes, or frames
    const sketchyTypes = ["rectangle", "circle", "triangle", "line", "arrow", "path", "bezier"]
    const canBeSkitchy = sketchyTypes.includes(path.type)

    if (sketchyMode && canBeSkitchy && path.type !== "frame") {
        // Generate consistent seed from path id
        const seed = path.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
        return <SketchyShapeRenderer path={path} seed={seed} />
    }

    return <>{normalRenderer}</>
})

SketchyOrNormal.displayName = "SketchyOrNormal"
