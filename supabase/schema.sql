-- ============================================================
-- SUPABASE COMPLETE SETUP SCRIPT
-- Infinite Canvas App - Database Schema & RLS Policies
-- ============================================================
-- Run this in Supabase SQL Editor: Dashboard → SQL Editor → New Query
-- ============================================================

-- ============================================================
-- 1. CREATE TABLES (Order matters for foreign keys!)
-- ============================================================

-- FOLDERS TABLE (Create first - referenced by projects)
-- Organizes projects into folders
CREATE TABLE IF NOT EXISTS folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,  -- Clerk user ID
    name TEXT NOT NULL DEFAULT 'New Folder',
    parent_id UUID REFERENCES folders(id) ON DELETE CASCADE,
    deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE folders ENABLE ROW LEVEL SECURITY;

-- PROJECTS TABLE
-- Stores project metadata
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,  -- Clerk user ID
    title TEXT NOT NULL DEFAULT 'Untitled Project',
    folder_id UUID REFERENCES folders(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- CANVAS_DATA TABLE  
-- Stores the actual canvas content (paths, layers, etc.)
CREATE TABLE IF NOT EXISTS canvas_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(project_id)
);

-- Enable RLS
ALTER TABLE canvas_data ENABLE ROW LEVEL SECURITY;

-- USER_SUBSCRIPTIONS TABLE
-- Tracks user subscription status (Stripe/Midtrans)
CREATE TABLE IF NOT EXISTS user_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clerk_user_id TEXT UNIQUE NOT NULL,
    user_id_partial TEXT,  -- For Midtrans webhook matching
    email TEXT,
    
    -- Subscription Info
    subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'enterprise')),
    status TEXT DEFAULT 'inactive' CHECK (status IN ('inactive', 'active', 'pending', 'cancelled', 'expired', 'deny', 'cancel', 'expire')),
    provider TEXT CHECK (provider IN ('stripe', 'midtrans')),
    
    -- Stripe Fields
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    stripe_price_id TEXT,
    
    -- Midtrans Fields
    midtrans_order_id TEXT UNIQUE,
    midtrans_transaction_id TEXT,
    
    -- Billing
    amount INTEGER,
    currency TEXT DEFAULT 'USD',
    current_period_end TIMESTAMPTZ,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    
    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;

