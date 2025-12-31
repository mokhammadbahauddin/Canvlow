-- =============================================
-- INFINITE IDEAS - COLLABORATION SCHEMA
-- Run this in Supabase SQL Editor AFTER main schema
-- =============================================

-- 1. Collaboration Rooms Table
-- Stores shared editing sessions for projects
CREATE TABLE IF NOT EXISTS collaboration_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  created_by TEXT NOT NULL,
  
  -- Unique share code for URL (e.g., /collab/abc123)
  share_code TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(6), 'hex'),
  
  -- Access level: 'view' = read-only, 'edit' = can draw
  access_level TEXT NOT NULL DEFAULT 'edit' CHECK (access_level IN ('view', 'edit')),
  
  -- Room state
  is_active BOOLEAN DEFAULT true,
  max_participants INTEGER DEFAULT 10,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ DEFAULT (now() + interval '7 days')
);

-- 2. Room Participants Table
-- Tracks who is currently in a collaboration session
CREATE TABLE IF NOT EXISTS room_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES collaboration_rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  
  -- Display info
  user_name TEXT NOT NULL DEFAULT 'Anonymous',
  user_avatar TEXT,
  user_color TEXT NOT NULL DEFAULT '#a855f7',
  
  -- Cursor position (updated via Realtime, stored for recovery)
  cursor_x FLOAT DEFAULT 0,
  cursor_y FLOAT DEFAULT 0,
  current_tool TEXT DEFAULT 'pen',
  
  -- Timestamps
  joined_at TIMESTAMPTZ DEFAULT now(),
  last_seen TIMESTAMPTZ DEFAULT now(),
  
  -- Prevent duplicate entries
  UNIQUE(room_id, user_id)
);

-- 3. Enable RLS
ALTER TABLE collaboration_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_participants ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies for collaboration_rooms

-- Owner can do anything with their rooms
CREATE POLICY "Room owners have full access"
ON collaboration_rooms FOR ALL
USING (public.requesting_user_id() = created_by);

-- Anyone with the share code can view the room
CREATE POLICY "Anyone can view active rooms"
ON collaboration_rooms FOR SELECT
USING (is_active = true);

-- Project owner can create rooms for their projects
CREATE POLICY "Project owners can create rooms"
ON collaboration_rooms FOR INSERT
WITH CHECK (
  public.requesting_user_id() = created_by AND
  EXISTS (SELECT 1 FROM projects WHERE id = project_id AND user_id = public.requesting_user_id())
);

-- 5. RLS Policies for room_participants

-- Participants can see other participants in the same room
CREATE POLICY "Participants can view room members"
ON room_participants FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM collaboration_rooms 
    WHERE id = room_id AND is_active = true
  )
);

-- Users can add themselves to rooms
CREATE POLICY "Users can join rooms"
ON room_participants FOR INSERT
WITH CHECK (public.requesting_user_id() = user_id);

-- Users can update their own participant record
CREATE POLICY "Users can update their own record"
ON room_participants FOR UPDATE
USING (public.requesting_user_id() = user_id);

-- Users can leave rooms
CREATE POLICY "Users can leave rooms"
ON room_participants FOR DELETE
USING (public.requesting_user_id() = user_id);

-- Room owners can remove participants
CREATE POLICY "Room owners can remove participants"
ON room_participants FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM collaboration_rooms 
    WHERE id = room_id AND created_by = public.requesting_user_id()
  )
);

-- 6. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_collab_rooms_share_code ON collaboration_rooms(share_code);
CREATE INDEX IF NOT EXISTS idx_collab_rooms_project ON collaboration_rooms(project_id);
CREATE INDEX IF NOT EXISTS idx_collab_rooms_active ON collaboration_rooms(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_participants_room ON room_participants(room_id);
CREATE INDEX IF NOT EXISTS idx_participants_user ON room_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_participants_last_seen ON room_participants(last_seen DESC);

-- 7. Function to clean up stale participants (call periodically)
CREATE OR REPLACE FUNCTION cleanup_stale_participants()
RETURNS void AS $$
BEGIN
  DELETE FROM room_participants 
  WHERE last_seen < now() - interval '5 minutes';
END;
$$ LANGUAGE plpgsql;

-- 8. Function to generate unique room colors for participants
CREATE OR REPLACE FUNCTION get_participant_color(p_room_id UUID)
RETURNS TEXT AS $$
DECLARE
  colors TEXT[] := ARRAY['#a855f7', '#ec4899', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6'];
  participant_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO participant_count FROM room_participants WHERE room_id = p_room_id;
  RETURN colors[(participant_count % array_length(colors, 1)) + 1];
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- VERIFICATION QUERIES
-- =============================================
-- Check tables exist:
-- SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE '%collab%';
--
-- Check policies:
-- SELECT policyname, tablename FROM pg_policies WHERE tablename IN ('collaboration_rooms', 'room_participants');
-- =============================================
