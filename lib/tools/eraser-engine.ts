import { Path, Point } from "@/lib/store/canvas-store"

/**
 * Eraser Engine - Professional-grade eraser with stroke and pixel modes
 * 
 * Stroke Mode: Erase entire stroke if ANY point intersects
 * Pixel Mode: Split strokes at intersection points (partially erase)
 */

export type EraserMode = "stroke" | "pixel"

interface Bounds {
    minX: number
    minY: number
    maxX: number
    maxY: number
}

/**
 * Calculate bounding box for a path
 */
function getPathBounds(path: Path): Bounds {
    let minX = Infinity, minY = Infinity
    let maxX = -Infinity, maxY = -Infinity

    path.points.forEach(pt => {
        minX = Math.min(minX, pt.x)
        minY = Math.min(minY, pt.y)
        maxX = Math.max(maxX, pt.x)
        maxY = Math.max(maxY, pt.y)
    })

    // Handle shapes with explicit width/height
    if (path.width && path.height && path.points[0]) {
        maxX = Math.max(maxX, path.points[0].x + path.width)
        maxY = Math.max(maxY, path.points[0].y + path.height)
    }

    return { minX, minY, maxX, maxY }
}

/**
 * Check if two bounding boxes intersect (quick rejection test)
 */
function boundsIntersect(a: Bounds, b: Bounds): boolean {
    return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY)
}

/**
 * Calculate distance between two points
 */
function distance(p1: Point, p2: Point): number {
    const dx = p2.x - p1.x
    const dy = p2.y - p1.y
    return Math.sqrt(dx * dx + dy * dy)
}

/**
 * Check if a point is within threshold distance of a line segment
 */
function pointNearSegment(
    point: Point,
    segStart: Point,
    segEnd: Point,
    threshold: number
): boolean {
    const dx = segEnd.x - segStart.x
    const dy = segEnd.y - segStart.y
    const lengthSq = dx * dx + dy * dy

    if (lengthSq === 0) {
        return distance(point, segStart) <= threshold
    }

    // Calculate projection of point onto line segment
    const t = Math.max(0, Math.min(1, (
        (point.x - segStart.x) * dx + (point.y - segStart.y) * dy
    ) / lengthSq))

    const projX = segStart.x + t * dx
    const projY = segStart.y + t * dy

    const distSq = (point.x - projX) ** 2 + (point.y - projY) ** 2
    return distSq <= threshold * threshold
}

/**
 * Check if eraser path intersects with target path
 */
function pathsIntersect(targetPath: Path, eraserPath: Point[], strokeWidth: number): boolean {
    const targetBounds = getPathBounds(targetPath)
    const eraserBounds = getPathBounds({ points: eraserPath } as Path)

    // Quick rejection test
    if (!boundsIntersect(targetBounds, eraserBounds)) {
        return false
    }

    // Threshold based on stroke widths
    const threshold = (targetPath.strokeWidth || 5) / 2 + strokeWidth / 2 + 5

    // Check each target segment against each eraser segment
    for (let i = 0; i < targetPath.points.length - 1; i++) {
        const targetStart = targetPath.points[i]
        const targetEnd = targetPath.points[i + 1]

        for (let j = 0; j < eraserPath.length; j++) {
            if (pointNearSegment(eraserPath[j], targetStart, targetEnd, threshold)) {
                return true
            }
        }
    }

    // Also check if target points are near eraser path
    for (let i = 0; i < eraserPath.length - 1; i++) {
        const eraserStart = eraserPath[i]
        const eraserEnd = eraserPath[i + 1]

        for (let j = 0; j < targetPath.points.length; j++) {
            if (pointNearSegment(targetPath.points[j], eraserStart, eraserEnd, threshold)) {
                return true
            }
        }
    }

    return false
}

/**
 * Split a path at intersection points (for pixel mode)
 * Returns array of path segments that don't intersect with eraser
 */
function splitPathAtIntersection(
    targetPath: Path,
    eraserPath: Point[],
    strokeWidth: number
): Path[] {
    const threshold = (targetPath.strokeWidth || 5) / 2 + strokeWidth / 2 + 5
    const segments: Path[] = []
    let currentSegment: Point[] = []

    for (let i = 0; i < targetPath.points.length; i++) {
        const point = targetPath.points[i]
        let isErased = false

        // Check if this point intersects with eraser path
        for (let j = 0; j < eraserPath.length - 1; j++) {
            if (pointNearSegment(point, eraserPath[j], eraserPath[j + 1], threshold)) {
                isErased = true
                break
            }
        }

        if (!isErased) {
            currentSegment.push(point)
        } else {
            // Point is erased - save current segment if it has enough points
            if (currentSegment.length >= 2) {
                segments.push({
                    ...targetPath,
                    id: `${targetPath.id}-split-${segments.length}`,
                    points: currentSegment
                })
            }
            currentSegment = []
        }
    }

    // Save final segment
    if (currentSegment.length >= 2) {
        segments.push({
            ...targetPath,
            id: `${targetPath.id}-split-${segments.length}`,
            points: currentSegment
        })
    }

    return segments
}

/**
 * Main eraser function - returns updated path array after erasing
 * 
 * @param paths - All canvas paths
 * @param eraserPath - Points of the eraser stroke
 * @param mode - "stroke" (erase entire stroke) or "pixel" (split at intersection)
 * @param strokeWidth - Width of eraser stroke
 */
export function getErasedPaths(
    paths: Path[],
    eraserPath: Point[],
    mode: EraserMode,
    strokeWidth: number = 10
): Path[] {
    if (eraserPath.length < 2) return paths

    if (mode === "stroke") {
        // Stroke mode: Remove entire paths that intersect
        return paths.filter(path => !pathsIntersect(path, eraserPath, strokeWidth))
    } else {
        // Pixel mode: Split paths at intersection
        return paths.flatMap(path => {
            if (pathsIntersect(path, eraserPath, strokeWidth)) {
                return splitPathAtIntersection(path, eraserPath, strokeWidth)
            }
            return [path]
        })
    }
}

/**
 * Helper: Get eraser mode from store or default
 */
export function getDefaultEraserMode(): EraserMode {
    if (typeof window === "undefined") return "stroke"

    const stored = localStorage.getItem("eraserMode")
    return (stored === "pixel" || stored === "stroke") ? stored : "stroke"
}

/**
 * Helper: Save eraser mode preference
 */
export function saveEraserMode(mode: EraserMode): void {
    if (typeof window === "undefined") return
    localStorage.setItem("eraserMode", mode)
}