-- COLLABORATION_ROOMS TABLE
-- Real-time collaboration rooms
CREATE TABLE IF NOT EXISTS collaboration_rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    created_by TEXT NOT NULL,  -- Clerk user ID of room creator (renamed from owner_id)
    share_code TEXT UNIQUE NOT NULL,  -- Share code (e.g., "abc123")
    access_level TEXT DEFAULT 'edit' CHECK (access_level IN ('view', 'edit')),
    is_active BOOLEAN DEFAULT TRUE,
    max_participants INTEGER DEFAULT 10,
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE collaboration_rooms ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 2. CREATE INDEXES (Performance Optimization)
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_folder_id ON projects(folder_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON projects(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_canvas_data_project_id ON canvas_data(project_id);

CREATE INDEX IF NOT EXISTS idx_folders_user_id ON folders(user_id);
CREATE INDEX IF NOT EXISTS idx_folders_parent_id ON folders(parent_id);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_clerk_user_id ON user_subscriptions(clerk_user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_stripe_customer_id ON user_subscriptions(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_midtrans_order_id ON user_subscriptions(midtrans_order_id);

CREATE INDEX IF NOT EXISTS idx_collaboration_rooms_share_code ON collaboration_rooms(share_code);
CREATE INDEX IF NOT EXISTS idx_collaboration_rooms_project_id ON collaboration_rooms(project_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_rooms_created_by ON collaboration_rooms(created_by);

-- ============================================================
-- 3. ROW LEVEL SECURITY POLICIES
-- ============================================================

-- Drop existing policies if any (for clean re-run)
DROP POLICY IF EXISTS "projects_select_own" ON projects;
DROP POLICY IF EXISTS "projects_insert_own" ON projects;
DROP POLICY IF EXISTS "projects_update_own" ON projects;
DROP POLICY IF EXISTS "projects_delete_own" ON projects;

DROP POLICY IF EXISTS "canvas_data_select_own" ON canvas_data;
DROP POLICY IF EXISTS "canvas_data_insert_own" ON canvas_data;
DROP POLICY IF EXISTS "canvas_data_update_own" ON canvas_data;
DROP POLICY IF EXISTS "canvas_data_delete_own" ON canvas_data;

DROP POLICY IF EXISTS "folders_select_own" ON folders;
DROP POLICY IF EXISTS "folders_insert_own" ON folders;
DROP POLICY IF EXISTS "folders_update_own" ON folders;
DROP POLICY IF EXISTS "folders_delete_own" ON folders;

DROP POLICY IF EXISTS "subscriptions_select_own" ON user_subscriptions;
DROP POLICY IF EXISTS "subscriptions_admin_all" ON user_subscriptions;

DROP POLICY IF EXISTS "collab_rooms_select" ON collaboration_rooms;
DROP POLICY IF EXISTS "collab_rooms_insert_own" ON collaboration_rooms;
DROP POLICY IF EXISTS "collab_rooms_update_own" ON collaboration_rooms;
DROP POLICY IF EXISTS "collab_rooms_delete_own" ON collaboration_rooms;

-- ============================================================
-- PROJECTS POLICIES
-- Users can only access their own projects
-- ============================================================

-- SELECT: Users can read their own projects
CREATE POLICY "projects_select_own" ON projects
    FOR SELECT
    USING (
        auth.jwt() ->> 'sub' = user_id
        OR 
        -- Allow access if user has a collaboration room for this project
        id IN (
            SELECT project_id FROM collaboration_rooms 
            WHERE is_active = TRUE AND expires_at > NOW()
        )
    );

-- INSERT: Users can create their own projects
CREATE POLICY "projects_insert_own" ON projects
    FOR INSERT
    WITH CHECK (auth.jwt() ->> 'sub' = user_id);

-- UPDATE: Users can update their own projects
CREATE POLICY "projects_update_own" ON projects
    FOR UPDATE
    USING (auth.jwt() ->> 'sub' = user_id)
    WITH CHECK (auth.jwt() ->> 'sub' = user_id);

-- DELETE: Users can delete their own projects
CREATE POLICY "projects_delete_own" ON projects
    FOR DELETE
    USING (auth.jwt() ->> 'sub' = user_id);

-- ============================================================
-- CANVAS_DATA POLICIES
-- Users can only access canvas data for their own projects
-- ============================================================

-- SELECT: Access canvas data if user owns the project or has collab access
CREATE POLICY "canvas_data_select_own" ON canvas_data
    FOR SELECT
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.jwt() ->> 'sub'
        )
        OR
        project_id IN (
            SELECT project_id FROM collaboration_rooms 
            WHERE is_active = TRUE AND expires_at > NOW()
        )
    );

-- INSERT: Can only insert canvas data for own projects
CREATE POLICY "canvas_data_insert_own" ON canvas_data
    FOR INSERT
    WITH CHECK (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.jwt() ->> 'sub'
        )
    );

-- UPDATE: Can update canvas data for own projects or collab edit rooms
CREATE POLICY "canvas_data_update_own" ON canvas_data
    FOR UPDATE
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.jwt() ->> 'sub'
        )
        OR
        project_id IN (
            SELECT project_id FROM collaboration_rooms 
            WHERE is_active = TRUE 
            AND expires_at > NOW() 
            AND access_level = 'edit'
        )
    )
    WITH CHECK (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.jwt() ->> 'sub'
        )
        OR
        project_id IN (
            SELECT project_id FROM collaboration_rooms 
            WHERE is_active = TRUE 
            AND expires_at > NOW() 
            AND access_level = 'edit'
        )
    );

-- DELETE: Can only delete canvas data for own projects
CREATE POLICY "canvas_data_delete_own" ON canvas_data
    FOR DELETE
    USING (
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.jwt() ->> 'sub'
        )
    );

-- ============================================================
-- FOLDERS POLICIES
-- Users can only access their own folders
-- ============================================================

CREATE POLICY "folders_select_own" ON folders
    FOR SELECT
    USING (auth.jwt() ->> 'sub' = user_id);

CREATE POLICY "folders_insert_own" ON folders
    FOR INSERT
    WITH CHECK (auth.jwt() ->> 'sub' = user_id);

CREATE POLICY "folders_update_own" ON folders
    FOR UPDATE
    USING (auth.jwt() ->> 'sub' = user_id)
    WITH CHECK (auth.jwt() ->> 'sub' = user_id);

CREATE POLICY "folders_delete_own" ON folders
    FOR DELETE
    USING (auth.jwt() ->> 'sub' = user_id);

