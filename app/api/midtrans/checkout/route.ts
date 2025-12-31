import { NextRequest, NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { createMidtransTransaction, MIDTRANS_PRICES, midtransConfig } from "@/lib/midtrans"
import { checkRateLimit } from "@/lib/rate-limit"

// SECURITY: Input sanitization
function sanitizeString(input: unknown, maxLength: number = 100): string {
    if (typeof input !== 'string') return ''
    return input.slice(0, maxLength).replace(/[<>'"&]/g, '')
}

function sanitizeEmail(input: unknown): string {
    if (typeof input !== 'string') return ''
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    const sanitized = input.slice(0, 254).toLowerCase().trim()
    return emailRegex.test(sanitized) ? sanitized : ''
}

function sanitizePhone(input: unknown): string | undefined {
    if (typeof input !== 'string') return undefined
    // Only allow digits, +, -, spaces
    return input.slice(0, 20).replace(/[^\d+\-\s]/g, '') || undefined
}

export async function POST(request: NextRequest) {
    try {
        // SECURITY: Verify authentication
        const { userId } = await auth()
        if (!userId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        // SECURITY: Rate limiting (Redis-backed)
        const rateLimit = await checkRateLimit(userId, 'payment')
        if (!rateLimit.success) {
            return NextResponse.json(
                { error: "Too many requests. Please try again later." },
                { status: 429 }
            )
        }

        // SECURITY: Check if Midtrans is configured
        if (!midtransConfig.serverKey) {
            return NextResponse.json(
                { error: "Payment gateway not configured" },
                { status: 503 }
            )
        }

        const body = await request.json()
        const { priceId, customerName, customerEmail, customerPhone } = body

        // SECURITY: Validate and sanitize inputs
        const validPriceIds = ['monthly', 'yearly']
        if (!priceId || !validPriceIds.includes(priceId)) {
            return NextResponse.json({ error: "Invalid price ID" }, { status: 400 })
        }

        const price = priceId === "monthly"
            ? MIDTRANS_PRICES.ACADEMIC_PRO_MONTHLY
            : MIDTRANS_PRICES.ACADEMIC_PRO_YEARLY

        if (!price) {
            return NextResponse.json({ error: "Invalid price ID" }, { status: 400 })
        }

        // Generate unique order ID
        const orderId = `INF-${userId.slice(-8)}-${Date.now()}`

        // Create Midtrans transaction with sanitized inputs
        const snapResponse = await createMidtransTransaction({
            orderId,
            grossAmount: price.price,
            customerName: sanitizeString(customerName, 50) || "Customer",
            customerEmail: sanitizeEmail(customerEmail) || "",
            customerPhone: sanitizePhone(customerPhone),
            itemDetails: [
                {
                    id: price.id,
                    name: price.name,
                    price: price.price,
                    quantity: 1,
                },
            ],
        })

        return NextResponse.json({
            token: snapResponse.token,
            redirect_url: snapResponse.redirect_url,
            orderId,
        })
    } catch (error) {
        console.error("Midtrans checkout error:", error)
        // SECURITY: Don't expose internal error details
        return NextResponse.json(
            { error: "Failed to create payment" },
            { status: 500 }
        )
    }
}
