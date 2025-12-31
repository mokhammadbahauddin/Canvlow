import { getStroke } from "perfect-freehand"

/**
 * Smart Line Correction Engine
 * Auto-fixes wobbly mouse strokes into clean geometry
 */

interface Point {
    x: number
    y: number
    pressure?: number
}

/**
 * Ramer-Douglas-Peucker Algorithm for Polyline Simplification
 * Reduces the number of points in a curve that is approximated by a series of points.
 */
export function simplifyPath(points: Point[], tolerance: number): Point[] {
    if (points.length <= 2) return points

    const sqTolerance = tolerance * tolerance
    return simplifyDPStep(points, 0, points.length - 1, sqTolerance)
}

function simplifyDPStep(points: Point[], first: number, last: number, sqTolerance: number): Point[] {
    let maxSqDist = sqTolerance
    let index = 0

    for (let i = first + 1; i < last; i++) {
        const sqDist = getSqSegDist(points[i], points[first], points[last])
        if (sqDist > maxSqDist) {
            index = i
            maxSqDist = sqDist
        }
    }

    if (maxSqDist > sqTolerance) {
        if (index - first > 1) {
            const simplifiedFirst = simplifyDPStep(points, first, index, sqTolerance)
            const simplifiedLast = simplifyDPStep(points, index, last, sqTolerance)
            return simplifiedFirst.concat(simplifiedLast.slice(1))
        }
    }

    return [points[first], points[last]]
}

function getSqSegDist(p: Point, p1: Point, p2: Point): number {
    let x = p1.x
    let y = p1.y
    let dx = p2.x - x
    let dy = p2.y - y

    if (dx !== 0 || dy !== 0) {
        const t = ((p.x - x) * dx + (p.y - y) * dy) / (dx * dx + dy * dy)
        if (t > 1) {
            x = p2.x
            y = p2.y
        } else if (t > 0) {
            x += dx * t
            y += dy * t
        }
    }

    dx = p.x - x
    dy = p.y - y

    return dx * dx + dy * dy
}

/**
 * Fit a bezier curve to a set of points (Simple Catmull-Rom like smoothing)
 * For MVP, we'll use the perfect-freehand getStroke which handles this visually,
 * but this function can physically alter the path data points for SVG storage.
 * 
 * For this implementation, we rely on the simplification (RDP) to remove the "wobble",
 * and then let the renderer interpolate smooth curves between the remaining key points.
 */
export function correctPath(points: Point[], correctionLevel: number): Point[] {
    // Correction Level 0-10
    // 0 = No correction
    // 5 = Moderate (remove small jitters)
    // 10 = Strong (abstract shapes)

    if (correctionLevel === 0) return points

    // Map 0-10 to tolerance values
    // Tolerance is roughly pixel distance variance allowed
    // Level 1 = 0.5px, Level 5 = 2.5px, Level 10 = 10px
    const tolerance = correctionLevel === 10 ? 10 : correctionLevel * 0.8

    // 1. Simplify
    const simplified = simplifyPath(points, tolerance)

    // 2. If we reduced points significantly, we might want to reinject standard bezier control points
    // But usually, simplified points + perfect-freehand is enough.

    return simplified
}
