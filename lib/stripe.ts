import Stripe from "stripe"

// SECURITY: Lazy initialization to prevent crashes when env vars are missing
// This allows auth checks to run before Stripe initialization
let stripeInstance: Stripe | null = null

export function getStripe(): Stripe {
    if (!stripeInstance) {
        if (!process.env.STRIPE_SECRET_KEY) {
            throw new Error("Missing STRIPE_SECRET_KEY environment variable")
        }
        stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
            apiVersion: "2025-12-15.clover" as any,
            typescript: true,
        })
    }
    return stripeInstance
}

// Legacy export for compatibility (throws if env var missing)
export const stripe = {
    get customers() { return getStripe().customers },
    get checkout() { return getStripe().checkout },
    get subscriptions() { return getStripe().subscriptions },
    get webhooks() { return getStripe().webhooks },
    get billingPortal() { return getStripe().billingPortal },
}

// Price IDs from Stripe Dashboard
export const PRICE_IDS = {
    ACADEMIC_PRO_MONTHLY: process.env.STRIPE_PRICE_ACADEMIC_PRO_MONTHLY || "",
    ACADEMIC_PRO_YEARLY: process.env.STRIPE_PRICE_ACADEMIC_PRO_YEARLY || "",
}

// Subscription tiers mapping
export const SUBSCRIPTION_TIERS = {
    FREE: "free",
    PRO: "pro",
} as const

export type SubscriptionTier = typeof SUBSCRIPTION_TIERS[keyof typeof SUBSCRIPTION_TIERS]

// Helper to get user's subscription tier from Stripe subscription
export function getSubscriptionTier(subscription: Stripe.Subscription | null): SubscriptionTier {
    if (!subscription || subscription.status !== "active") {
        return SUBSCRIPTION_TIERS.FREE
    }
    return SUBSCRIPTION_TIERS.PRO
}

// SECURITY: Validate webhook signature
export async function validateWebhookSignature(
    body: string,
    signature: string
): Promise<Stripe.Event> {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

    if (!webhookSecret) {
        throw new Error("Missing STRIPE_WEBHOOK_SECRET environment variable")
    }

    try {
        return getStripe().webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err) {
        console.error("Webhook signature verification failed:", err)
        throw new Error("Invalid webhook signature")
    }
}
