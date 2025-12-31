/**
 * Sketchy Rendering Utility
 * Uses rough.js to render shapes and strokes with a hand-drawn aesthetic
 */

import rough from 'roughjs'
import type { RoughCanvas } from 'roughjs/bin/canvas'
import type { RoughSVG } from 'roughjs/bin/svg'
import type { Options } from 'roughjs/bin/core'

// Default sketchy options for a hand-drawn look
const DEFAULT_SKETCHY_OPTIONS: Options = {
    roughness: 1.5,      // How sketchy the lines are (0 = smooth, 3 = very rough)
    bowing: 1,           // How much lines bow/curve
    strokeWidth: 1.5,
    fillStyle: 'hachure', // Fill style: 'hachure', 'solid', 'zigzag', 'cross-hatch', 'dots'
    fillWeight: 0.5,     // Weight of fill lines
    hachureAngle: -41,   // Angle of hachure lines
    hachureGap: 4,       // Gap between hachure lines
    seed: 1,             // Seed for randomness (consistent redraw)
}

// ═══════════════════════════════════════════════════════════════════════════
// SVG RENDERING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Create a rough.js SVG renderer
 */
export function createSketchySVG(svg: SVGSVGElement): RoughSVG {
    return rough.svg(svg)
}

/**
 * Render a line in sketchy style
 */
export function sketchyLine(
    rc: RoughSVG,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    strokeWidth: number = 2,
    options: Partial<Options> = {}
): SVGGElement {
    return rc.line(x1, y1, x2, y2, {
        ...DEFAULT_SKETCHY_OPTIONS,
        stroke: color,
        strokeWidth: strokeWidth * 0.8,
        ...options,
    })
}

/**
 * Render a rectangle in sketchy style
 */
export function sketchyRectangle(
    rc: RoughSVG,
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
    fill: string | null = null,
    strokeWidth: number = 2,
    options: Partial<Options> = {}
): SVGGElement {
    return rc.rectangle(x, y, width, height, {
        ...DEFAULT_SKETCHY_OPTIONS,
        stroke: color,
        strokeWidth: strokeWidth * 0.8,
        fill: fill || undefined,
        ...options,
    })
}

/**
 * Render a circle/ellipse in sketchy style
 */
export function sketchyEllipse(
    rc: RoughSVG,
    cx: number,
    cy: number,
    width: number,
    height: number,
    color: string,
    fill: string | null = null,
    strokeWidth: number = 2,
    options: Partial<Options> = {}
): SVGGElement {
    return rc.ellipse(cx, cy, width, height, {
        ...DEFAULT_SKETCHY_OPTIONS,
        stroke: color,
        strokeWidth: strokeWidth * 0.8,
        fill: fill || undefined,
        ...options,
    })
}

/**
 * Render a path/curve in sketchy style
 */
export function sketchyPath(
    rc: RoughSVG,
    pathData: string,
    color: string,
    strokeWidth: number = 2,
    options: Partial<Options> = {}
): SVGGElement {
    return rc.path(pathData, {
        ...DEFAULT_SKETCHY_OPTIONS,
        stroke: color,
        strokeWidth: strokeWidth * 0.8,
        fill: 'none',
        ...options,
    })
}

/**
 * Render a polygon in sketchy style
 */
export function sketchyPolygon(
    rc: RoughSVG,
    points: Array<[number, number]>,
    color: string,
    fill: string | null = null,
    strokeWidth: number = 2,
    options: Partial<Options> = {}
): SVGGElement {
    return rc.polygon(points, {
        ...DEFAULT_SKETCHY_OPTIONS,
        stroke: color,
        strokeWidth: strokeWidth * 0.8,
        fill: fill || undefined,
        ...options,
    })
}

/**
 * Render an arrow in sketchy style
 */
export function sketchyArrow(
    rc: RoughSVG,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    strokeWidth: number = 2,
    options: Partial<Options> = {}
): SVGGElement {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g')

    // Main line
    const line = rc.line(x1, y1, x2, y2, {
        ...DEFAULT_SKETCHY_OPTIONS,
        stroke: color,
        strokeWidth: strokeWidth * 0.8,
        ...options,
    })
    g.appendChild(line)

    // Arrow head
    const angle = Math.atan2(y2 - y1, x2 - x1)
    const headLength = Math.max(15, strokeWidth * 4)
    const headAngle = Math.PI / 6 // 30 degrees

    const head1X = x2 - headLength * Math.cos(angle - headAngle)
    const head1Y = y2 - headLength * Math.sin(angle - headAngle)
    const head2X = x2 - headLength * Math.cos(angle + headAngle)
    const head2Y = y2 - headLength * Math.sin(angle + headAngle)

    const arrowHead = rc.polygon(
        [[x2, y2], [head1X, head1Y], [head2X, head2Y]],
        {
            ...DEFAULT_SKETCHY_OPTIONS,
            stroke: color,
            strokeWidth: strokeWidth * 0.8,
            fill: color,
            ...options,
        }
    )
    g.appendChild(arrowHead)

    return g
}

// ═══════════════════════════════════════════════════════════════════════════
// CANVAS RENDERING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Create a rough.js Canvas renderer
 */
export function createSketchyCanvas(canvas: HTMLCanvasElement): RoughCanvas {
    return rough.canvas(canvas)
}

/**
 * Convert points array to path data string for sketchy rendering
 */
export function pointsToPathData(points: Array<{ x: number; y: number }>): string {
    if (points.length === 0) return ''

    let d = `M ${points[0].x} ${points[0].y}`

    for (let i = 1; i < points.length; i++) {
        d += ` L ${points[i].x} ${points[i].y}`
    }

    return d
}

/**
 * Convert points array to smooth curve path data (Catmull-Rom style)
 */
export function pointsToSmoothPathData(points: Array<{ x: number; y: number }>): string {
    if (points.length < 2) return ''
    if (points.length === 2) {
        return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`
    }

    let d = `M ${points[0].x} ${points[0].y}`

    // Use quadratic bezier curves for smooth connections
    for (let i = 1; i < points.length - 1; i++) {
        const xc = (points[i].x + points[i + 1].x) / 2
        const yc = (points[i].y + points[i + 1].y) / 2
        d += ` Q ${points[i].x} ${points[i].y} ${xc} ${yc}`
    }

    // End at the last point
    const last = points[points.length - 1]
    const secondLast = points[points.length - 2]
    d += ` Q ${secondLast.x} ${secondLast.y} ${last.x} ${last.y}`

    return d
}

// ═══════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get sketchy options with custom roughness level
 */
export function getSketchyOptions(
    roughness: 'light' | 'medium' | 'heavy' = 'medium'
): Options {
    const levels = {
        light: { roughness: 0.8, bowing: 0.5 },
        medium: { roughness: 1.5, bowing: 1 },
        heavy: { roughness: 2.5, bowing: 2 },
    }

    return {
        ...DEFAULT_SKETCHY_OPTIONS,
        ...levels[roughness],
    }
}

/**
 * Generate a random seed for consistent sketchy rendering
 */
export function generateSketchySeed(): number {
    return Math.floor(Math.random() * 2147483647)
}
