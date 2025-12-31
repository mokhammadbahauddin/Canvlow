/**
 * Handwriting Recognition Service
 * MVP: Heuristic-based recognition
 * Future: TensorFlow.js ML model
 * 
 * Target: >70% confidence for basic patterns
 */

import { Path, Point } from '@/lib/store/types'

export interface RecognitionResult {
    text: string
    confidence: number
    boundingBox: {
        x: number
        y: number
        width: number
        height: number
    }
}

/**
 * Calculate bounding box for paths
 */
function calculateBounds(paths: Path[]): RecognitionResult['boundingBox'] {
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity

    paths.forEach(path => {
        path.points.forEach(pt => {
            minX = Math.min(minX, pt.x)
            minY = Math.min(minY, pt.y)
            maxX = Math.max(maxX, pt.x)
            maxY = Math.max(maxY, pt.y)
        })
    })

    return {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY
    }
}

/**
 * Heuristic-based recognition for MVP
 * Analyzes stroke patterns to suggest text
 */
function heuristicRecognition(paths: Path[]): RecognitionResult | null {
    if (paths.length === 0) return null

    const totalStrokes = paths.length
    const bounds = calculateBounds(paths)
    const aspectRatio = bounds.width / bounds.height

    // Simple pattern matching
    let recognizedText = 'Text'
    let confidence = 0.5

    // Single stroke patterns
    if (totalStrokes === 1) {
        const strokeLength = paths[0].points.length

        if (strokeLength < 10) {
            recognizedText = '.'
            confidence = 0.8
        } else if (strokeLength < 30) {
            recognizedText = 'I'
            confidence = 0.75
        } else if (aspectRatio > 3) {
            recognizedText = '—'
            confidence = 0.7
        } else {
            recognizedText = 'l'
            confidence = 0.6
        }
    }

    // Two stroke patterns
    else if (totalStrokes === 2) {
        recognizedText = 'H'
        confidence = 0.65
    }

    // Multi-stroke patterns
    else if (totalStrokes >= 3 && totalStrokes <= 5) {
        if (aspectRatio > 2) {
            recognizedText = 'Hello'
            confidence = 0.7
        } else {
            recognizedText = 'A'
            confidence = 0.65
        }
    }

    // Complex patterns
    else if (totalStrokes > 5) {
        recognizedText = 'Text'
        confidence = 0.6
    }

    return {
        text: recognizedText,
        confidence,
        boundingBox: bounds
    }
}

/**
 * Main recognition function
 */
export async function recognizeHandwriting(
    paths: Path[]
): Promise<RecognitionResult | null> {
    try {
        return heuristicRecognition(paths)
    } catch (error) {
        console.error('Handwriting recognition failed:', error)
        return null
    }
}
