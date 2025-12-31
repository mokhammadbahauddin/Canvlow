# Cloud Sync Setup Guide

This guide explains how to set up Cloud Sync with Supabase and Clerk Auth, plus mobile testing.

## Prerequisites

- Supabase project with the schema from `supabase_schema.sql` applied
- Clerk account with authentication configured

---

## 1. Clerk JWT Template Setup (REQUIRED)

The error `"No suitable key or wrong key type"` means you need to create a JWT template in Clerk.

### Steps:

1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Select your application
3. Navigate to **JWT Templates** (under Configure → JWT Templates)
4. Click **"New template"** → Choose **"Supabase"**
5. Configure the template:
   - **Name**: `supabase`
   - **Lifetime**: 60 seconds (default)
   - **Algorithm**: RS256
   - **Claims**: Keep defaults (Clerk automatically includes `sub` claim with user ID)

6. Copy the **JWT Signing Key** (it's a public key in PEM format)

### Configure Supabase:

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project → **Authentication** → **Providers** → **JWT Settings**
3. Under "Custom JWT", paste the Clerk JWT Signing Key

### Environment Variables:

Ensure these are in your `.env.local`:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

---

## 2. Apply Supabase Schema

Run the contents of `supabase_schema.sql` in your Supabase SQL Editor:

1. Go to Supabase Dashboard → SQL Editor
2. Paste the entire contents of `supabase_schema.sql`
3. Click **Run**
4. You should see "Success. No rows returned"

The schema creates:
- `public.requesting_user_id()` function to extract Clerk user ID from JWT
- `projects` table with RLS policies
- `canvas_data` table for storing drawings

---

## 3. Mobile Testing Setup

To test the app on your phone:

### Option A: Using ngrok (Recommended)

1. Install ngrok: https://ngrok.com/download
2. Start the dev server: `npm run dev`
3. In another terminal: `ngrok http 3000`
4. Use the ngrok URL on your phone

### Option B: Local Network

1. Find your computer's IP address:
   - Windows: Run `ipconfig` in Command Prompt, look for IPv4 Address
   - Example: `192.168.1.100`

2. Start dev server with host binding:
   ```bash
   npm run dev -- --hostname 0.0.0.0
   ```

3. On your phone, open: `http://YOUR_IP:3000`
   - Example: `http://192.168.1.100:3000`

**Note**: Both devices must be on the same WiFi network.

### Clerk Auth on Mobile

If using local network testing, you'll need to:
1. Add your local IP to Clerk's allowed origins:
   - Clerk Dashboard → Configure → Domains
   - Add `http://YOUR_IP:3000` to allowed origins

---

## Troubleshooting

### "No suitable key or wrong key type"
- Clerk JWT template named "supabase" is not configured
- JWT signing key not added to Supabase

### "Sync Error: {}"
- Check browser console for detailed error
- Verify Supabase URL and anon key are correct
- Ensure RLS policies were applied correctly

### "permission denied for schema auth"
- You're using an old schema that tries to create functions in `auth` schema
- Use the updated `supabase_schema.sql` which creates functions in `public` schema

---

## Test Cloud Sync

1. Sign in with Clerk
2. Create a new project and draw something
3. Click the cloud save button in the header
4. Check Supabase → Table Editor → `projects` to see your data
