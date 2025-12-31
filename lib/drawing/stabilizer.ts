/**
 * Stroke Stabilization Engine
 * Makes mouse drawing feel like stylus/tablet
 * 
 * Algorithm: Exponential Moving Average + Prediction
 */

export interface StabilizationSettings {
    enabled: boolean
    strength: number // 0-10 (0=off, 10=maximum smoothing)
    velocityPressure: boolean // Simulate pressure from speed
    velocityDirection: 'normal' | 'inverted' // Slow=thick or Slow=thin
    velocitySensitivity: 'low' | 'medium' | 'high'
}

export const DEFAULT_STABILIZATION: StabilizationSettings = {
    enabled: true,
    strength: 5,
    velocityPressure: true,
    velocityDirection: 'normal',
    velocitySensitivity: 'medium'
}

interface Point {
    x: number
    y: number
}

interface StrokePoint extends Point {
    pressure: number
    timestamp: number
}

/**
 * Stabilizer class for real-time stroke smoothing
 */
export class StrokeStabilizer {
    private settings: StabilizationSettings
    private lastSmoothed: Point | null = null
    private pointHistory: StrokePoint[] = []
    private lastTimestamp: number = 0

    constructor(settings: StabilizationSettings = DEFAULT_STABILIZATION) {
        this.settings = settings
    }

    /**
     * Update settings
     */
    setSettings(settings: Partial<StabilizationSettings>) {
        this.settings = { ...this.settings, ...settings }
    }

    /**
     * Reset for new stroke
     */
    reset() {
        this.lastSmoothed = null
        this.pointHistory = []
        this.lastTimestamp = 0
    }

    /**
     * Stabilize a point using Exponential Moving Average
     */
    stabilize(rawPoint: Point): Point {
        if (!this.settings.enabled || this.settings.strength === 0) {
            this.lastSmoothed = rawPoint
            return rawPoint
        }

        if (!this.lastSmoothed) {
            this.lastSmoothed = rawPoint
            return rawPoint
        }

        // Calculate stabilization factor (0.1 = max smooth, 1 = no smooth)
        const factor = Math.max(0.1, 1 - (this.settings.strength / 10))

        const smoothed = {
            x: Math.fround(this.lastSmoothed.x + (rawPoint.x - this.lastSmoothed.x) * factor),
            y: Math.fround(this.lastSmoothed.y + (rawPoint.y - this.lastSmoothed.y) * factor)
        }

        this.lastSmoothed = smoothed
        return smoothed
    }

    /**
     * Calculate simulated pressure from velocity
     */
    calculateVelocityPressure(currentPoint: Point, timestamp: number): number {
        if (!this.settings.velocityPressure) {
            return 0.5 // Default middle pressure
        }

        const lastPoint = this.pointHistory[this.pointHistory.length - 1]

        if (!lastPoint || timestamp === this.lastTimestamp) {
            return 0.5
        }

        // Calculate velocity (pixels per millisecond)
        const dx = currentPoint.x - lastPoint.x
        const dy = currentPoint.y - lastPoint.y
        const distance = Math.sqrt(dx * dx + dy * dy)
        const timeDelta = Math.max(1, timestamp - lastPoint.timestamp)
        const velocity = distance / timeDelta

        // Sensitivity thresholds
        const maxVelocity = this.settings.velocitySensitivity === 'high' ? 0.5
            : this.settings.velocitySensitivity === 'medium' ? 1.0
                : 2.0

        // Normalize to 0-1
        const normalized = Math.min(velocity / maxVelocity, 1)

        // Apply direction
        const pressure = this.settings.velocityDirection === 'normal'
            ? 1 - normalized  // Slow = thick (high pressure)
            : normalized      // Slow = thin (low pressure)

        // Clamp to reasonable range (0.2-0.9) to avoid extremes
        return Math.max(0.2, Math.min(0.9, pressure))
    }

    /**
     * Process a raw point and return stabilized point with pressure
     */
    process(rawPoint: Point, timestamp: number = Date.now()): StrokePoint {
        const smoothed = this.stabilize(rawPoint)
        const pressure = this.calculateVelocityPressure(rawPoint, timestamp)

        const result: StrokePoint = {
            x: smoothed.x,
            y: smoothed.y,
            pressure,
            timestamp
        }

        // Store for velocity calculation
        this.pointHistory.push(result)

        // Keep only last 10 points for performance
        if (this.pointHistory.length > 10) {
            this.pointHistory.shift()
        }

        this.lastTimestamp = timestamp

        return result
    }

    /**
     * Get current distance from raw cursor to stabilized position
     * Useful for showing "lag indicator" in UI
     */
    getLagDistance(rawPoint: Point): number {
        if (!this.lastSmoothed) return 0

        const dx = rawPoint.x - this.lastSmoothed.x
        const dy = rawPoint.y - this.lastSmoothed.y
        return Math.sqrt(dx * dx + dy * dy)
    }
}

/**
 * Create a stabilizer with default settings
 */
export function createStabilizer(settings?: Partial<StabilizationSettings>): StrokeStabilizer {
    return new StrokeStabilizer({ ...DEFAULT_STABILIZATION, ...settings })
}
