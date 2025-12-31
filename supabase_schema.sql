-- =============================================
-- INFINITE IDEAS - CLOUD SYNC SCHEMA (FIXED)
-- Run this in Supabase SQL Editor
-- UPDATED: Works with Clerk Third-Party Auth
-- =============================================

-- 0. FIRST: Drop all policies that depend on the function
DROP POLICY IF EXISTS "Users can create their own projects" ON projects;
DROP POLICY IF EXISTS "Users can view their own projects" ON projects;
DROP POLICY IF EXISTS "Users can update their own projects" ON projects;
DROP POLICY IF EXISTS "Users can delete their own projects" ON projects;
DROP POLICY IF EXISTS "Users can manage their project data" ON canvas_data;

-- 1. NOW we can drop and recreate the function
DROP FUNCTION IF EXISTS public.requesting_user_id();

-- 2. Helper function to extract user_id from Clerk JWT
CREATE OR REPLACE FUNCTION public.requesting_user_id() RETURNS TEXT AS $$
DECLARE
  claims json;
  user_id text;
BEGIN
  -- Try to get JWT claims from request
  BEGIN
    claims := current_setting('request.jwt.claims', true)::json;
  EXCEPTION WHEN OTHERS THEN
    claims := null;
  END;
  
  -- If we have claims, extract user ID from 'sub' claim
  IF claims IS NOT NULL THEN
    user_id := claims->>'sub';
    IF user_id IS NOT NULL AND user_id != '' THEN
      RETURN user_id;
    END IF;
  END IF;
  
  -- Fallback: try direct claim setting
  BEGIN
    user_id := current_setting('request.jwt.claim.sub', true);
    IF user_id IS NOT NULL AND user_id != '' THEN
      RETURN user_id;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
  
  -- Fallback: try user_id claim directly
  IF claims IS NOT NULL THEN
    user_id := claims->>'user_id';
    IF user_id IS NOT NULL AND user_id != '' THEN
      RETURN user_id;
    END IF;
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- 3. Projects Metadata Table
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'Untitled Project',
  folder_id TEXT,
  status TEXT DEFAULT 'active',
  is_public BOOLEAN DEFAULT false,
  thumbnail_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Canvas Data Table
CREATE TABLE IF NOT EXISTS canvas_data (
  project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
  data JSONB NOT NULL,
  version INTEGER DEFAULT 1,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Enable RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE canvas_data ENABLE ROW LEVEL SECURITY;

-- 6. Recreate RLS Policies
CREATE POLICY "Users can create their own projects" 
ON projects FOR INSERT 
WITH CHECK (public.requesting_user_id() = user_id);

CREATE POLICY "Users can view their own projects" 
ON projects FOR SELECT 
USING (public.requesting_user_id() = user_id);

CREATE POLICY "Users can update their own projects" 
ON projects FOR UPDATE 
USING (public.requesting_user_id() = user_id);

CREATE POLICY "Users can delete their own projects" 
ON projects FOR DELETE 
USING (public.requesting_user_id() = user_id);

CREATE POLICY "Users can manage their project data" 
ON canvas_data FOR ALL 
USING (public.requesting_user_id() = (SELECT user_id FROM projects WHERE id = project_id));

-- 7. Indexes
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON projects(updated_at DESC);

-- 8. Auto-update timestamp trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = now(); 
   RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_projects_modtime ON projects;
DROP TRIGGER IF EXISTS update_canvas_data_modtime ON canvas_data;

CREATE TRIGGER update_projects_modtime BEFORE UPDATE ON projects FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_canvas_data_modtime BEFORE UPDATE ON canvas_data FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- =============================================
-- TEST: After running, check with:
-- SELECT public.requesting_user_id();
-- =============================================
