import { supabase, createAuthenticatedClient } from './supabase'
import { RealtimeChannel, RealtimePresenceState } from '@supabase/supabase-js'

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface CollaborationRoom {
    id: string
    project_id: string
    created_by: string
    share_code: string
    access_level: 'view' | 'edit'
    is_active: boolean
    max_participants: number
    created_at: string
    expires_at: string
}

export interface RoomParticipant {
    id: string
    room_id: string
    user_id: string
    user_name: string
    user_avatar?: string
    user_color: string
    cursor_x: number
    cursor_y: number
    current_tool: string
    joined_at: string
    last_seen: string
}

export interface CursorState {
    userId: string
    userName: string
    userColor: string
    x: number
    y: number
    tool?: string
    isDrawing?: boolean
}

export interface StrokeEvent {
    type: 'start' | 'update' | 'end'
    pathId: string
    userId: string
    points?: { x: number; y: number; pressure?: number }[]
    color?: string
    width?: number
    tool?: string
}

export interface ObjectEvent {
    type: 'create' | 'update' | 'delete'
    objectId: string
    userId: string
    data?: any
}

// ═══════════════════════════════════════════════════════════════════════════
// ROOM MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Create a new collaboration room for a project
 */
export async function createCollaborationRoom(
    projectId: string,
    userId: string,
    accessLevel: 'view' | 'edit' = 'edit',
    clerkToken?: string
): Promise<{ room: CollaborationRoom | null; error: string | null }> {
    const client = clerkToken ? createAuthenticatedClient(clerkToken) : supabase

    const { data, error } = await client
        .from('collaboration_rooms')
        .insert({
            project_id: projectId,
            created_by: userId,
            access_level: accessLevel,
        })
        .select()
        .single()

    if (error) {
        console.error('Failed to create collaboration room:', error)
        return { room: null, error: error.message }
    }

    return { room: data as CollaborationRoom, error: null }
}

/**
 * Get room by share code
 */
export async function getRoomByShareCode(
    shareCode: string
): Promise<{ room: CollaborationRoom | null; error: string | null }> {
    const { data, error } = await supabase
        .from('collaboration_rooms')
        .select('*')
        .eq('share_code', shareCode)
        .eq('is_active', true)
        .single()

    if (error) {
        return { room: null, error: error.message }
    }

    return { room: data as CollaborationRoom, error: null }
}

/**
 * Get room for a project (if exists)
 */
export async function getRoomForProject(
    projectId: string,
    clerkToken?: string
): Promise<{ room: CollaborationRoom | null; error: string | null }> {
    const client = clerkToken ? createAuthenticatedClient(clerkToken) : supabase

    const { data, error } = await client
        .from('collaboration_rooms')
        .select('*')
        .eq('project_id', projectId)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

    if (error && error.code !== 'PGRST116') { // Not found is OK
        return { room: null, error: error.message }
    }

    return { room: data as CollaborationRoom | null, error: null }
}

/**
 * Join a collaboration room
 */
export async function joinRoom(
    roomId: string,
    userId: string,
    userName: string,
    userColor: string,
    clerkToken?: string
): Promise<{ participant: RoomParticipant | null; error: string | null }> {
    const client = clerkToken ? createAuthenticatedClient(clerkToken) : supabase

    const { data, error } = await client
        .from('room_participants')
        .upsert(
            {
                room_id: roomId,
                user_id: userId,
                user_name: userName,
                user_color: userColor,
                last_seen: new Date().toISOString(),
            },
            { onConflict: 'room_id,user_id' }
        )
        .select()
        .single()

    if (error) {
        console.error('Failed to join room:', error)
        return { participant: null, error: error.message }
    }

    return { participant: data as RoomParticipant, error: null }
}

/**
 * Leave a collaboration room
 */
export async function leaveRoom(
    roomId: string,
    userId: string,
    clerkToken?: string
): Promise<void> {
    const client = clerkToken ? createAuthenticatedClient(clerkToken) : supabase

    await client
        .from('room_participants')
        .delete()
        .eq('room_id', roomId)
        .eq('user_id', userId)
}

/**
 * Update participant heartbeat
 */
