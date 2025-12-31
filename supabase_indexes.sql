-- =============================================
-- INFINITE IDEAS - DATABASE INDEXES
-- Run this in Supabase SQL Editor
-- =============================================

-- User Subscriptions (for payment lookups)
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id 
ON user_subscriptions(user_id);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_status 
ON user_subscriptions(status);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_provider 
ON user_subscriptions(provider);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_stripe_customer 
ON user_subscriptions(stripe_customer_id);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_midtrans_order 
ON user_subscriptions(midtrans_order_id);

-- Compound index for common queries
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_status 
ON user_subscriptions(user_id, status);

-- =============================================
-- OPTIONAL: Projects Table (if you have one)
-- =============================================

-- CREATE INDEX IF NOT EXISTS idx_projects_user_id 
-- ON projects(user_id);

-- CREATE INDEX IF NOT EXISTS idx_projects_folder_id 
-- ON projects(folder_id);

-- CREATE INDEX IF NOT EXISTS idx_projects_updated_at 
-- ON projects(updated_at DESC);

-- =============================================
-- OPTIONAL: Enable Row Level Security
-- =============================================

-- ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;

-- CREATE POLICY "Users can only see own subscriptions" 
-- ON user_subscriptions FOR ALL 
-- USING (auth.uid()::text = user_id);
