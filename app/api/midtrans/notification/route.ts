import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { getMidtransTransactionStatus, midtransConfig } from "@/lib/midtrans"
import { createClient } from "@supabase/supabase-js"
import { webhookDeduplicator, isRedisConfigured } from "@/lib/rate-limit"

// Fallback in-memory deduplication (when Redis not configured)
const webhookProcessedFallback = new Map<string, number>()
const WEBHOOK_DEDUPE_WINDOW = 60 * 60 * 1000 // 1 hour

export async function POST(request: NextRequest) {
    const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || '',
        process.env.SUPABASE_SERVICE_ROLE_KEY || ''
    )

    try {
        const body = await request.json()

        // Midtrans sends these fields in notification
        const {
            order_id,
            status_code,
            gross_amount,
            signature_key,
            transaction_status,
            fraud_status,
            transaction_id
        } = body

        // SECURITY: Validate required fields exist
        if (!order_id || !status_code || !gross_amount || !signature_key) {
            console.error("Midtrans webhook: Missing required fields")
            return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
        }

        // SECURITY: Validate field types
        if (typeof order_id !== 'string' || typeof status_code !== 'string') {
            console.error("Midtrans webhook: Invalid field types")
            return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
        }

        // SECURITY: Prevent replay attacks (dedupe by transaction_id)
        if (transaction_id) {
            if (isRedisConfigured()) {
                // Use Redis for production deduplication
                const alreadyProcessed = await webhookDeduplicator.isProcessed(transaction_id)
                if (alreadyProcessed) {
                    console.log("Midtrans webhook: Duplicate transaction (Redis), ignoring")
                    return NextResponse.json({ status: "ok" })
                }
                await webhookDeduplicator.markProcessed(transaction_id, 3600) // 1 hour TTL
            } else {
                // Fallback to in-memory
                const processedAt = webhookProcessedFallback.get(transaction_id)
                if (processedAt && Date.now() - processedAt < WEBHOOK_DEDUPE_WINDOW) {
                    console.log("Midtrans webhook: Duplicate transaction, ignoring")
                    return NextResponse.json({ status: "ok" })
                }
                webhookProcessedFallback.set(transaction_id, Date.now())

                // Cleanup old entries periodically
                if (webhookProcessedFallback.size > 1000) {
                    const cutoff = Date.now() - WEBHOOK_DEDUPE_WINDOW
                    for (const [key, time] of webhookProcessedFallback.entries()) {
                        if (time < cutoff) webhookProcessedFallback.delete(key)
                    }
                }
            }
        }

        // SECURITY: Verify signature
        const expectedSignature = crypto
            .createHash("sha512")
            .update(`${order_id}${status_code}${gross_amount}${midtransConfig.serverKey}`)
            .digest("hex")

        if (signature_key !== expectedSignature) {
            console.error("Invalid Midtrans signature")
            return NextResponse.json({ error: "Invalid signature" }, { status: 403 })
        }

        // Extract user ID from order_id (format: INF-{userId}-{timestamp})
        const orderParts = order_id.split("-")
        const userIdPart = orderParts[1] // This is a partial user ID

        console.log(`Midtrans webhook: order=${order_id}, status=${transaction_status}`)

        // Handle different transaction statuses
        if (transaction_status === "capture" || transaction_status === "settlement") {
            // Payment successful
            if (fraud_status === "accept" || !fraud_status) {
                // Update user subscription in database
                const { error } = await supabaseAdmin
                    .from("user_subscriptions")
                    .upsert({
                        user_id_partial: userIdPart,
                        midtrans_order_id: order_id,
                        midtrans_transaction_id: transaction_id,
                        subscription_tier: "pro",
                        status: "active",
                        provider: "midtrans",
                        amount: parseInt(gross_amount),
                        currency: "IDR",
                        updated_at: new Date().toISOString(),
                    }, {
                        onConflict: "midtrans_order_id"
                    })

                if (error) {
                    console.error("Failed to update subscription:", error)
                }
            }
        } else if (transaction_status === "pending") {
            // Payment is pending (e.g., waiting for bank transfer)
            await supabaseAdmin
                .from("user_subscriptions")
                .upsert({
                    user_id_partial: userIdPart,
                    midtrans_order_id: order_id,
                    status: "pending",
                    provider: "midtrans",
                    updated_at: new Date().toISOString(),
                }, {
                    onConflict: "midtrans_order_id"
                })
        } else if (
            transaction_status === "deny" ||
            transaction_status === "cancel" ||
            transaction_status === "expire"
        ) {
            // Payment failed
            await supabaseAdmin
                .from("user_subscriptions")
                .update({
                    status: transaction_status,
                    updated_at: new Date().toISOString(),
                })
                .eq("midtrans_order_id", order_id)
        }

        // Midtrans expects 200 OK
        return NextResponse.json({ status: "ok" })
    } catch (error) {
        console.error("Midtrans webhook error:", error)
        return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 })
    }
}

// GET endpoint to check transaction status manually
export async function GET(request: NextRequest) {
    const orderId = request.nextUrl.searchParams.get("order_id")

    if (!orderId) {
        return NextResponse.json({ error: "Order ID required" }, { status: 400 })
    }

    try {
        const status = await getMidtransTransactionStatus(orderId)
        return NextResponse.json(status)
    } catch (error) {
        console.error("Failed to get transaction status:", error)
        return NextResponse.json({ error: "Failed to get status" }, { status: 500 })
    }
}