export async function updateHeartbeat(
    roomId: string,
    userId: string,
    cursorX?: number,
    cursorY?: number,
    clerkToken?: string
): Promise<void> {
    const client = clerkToken ? createAuthenticatedClient(clerkToken) : supabase

    await client
        .from('room_participants')
        .update({
            last_seen: new Date().toISOString(),
            cursor_x: cursorX,
            cursor_y: cursorY,
        })
        .eq('room_id', roomId)
        .eq('user_id', userId)
}

// ═══════════════════════════════════════════════════════════════════════════
// REALTIME CHANNEL HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Create a Supabase Realtime channel for a collaboration room
 */
export function createCollaborationChannel(
    roomId: string,
    userId: string,
    userName: string,
    userColor: string
): RealtimeChannel {
    const channel = supabase.channel(`room:${roomId}`, {
        config: {
            presence: {
                key: userId,
            },
        },
    })

    return channel
}

/**
 * Subscribe to presence (who's online)
 */
export function subscribeToPresence(
    channel: RealtimeChannel,
    onSync: (state: RealtimePresenceState<CursorState>) => void,
    onJoin: (key: string, state: CursorState) => void,
    onLeave: (key: string, state: CursorState) => void
): void {
    channel
        .on('presence', { event: 'sync' }, () => {
            const state = channel.presenceState<CursorState>()
            onSync(state)
        })
        .on('presence', { event: 'join' }, ({ key, newPresences }) => {
            if (newPresences.length > 0) {
                onJoin(key, newPresences[0] as unknown as CursorState)
            }
        })
        .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
            if (leftPresences.length > 0) {
                onLeave(key, leftPresences[0] as unknown as CursorState)
            }
        })
}

/**
 * Subscribe to cursor movements
 */
export function subscribeToCursors(
    channel: RealtimeChannel,
    onCursorMove: (cursor: CursorState) => void
): void {
    channel.on('broadcast', { event: 'cursor' }, ({ payload }) => {
        onCursorMove(payload as CursorState)
    })
}

/**
 * Subscribe to stroke events
 */
export function subscribeToStrokes(
    channel: RealtimeChannel,
    onStroke: (event: StrokeEvent) => void
): void {
    channel.on('broadcast', { event: 'stroke' }, ({ payload }) => {
        onStroke(payload as StrokeEvent)
    })
}

/**
 * Subscribe to object events (shapes, stickies, etc.)
 */
export function subscribeToObjects(
    channel: RealtimeChannel,
    onObject: (event: ObjectEvent) => void
): void {
    channel.on('broadcast', { event: 'object' }, ({ payload }) => {
        onObject(payload as ObjectEvent)
    })
}

/**
 * Broadcast cursor position
 */
export function broadcastCursor(
    channel: RealtimeChannel,
    cursor: CursorState
): void {
    channel.send({
        type: 'broadcast',
        event: 'cursor',
        payload: cursor,
    })
}

/**
 * Broadcast stroke event
 */
export function broadcastStroke(
    channel: RealtimeChannel,
    event: StrokeEvent
): void {
    channel.send({
        type: 'broadcast',
        event: 'stroke',
        payload: event,
    })
}

/**
 * Broadcast object event
 */
export function broadcastObject(
    channel: RealtimeChannel,
    event: ObjectEvent
): void {
    channel.send({
        type: 'broadcast',
        event: 'object',
        payload: event,
    })
}

/**
 * Update presence state (cursor, tool, etc.)
 */
export async function trackPresence(
    channel: RealtimeChannel,
    state: CursorState
): Promise<void> {
    await channel.track(state)
}

// ═══════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Generate a random participant color
 */
export function getRandomParticipantColor(): string {
    const colors = [
        '#a855f7', // Purple
        '#ec4899', // Pink
        '#f97316', // Orange
        '#eab308', // Yellow
        '#22c55e', // Green
        '#06b6d4', // Cyan
        '#3b82f6', // Blue
        '#8b5cf6', // Violet
    ]
    return colors[Math.floor(Math.random() * colors.length)]
}

/**
 * Generate share URL
 */
export function getShareUrl(shareCode: string): string {
    if (typeof window !== 'undefined') {
        return `${window.location.origin}/collab/${shareCode}`
    }
    return `/collab/${shareCode}`
}