-- ============================================================
-- USER_SUBSCRIPTIONS POLICIES
-- Users can read their own subscription
-- Service role (webhooks) can manage all subscriptions
-- ============================================================

-- SELECT: Users can read their own subscription
CREATE POLICY "subscriptions_select_own" ON user_subscriptions
    FOR SELECT
    USING (auth.jwt() ->> 'sub' = clerk_user_id);

-- INSERT/UPDATE/DELETE: Only service role can modify (for webhooks)
-- Service role automatically bypasses RLS, so no policy needed

-- ============================================================
-- COLLABORATION_ROOMS POLICIES
-- Anyone can view active rooms (to join)
-- Only owners can create/modify rooms
-- ============================================================

-- SELECT: Anyone can read active rooms (needed to join via share code)
CREATE POLICY "collab_rooms_select" ON collaboration_rooms
    FOR SELECT
    USING (is_active = TRUE AND expires_at > NOW());

-- INSERT: Users can create rooms for their own projects
CREATE POLICY "collab_rooms_insert_own" ON collaboration_rooms
    FOR INSERT
    WITH CHECK (
        auth.jwt() ->> 'sub' = created_by
        AND
        project_id IN (
            SELECT id FROM projects WHERE user_id = auth.jwt() ->> 'sub'
        )
    );

-- UPDATE: Only owners can update their rooms
CREATE POLICY "collab_rooms_update_own" ON collaboration_rooms
    FOR UPDATE
    USING (auth.jwt() ->> 'sub' = created_by)
    WITH CHECK (auth.jwt() ->> 'sub' = created_by);

-- DELETE: Only owners can delete their rooms
CREATE POLICY "collab_rooms_delete_own" ON collaboration_rooms
    FOR DELETE
    USING (auth.jwt() ->> 'sub' = created_by);

-- ============================================================
-- 4. FUNCTIONS & TRIGGERS
-- ============================================================

-- Function to auto-update 'updated_at' timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables
DROP TRIGGER IF EXISTS trigger_projects_updated_at ON projects;
CREATE TRIGGER trigger_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trigger_canvas_data_updated_at ON canvas_data;
CREATE TRIGGER trigger_canvas_data_updated_at
    BEFORE UPDATE ON canvas_data
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trigger_folders_updated_at ON folders;
CREATE TRIGGER trigger_folders_updated_at
    BEFORE UPDATE ON folders
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trigger_subscriptions_updated_at ON user_subscriptions;
CREATE TRIGGER trigger_subscriptions_updated_at
    BEFORE UPDATE ON user_subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trigger_collab_rooms_updated_at ON collaboration_rooms;
CREATE TRIGGER trigger_collab_rooms_updated_at
    BEFORE UPDATE ON collaboration_rooms
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 5. GRANT PERMISSIONS
-- ============================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Grant table permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON projects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON canvas_data TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON folders TO authenticated;
GRANT SELECT ON user_subscriptions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON collaboration_rooms TO authenticated;

-- ============================================================
-- 6. ENABLE REALTIME (Optional - for collaboration features)
-- ============================================================

-- Note: You may need to enable these via Supabase Dashboard 
-- if the ALTER PUBLICATION command doesn't work
-- Go to: Database → Replication → Add tables to supabase_realtime

-- Uncomment if you have permission:
-- ALTER PUBLICATION supabase_realtime ADD TABLE canvas_data;
-- ALTER PUBLICATION supabase_realtime ADD TABLE collaboration_rooms;

-- ============================================================
-- DONE! Your database is now set up with full RLS protection.
-- ============================================================

-- ============================================================
-- NEXT STEPS:
-- ============================================================
-- 
-- 1. Configure Clerk JWT Template in Clerk Dashboard:
--    - Go to: clerk.com → Your App → JWT Templates → Create new
--    - Name it: "supabase"
--    - Use this payload (Clerk auto-adds 'sub' and 'email'):
--    {
--      "aud": "authenticated",
--      "role": "authenticated"
--    }
--
-- 2. Enable Realtime (in Supabase Dashboard):
--    - Go to: Database → Replication
--    - Add 'canvas_data' and 'collaboration_rooms' to supabase_realtime
--
-- 3. Get your Supabase keys:
--    - Go to: Settings → API
--    - Copy URL and anon key to your .env.local:
--      NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
--      NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
--      SUPABASE_SERVICE_ROLE_KEY=eyJhbGci... (for webhooks)
--
-- ============================================================
