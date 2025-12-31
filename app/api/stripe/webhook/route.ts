import { NextRequest, NextResponse } from "next/server"
import { stripe, validateWebhookSignature, SUBSCRIPTION_TIERS, getSubscriptionTier } from "@/lib/stripe"
import { createClient } from "@supabase/supabase-js"
import Stripe from "stripe"

// SECURITY: Use service role key for webhook (server-side only)
// Initialized inside handler to avoid build-time errors

export async function POST(request: NextRequest) {
    const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || '',
        process.env.SUPABASE_SERVICE_ROLE_KEY || '',
        { auth: { persistSession: false } }
    )

    try {
        // SECURITY: Get raw body for signature verification
        const body = await request.text()
        const signature = request.headers.get("stripe-signature")

        if (!signature) {
            return NextResponse.json(
                { error: "Missing stripe-signature header" },
                { status: 400 }
            )
        }

        // SECURITY: Verify webhook signature
        let event: Stripe.Event
        try {
            event = await validateWebhookSignature(body, signature)
        } catch (err) {
            console.error("Webhook signature verification failed")
            return NextResponse.json(
                { error: "Invalid signature" },
                { status: 400 }
            )
        }

        // Handle specific events
        switch (event.type) {
            case "checkout.session.completed": {
                const session = event.data.object as Stripe.Checkout.Session
                await handleCheckoutComplete(session, supabaseAdmin)
                break
            }

            case "customer.subscription.updated": {
                const subscription = event.data.object as Stripe.Subscription
                await handleSubscriptionUpdate(subscription, supabaseAdmin)
                break
            }

            case "customer.subscription.deleted": {
                const subscription = event.data.object as Stripe.Subscription
                await handleSubscriptionCancelled(subscription, supabaseAdmin)
                break
            }

            case "invoice.payment_failed": {
                const invoice = event.data.object as Stripe.Invoice
                await handlePaymentFailed(invoice, supabaseAdmin)
                break
            }

            default:
                console.log(`Unhandled event type: ${event.type}`)
        }

        return NextResponse.json({ received: true })
    } catch (error) {
        console.error("Webhook error:", error)
        return NextResponse.json(
            { error: "Webhook handler failed" },
            { status: 500 }
        )
    }
}

async function handleCheckoutComplete(session: Stripe.Checkout.Session, supabaseAdmin: any) {
    const clerkUserId = session.metadata?.clerkUserId
    if (!clerkUserId) {
        console.error("No clerkUserId in session metadata")
        return
    }

    // Get subscription details (using any for Stripe v20 compatibility)
    const subscriptionId = session.subscription as string
    const subscription: any = await stripe.subscriptions.retrieve(subscriptionId)

    // Update user's subscription status in Supabase
    const { error } = await supabaseAdmin
        .from("user_subscriptions")
        .upsert({
            clerk_user_id: clerkUserId,
            stripe_customer_id: session.customer as string,
            stripe_subscription_id: subscriptionId,
            subscription_tier: SUBSCRIPTION_TIERS.PRO,
            subscription_status: subscription.status,
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            updated_at: new Date().toISOString(),
        }, {
            onConflict: "clerk_user_id"
        })

    if (error) {
        console.error("Failed to update subscription in Supabase:", error)
    }
}

async function handleSubscriptionUpdate(subscription: Stripe.Subscription, supabaseAdmin: any) {
    const sub: any = subscription // Stripe v20 compatibility
    const clerkUserId = sub.metadata?.clerkUserId
    if (!clerkUserId) return

    const tier = getSubscriptionTier(subscription)

    const { error } = await supabaseAdmin
        .from("user_subscriptions")
        .update({
            subscription_tier: tier,
            subscription_status: sub.status,
            current_period_start: new Date(sub.current_period_start * 1000).toISOString(),
            current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
            updated_at: new Date().toISOString(),
        })
        .eq("clerk_user_id", clerkUserId)

    if (error) {
        console.error("Failed to update subscription:", error)
    }
}

async function handleSubscriptionCancelled(subscription: Stripe.Subscription, supabaseAdmin: any) {
    const clerkUserId = subscription.metadata?.clerkUserId
    if (!clerkUserId) return

    const { error } = await supabaseAdmin
        .from("user_subscriptions")
        .update({
            subscription_tier: SUBSCRIPTION_TIERS.FREE,
            subscription_status: "canceled",
            updated_at: new Date().toISOString(),
        })
        .eq("clerk_user_id", clerkUserId)

    if (error) {
        console.error("Failed to cancel subscription:", error)
    }
}

async function handlePaymentFailed(invoice: Stripe.Invoice, supabaseAdmin: any) {
    const customerId = invoice.customer as string

    // Get customer to find clerk user ID
    const customer = await stripe.customers.retrieve(customerId)
    if (customer.deleted) return

    const clerkUserId = customer.metadata?.clerkUserId
    if (!clerkUserId) return

    // Update subscription status
    const { error } = await supabaseAdmin
        .from("user_subscriptions")
        .update({
            subscription_status: "past_due",
            updated_at: new Date().toISOString(),
        })
        .eq("clerk_user_id", clerkUserId)

    if (error) {
        console.error("Failed to update payment status:", error)
    }
}
