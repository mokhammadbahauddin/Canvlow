/**
 * Strict API Response Types
 * 
 * Define all API response types here for type safety.
 */

// ============ STRIPE ============
export interface StripeCheckoutResponse {
    url: string
    sessionId: string
}

export interface StripeWebhookEvent {
    type: string
    data: {
        object: {
            id: string
            customer: string
            subscription: string
            status: string
        }
    }
}

// ============ MIDTRANS ============
export interface MidtransCheckoutResponse {
    token: string
    redirect_url: string
    orderId: string
}

export interface MidtransNotification {
    order_id: string
    status_code: string
    gross_amount: string
    signature_key: string
    transaction_status: 'capture' | 'settlement' | 'pending' | 'deny' | 'cancel' | 'expire'
    fraud_status?: 'accept' | 'challenge' | 'deny'
    transaction_id: string
    payment_type: string
}

export interface MidtransTransactionStatus {
    status_code: string
    transaction_id: string
    order_id: string
    gross_amount: string
    payment_type: string
    transaction_time: string
    transaction_status: string
    fraud_status?: string
}

// ============ USER ============
export interface UserSubscription {
    id: string
    user_id: string
    subscription_tier: 'free' | 'pro' | 'enterprise'
    status: 'active' | 'pending' | 'cancelled' | 'expired'
    provider: 'stripe' | 'midtrans'
    stripe_customer_id?: string
    stripe_subscription_id?: string
    midtrans_order_id?: string
    amount?: number
    currency?: string
    created_at: string
    updated_at: string
    expires_at?: string
}

// ============ CANVAS ============
export interface ProjectData {
    id: string
    name: string
    user_id: string
    folder_id?: string
    thumbnail?: string
    paths_count: number
    created_at: string
    updated_at: string
}

export interface FolderData {
    id: string
    name: string
    user_id: string
    parent_id?: string
    color?: string
    icon?: string
    created_at: string
}

// ============ API ERROR ============
export interface ApiError {
    error: string
    code?: string
    details?: string
}

export type ApiResponse<T> =
    | { success: true; data: T }
    | { success: false; error: ApiError }
