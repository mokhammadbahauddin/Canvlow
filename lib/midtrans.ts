/**
 * Midtrans Payment Integration for Indonesia
 * 
 * Docs: https://docs.midtrans.com/
 * Dashboard: https://dashboard.midtrans.com/
 * 
 * Supports:
 * - GoPay, OVO, DANA, ShopeePay
 * - Bank Transfer (BCA, BNI, BRI, Mandiri, Permata)
 * - Credit/Debit Cards
 * - Alfamart, Indomaret
 */

import { isBrowser } from "./ssr-safe"

// Types
export interface MidtransConfig {
    clientKey: string
    serverKey: string
    isProduction: boolean
}

export interface MidtransTransactionParams {
    orderId: string
    grossAmount: number
    customerName: string
    customerEmail: string
    customerPhone?: string
    itemDetails: {
        id: string
        name: string
        price: number
        quantity: number
    }[]
}

export interface MidtransSnapResponse {
    token: string
    redirect_url: string
}

// Configuration
export const midtransConfig: MidtransConfig = {
    clientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "",
    serverKey: process.env.MIDTRANS_SERVER_KEY || "",
    isProduction: process.env.NODE_ENV === "production",
}

// Server-side: Create Snap transaction
export async function createMidtransTransaction(
    params: MidtransTransactionParams
): Promise<MidtransSnapResponse> {
    const { orderId, grossAmount, customerName, customerEmail, customerPhone, itemDetails } = params

    const baseUrl = midtransConfig.isProduction
        ? "https://app.midtrans.com/snap/v1/transactions"
        : "https://app.sandbox.midtrans.com/snap/v1/transactions"

    const authString = Buffer.from(`${midtransConfig.serverKey}:`).toString("base64")

    const response = await fetch(baseUrl, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Basic ${authString}`,
        },
        body: JSON.stringify({
            transaction_details: {
                order_id: orderId,
                gross_amount: grossAmount,
            },
            customer_details: {
                first_name: customerName,
                email: customerEmail,
                phone: customerPhone || "",
            },
            item_details: itemDetails,
            callbacks: {
                finish: `${process.env.NEXT_PUBLIC_APP_URL}/payment/success?provider=midtrans`,
            },
        }),
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error_messages?.[0] || "Failed to create Midtrans transaction")
    }

    return response.json()
}

// Verify transaction status
export async function getMidtransTransactionStatus(orderId: string) {
    const baseUrl = midtransConfig.isProduction
        ? `https://api.midtrans.com/v2/${orderId}/status`
        : `https://api.sandbox.midtrans.com/v2/${orderId}/status`

    const authString = Buffer.from(`${midtransConfig.serverKey}:`).toString("base64")

    const response = await fetch(baseUrl, {
        method: "GET",
        headers: {
            Accept: "application/json",
            Authorization: `Basic ${authString}`,
        },
    })

    return response.json()
}

// Subscription pricing in IDR
export const MIDTRANS_PRICES = {
    ACADEMIC_PRO_MONTHLY: {
        id: "academic-pro-monthly",
        name: "Academic Pro - Monthly",
        price: 120000, // Rp 120,000 (~$8)
        currency: "IDR",
    },
    ACADEMIC_PRO_YEARLY: {
        id: "academic-pro-yearly",
        name: "Academic Pro - Yearly",
        price: 960000, // Rp 960,000 (~$64, 2 months free)
        currency: "IDR",
    },
}

// Client-side: Load Snap.js
export function loadMidtransSnap(): Promise<void> {
    return new Promise((resolve, reject) => {
        if (!isBrowser) {
            reject(new Error("Midtrans Snap can only be loaded in browser"))
            return
        }

        // Check if already loaded
        if ((window as any).snap) {
            resolve()
            return
        }

        const script = document.createElement("script")
        script.src = midtransConfig.isProduction
            ? "https://app.midtrans.com/snap/snap.js"
            : "https://app.sandbox.midtrans.com/snap/snap.js"
        script.setAttribute("data-client-key", midtransConfig.clientKey)
        script.async = true

        script.onload = () => resolve()
        script.onerror = () => reject(new Error("Failed to load Midtrans Snap"))

        document.head.appendChild(script)
    })
}

// Client-side: Open Snap payment popup
export function openMidtransSnap(
    token: string,
    callbacks?: {
        onSuccess?: (result: any) => void
        onPending?: (result: any) => void
        onError?: (result: any) => void
        onClose?: () => void
    }
): void {
    if (!isBrowser || !(window as any).snap) {
        console.error("Midtrans Snap not loaded")
        return
    }

    ; (window as any).snap.pay(token, {
        onSuccess: callbacks?.onSuccess || ((result: any) => {
            console.log("Payment success:", result)
            window.location.href = "/payment/success?provider=midtrans"
        }),
        onPending: callbacks?.onPending || ((result: any) => {
            console.log("Payment pending:", result)
        }),
        onError: callbacks?.onError || ((result: any) => {
            console.error("Payment error:", result)
        }),
        onClose: callbacks?.onClose || (() => {
            console.log("Payment popup closed")
        }),
    })
}
