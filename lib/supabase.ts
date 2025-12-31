import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Missing Supabase environment variables. Check .env.local')
}

// Default anonymous client (for public data if any)
export const supabase = createClient(
    supabaseUrl || '',
    supabaseAnonKey || ''
)

// Authenticated client creator (for RLS)
export const createAuthenticatedClient = (clerkToken: string) => {
    return createClient(
        supabaseUrl || '',
        supabaseAnonKey || '',
        {
            global: {
                headers: {
                    Authorization: `Bearer ${clerkToken}`,
                },
            },
        }
    )
}
