import { NextRequest, NextResponse } from "next/server"
import { stripe } from "@/lib/stripe"
import { auth } from "@clerk/nextjs/server"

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

        const body = await request.json()
        const { customerId } = body

        if (!customerId) {
            return NextResponse.json(
                { error: "Customer ID required" },
                { status: 400 }
            )
        }

        // Create customer portal session
        const session = await stripe.billingPortal.sessions.create({
            customer: customerId,
            return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
        })

        return NextResponse.json({ url: session.url })
    } catch (error) {
        console.error("Portal session error:", error)
        return NextResponse.json(
            { error: "Failed to create portal session" },
            { status: 500 }
        )
    }
}
