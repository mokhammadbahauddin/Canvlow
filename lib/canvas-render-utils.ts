import { getStroke } from "perfect-freehand"
import { Point } from "./store/canvas-store"

/**
 * Renders a path (stroke) to a 2D canvas context.
 * Used for Hybrid Rendering (rendering static paths to canvas to reduce DOM nodes).
 */
export function renderPathToCtx(
    ctx: CanvasRenderingContext2D,
    points: Point[],
    style: {
        color: string
        width: number
        opacity?: number
        brushStyle?: "solid" | "textured" | "airbrush" | "calligraphy"
        type?: string // 'pen', 'marker', etc.
    }
) {
    if (points.length === 0) return

    const { color, width, opacity = 1, brushStyle = "solid", type = "pen" } = style

    ctx.fillStyle = color
    // Marker uses multiply blend mode for highlighter effect
    ctx.globalCompositeOperation = type === "marker" ? "multiply" : "source-over"
    // Marker has fixed low opacity, others use path opacity
    ctx.globalAlpha = type === "marker" ? 0.4 : opacity

    // 1. Single Point (Dot)
    if (points.length === 1) {
        const p = points[0]
        // Simulate pressure for single point if available, else 0.5
        const pressure = (p as any).pressure ?? 0.5
        ctx.beginPath()
        ctx.arc(p.x, p.y, (width * pressure) / 2, 0, Math.PI * 2)
        ctx.fill()
        return
    }

    // 2. Compute Stroke Outline (Outline of the stroke shape)
    // We need to handle brush styles here

    let options: any = {
        size: width,
        thinning: 0.5,
        smoothing: 0.5,
        streamline: 0.5,
    }

    if (brushStyle === "calligraphy") {
        options = { ...options, thinning: 0.9, smoothing: 0.9, streamline: 0.6, simulatePressure: false }
    } else if (brushStyle === "airbrush") {
        // Airbrush logic is tricky on 2D canvas without heavy per-pixel work. 
        // For now, render as soft solid or just solid.
        // To do it properly, we might need a shadowBlur.
        ctx.shadowBlur = width
        ctx.shadowColor = color
    } else if (brushStyle === "textured") {
        // Textured often requires a pattern or noise. 
        // For MVP hybrid, we might skip complex texture or use a dash.
        options.smoothing = 0.4
    }

    const stroke = getStroke(points, options)

    // 3. Construct Path from Stroke Points
    if (stroke.length < 3) return

    ctx.beginPath()
    const [p0, ...rest] = stroke
    ctx.moveTo(p0[0], p0[1])

    for (const [x, y] of rest) {
        ctx.lineTo(x, y)
    }

    ctx.closePath()
    ctx.fill()

    // Reset context state
    ctx.shadowBlur = 0
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = 1
}
