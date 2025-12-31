# Environment Variables Template
Copy this content to a file named `.env.local` in the root directory.

## Clerk Authentication
# Get these keys from https://dashboard.clerk.com
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

## Supabase Database
# Get these keys from https://supabase.com/dashboard
NEXT_PUBLIC_SUPABASE_URL=https://...supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...  # For webhooks (server-side only)

## Stripe Payments
# Get these keys from https://dashboard.stripe.com/apikeys
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...  # From: Stripe Dashboard > Developers > Webhooks

# Price IDs from: Stripe Dashboard > Products > Your Product > Prices
STRIPE_PRICE_ACADEMIC_PRO_MONTHLY=price_...
STRIPE_PRICE_ACADEMIC_PRO_YEARLY=price_...

## Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_ENABLE_AUTH=true

## Midtrans (Indonesia Local Payments)
# Get keys from https://dashboard.midtrans.com/
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=SB-Mid-client-...    # Sandbox key starts with SB-
MIDTRANS_SERVER_KEY=SB-Mid-server-...               # Server key (never expose to client!)
# For production, use keys without SB- prefix

