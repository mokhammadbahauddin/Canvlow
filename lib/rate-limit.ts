import { Redis } from '@upstash/redis'
import { Ratelimit } from '@upstash/ratelimit'

// Initialize Redis client from environment variables
// In production, set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL || '',
    token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
})

// Check if Redis is configured
export const isRedisConfigured = () => {
    return !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)
}

/**
 * Rate Limiter for Payment Routes
 * 5 requests per minute per user (stricter for financial operations)
 */
export const paymentRateLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, '1 m'),
    analytics: true,
    prefix: 'ratelimit:payment',
})

/**
 * Rate Limiter for API Routes
 * 20 requests per minute per user (general API)
 */
export const apiRateLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(20, '1 m'),
    analytics: true,
    prefix: 'ratelimit:api',
})

/**
 * Rate Limiter for Cloud Sync
 * 10 requests per minute per project (prevent spam saves)
 */
export const syncRateLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, '1 m'),
    analytics: true,
    prefix: 'ratelimit:sync',
})

/**
 * Webhook Deduplication
 * Prevents replay attacks by tracking processed transaction IDs
 */
export const webhookDeduplicator = {
    async isProcessed(transactionId: string): Promise<boolean> {
        const key = `webhook:processed:${transactionId}`
        const exists = await redis.exists(key)
        return exists === 1
    },

    async markProcessed(transactionId: string, ttlSeconds: number = 3600): Promise<void> {
        const key = `webhook:processed:${transactionId}`
        await redis.set(key, '1', { ex: ttlSeconds })
    }
}

/**
 * Fallback in-memory rate limiter (when Redis is not configured)
 * Used in development or when Upstash is not set up
 */
const fallbackMap = new Map<string, { count: number; resetTime: number }>()

export function fallbackRateLimit(
    identifier: string,
    limit: number = 10,
    windowMs: number = 60000
): { success: boolean; remaining: number } {
    const now = Date.now()
    const record = fallbackMap.get(identifier)

    if (!record || now > record.resetTime) {
        fallbackMap.set(identifier, { count: 1, resetTime: now + windowMs })
        return { success: true, remaining: limit - 1 }
    }

    if (record.count >= limit) {
        return { success: false, remaining: 0 }
    }

    record.count++
    return { success: true, remaining: limit - record.count }
}

/**
 * Unified rate limit check
 * Uses Redis if configured, falls back to in-memory otherwise
 */
export async function checkRateLimit(
    identifier: string,
    type: 'payment' | 'api' | 'sync' = 'api'
): Promise<{ success: boolean; remaining: number }> {
    if (!isRedisConfigured()) {
        // Fallback to in-memory rate limiting
        const limits = { payment: 5, api: 20, sync: 10 }
        return fallbackRateLimit(identifier, limits[type])
    }

    const limiter = type === 'payment'
        ? paymentRateLimiter
        : type === 'sync'
            ? syncRateLimiter
            : apiRateLimiter

    const result = await limiter.limit(identifier)
    return {
        success: result.success,
        remaining: result.remaining
    }
}
