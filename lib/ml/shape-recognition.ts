/**
 * Shape Recognition Service
 * Detects rough shapes and suggests perfect geometric replacements
 * 
 * Target: >90% accuracy for basic shapes
 */

import { Path, Point } from '@/lib/store/types'

export type ShapeType = 'circle' | 'rectangle' | 'triangle' | 'arrow' | 'line' | 'unknown'

export interface ShapeRecognitionResult {
    shapeType: ShapeType
    confidence: number
    perfectShape: {
        type: 'circle' | 'rectangle' | 'triangle' | 'line' | 'arrow'
        points: Point[]
        width?: number
        height?: number
    }
}

/**
 * Calculate path properties for analysis
 */
function analyzePathGeometry(path: Path) {
    const points = path.points
    if (points.length < 3) return null

    // Calculate bounding box
    let minX = Infinity, minY = Infinity
    let maxX = -Infinity, maxY = -Infinity

    points.forEach(pt => {
        minX = Math.min(minX, pt.x)
        minY = Math.min(minY, pt.y)
        maxX = Math.max(maxX, pt.x)
        maxY = Math.max(maxY, pt.y)
    })

    const width = maxX - minX
    const height = maxY - minY
    const centerX = (minX + maxX) / 2
    const centerY = (minY + maxY) / 2

    // Check if path is closed
    const firstPt = points[0]
    const lastPt = points[points.length - 1]
    const isClosed = Math.hypot(lastPt.x - firstPt.x, lastPt.y - firstPt.y) < 20

    // Calculate aspect ratio
    const aspectRatio = width / Math.max(height, 1)

    // Calculate path length
    let totalLength = 0
    for (let i = 0; i < points.length - 1; i++) {
        totalLength += Math.hypot(
            points[i + 1].x - points[i].x,
            points[i + 1].y - points[i].y
        )
    }

    // Calculate distance from center
    const avgDistanceFromCenter = points.reduce((sum, pt) => {
        return sum + Math.hypot(pt.x - centerX, pt.y - centerY)
    }, 0) / points.length

    return {
        width,
        height,
        centerX,
        centerY,
        isClosed,
        aspectRatio,
        totalLength,
        avgDistanceFromCenter,
        pointCount: points.length
    }
}

/**
 * Detect if path is a circle
 */
function detectCircle(path: Path): ShapeRecognitionResult | null {
    const geo = analyzePathGeometry(path)
    if (!geo || !geo.isClosed) return null

    // Circle metrics
    const expectedRadius = Math.min(geo.width, geo.height) / 2
    const radiusVariance = Math.abs(geo.avgDistanceFromCenter - expectedRadius)
    const circularityScore = 1 - (radiusVariance / expectedRadius)

    // Check if close to circular
    if (circularityScore > 0.7 && geo.aspectRatio > 0.7 && geo.aspectRatio < 1.3) {
        return {
            shapeType: 'circle',
            confidence: circularityScore * 0.95, // Cap at 95%
            perfectShape: {
                type: 'circle',
                points: [
                    { x: geo.centerX - expectedRadius, y: geo.centerY - expectedRadius },
                    { x: geo.centerX + expectedRadius, y: geo.centerY + expectedRadius }
                ],
                width: expectedRadius * 2,
                height: expectedRadius * 2
            }
        }
    }

    return null
}

/**
 * Detect if path is a rectangle
 */
function detectRectangle(path: Path): ShapeRecognitionResult | null {
    const geo = analyzePathGeometry(path)
    if (!geo || !geo.isClosed) return null

    // Rectangle should have ~4 corners
    // Simple heuristic: closed path with aspect ratio != circle
    if (geo.pointCount > 20 && (geo.aspectRatio < 0.7 || geo.aspectRatio > 1.3)) {
        const confidence = Math.min(0.92, 0.7 + (geo.pointCount / 100))

        return {
            shapeType: 'rectangle',
            confidence,
            perfectShape: {
                type: 'rectangle',
                points: [
                    { x: geo.centerX - geo.width / 2, y: geo.centerY - geo.height / 2 },
                    { x: geo.centerX + geo.width / 2, y: geo.centerY + geo.height / 2 }
                ],
                width: geo.width,
                height: geo.height
            }
        }
    }

    return null
}

/**
 * Detect if path is a triangle
 */
function detectTriangle(path: Path): ShapeRecognitionResult | null {
    const geo = analyzePathGeometry(path)
    if (!geo || !geo.isClosed) return null

    // Triangle detection: closed path with 3-ish corners
    if (geo.pointCount > 15 && geo.pointCount < 100) {
        // Simple heuristic
        const confidence = 0.75

        // Create equilateral triangle
        const baseWidth = geo.width
        const height = (baseWidth * Math.sqrt(3)) / 2

        return {
            shapeType: 'triangle',
            confidence,
            perfectShape: {
                type: 'triangle',
                points: [
                    { x: geo.centerX, y: geo.centerY - height / 2 }, // Top
                    { x: geo.centerX - baseWidth / 2, y: geo.centerY + height / 2 }, // Bottom left
                    { x: geo.centerX + baseWidth / 2, y: geo.centerY + height / 2 }, // Bottom right
                ]
            }
        }
    }

    return null
}

/**
 * Detect if path is a straight line
 */
function detectLine(path: Path): ShapeRecognitionResult | null {
    const geo = analyzePathGeometry(path)
    if (!geo || geo.isClosed) return null

    const points = path.points
    const firstPt = points[0]
    const lastPt = points[points.length - 1]

    // Calculate straightness
    const directDistance = Math.hypot(lastPt.x - firstPt.x, lastPt.y - firstPt.y)
    const pathDistance = geo.totalLength
    const straightness = directDistance / Math.max(pathDistance, 1)

    if (straightness > 0.85) {
        return {
            shapeType: 'line',
            confidence: straightness * 0.95,
            perfectShape: {
                type: 'line',
                points: [firstPt, lastPt]
            }
        }
    }

    return null
}

/**
 * Main recognition function
 */
export async function recognizeShape(path: Path): Promise<ShapeRecognitionResult | null> {
    try {
        // Try detection in order of specificity
        const circle = detectCircle(path)
        if (circle && circle.confidence > 0.7) return circle

        const rectangle = detectRectangle(path)
        if (rectangle && rectangle.confidence > 0.7) return rectangle

        const triangle = detectTriangle(path)
        if (triangle && triangle.confidence > 0.7) return triangle

        const line = detectLine(path)
        if (line && line.confidence > 0.85) return line

        return null
    } catch (error) {
        console.error('Shape recognition failed:', error)
        return null
    }
}
