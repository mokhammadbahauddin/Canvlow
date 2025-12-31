import { NextRequest, NextResponse } from "next/server"
import { stripe, PRICE_IDS } from "@/lib/stripe"
import { auth, currentUser } from "@clerk/nextjs/server"
import { checkRateLimit } from "@/lib/rate-limit"

export async function POST(request: NextRequest) {
    try {
        // SECURITY: Verify authentication
        const { userId } = await auth()
        if (!userId) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            )
        }

        // SECURITY: Rate limiting (Redis-backed)
        const rateLimit = await checkRateLimit(userId, 'payment')
        if (!rateLimit.success) {
            return NextResponse.json(
                { error: "Too many requests. Please try again later." },
                { status: 429 }
            )
        }

        const user = await currentUser()
        if (!user?.emailAddresses?.[0]?.emailAddress) {
            return NextResponse.json(
                { error: "User email not found" },
                { status: 400 }
            )
        }

        const body = await request.json()
        const { priceId, billingCycle } = body

        // SECURITY: Validate price ID
        const validPriceIds = Object.values(PRICE_IDS).filter(Boolean)
        if (!priceId || !validPriceIds.includes(priceId)) {
            return NextResponse.json(
                { error: "Invalid price selected" },
                { status: 400 }
            )
        }

        // Get or create Stripe customer
        const existingCustomers = await stripe.customers.list({
            email: user.emailAddresses[0].emailAddress,
            limit: 1,
        })

        let customerId = existingCustomers.data[0]?.id

        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.emailAddresses[0].emailAddress,
                name: user.fullName || undefined,
                metadata: {
                    clerkUserId: userId,
                },
            })
            customerId = customer.id
        }

        // Create checkout session
        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            mode: "subscription",
            payment_method_types: ["card"],
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?payment=success&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/pricing?payment=cancelled`,
            metadata: {
                clerkUserId: userId,
                billingCycle: billingCycle || "monthly",
            },
            subscription_data: {
                metadata: {
                    clerkUserId: userId,
                },
            },
            // SECURITY: Prevent fraud with billing address
            billing_address_collection: "required",
            // Allow promotion codes
            allow_promotion_codes: true,
        })

        return NextResponse.json({
            sessionId: session.id,
            url: session.url
        })
    } catch (error) {
        console.error("Checkout session error:", error)
        // SECURITY: Don't expose internal error details
        return NextResponse.json(
            { error: "Failed to create checkout session" },
            { status: 500 }
        )
    }
}
