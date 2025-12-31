"use client"

import { useState, useEffect, useCallback, useRef } from 'react'
import { RealtimeChannel, RealtimePresenceState } from '@supabase/supabase-js'
import { useAuth, useUser } from '@clerk/nextjs'
import { supabase } from '@/lib/supabase'
import {
    CollaborationRoom,
    CursorState,
    StrokeEvent,
    ObjectEvent,
    createCollaborationRoom,
    getRoomByShareCode,
    getRoomForProject,
    joinRoom,
    leaveRoom,
    createCollaborationChannel,
    subscribeToPresence,
    subscribeToCursors,
    subscribeToStrokes,
    subscribeToObjects,
    broadcastCursor,
    broadcastStroke,
    broadcastObject,
    trackPresence,
    getRandomParticipantColor,
    getShareUrl,
} from '@/lib/collaboration'

// ═══════════════════════════════════════════════════════════════════════════
// HOOK STATE
// ═══════════════════════════════════════════════════════════════════════════

interface CollaborationState {
    // Room
    room: CollaborationRoom | null
    isConnected: boolean
    isHost: boolean
    shareUrl: string | null
    accessLevel: 'view' | 'edit' | null

    // Participants
    participants: Map<string, CursorState>
    participantCount: number

    // Local user
    myColor: string
    myCursor: CursorState | null
}

interface UseCollaborationOptions {
    projectId?: string
    shareCode?: string
    onStrokeReceived?: (event: StrokeEvent) => void
    onObjectReceived?: (event: ObjectEvent) => void
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN HOOK
// ═══════════════════════════════════════════════════════════════════════════

export function useCollaboration(options: UseCollaborationOptions = {}) {
    const { projectId, shareCode, onStrokeReceived, onObjectReceived } = options
    const { getToken, userId } = useAuth()
    const { user } = useUser()

    // State
    const [state, setState] = useState<CollaborationState>({
        room: null,
        isConnected: false,
        isHost: false,
        shareUrl: null,
        accessLevel: null,
        participants: new Map(),
        participantCount: 0,
        myColor: getRandomParticipantColor(),
        myCursor: null,
    })

    // Refs
    const channelRef = useRef<RealtimeChannel | null>(null)
    const heartbeatRef = useRef<NodeJS.Timeout | null>(null)

    // ═══════════════════════════════════════════════════════════════════════
    // CONNECT TO ROOM
    // ═══════════════════════════════════════════════════════════════════════

    const connect = useCallback(async () => {
        if (!userId) return

        let room: CollaborationRoom | null = null

        // Get room by share code or project
        if (shareCode) {
            const result = await getRoomByShareCode(shareCode)
            room = result.room
        } else if (projectId) {
            const token = await getToken({ template: 'supabase' })
            const result = await getRoomForProject(projectId, token || undefined)
            room = result.room
        }

        if (!room) {
            console.log('No active room found')
            return
        }

        const userName = user?.firstName || user?.username || 'Anonymous'

        // Create channel
        const channel = createCollaborationChannel(
            room.id,
            userId,
            userName,
            state.myColor
        )

        // Subscribe to presence
        subscribeToPresence(
            channel,
            // On sync
            (presenceState: RealtimePresenceState<CursorState>) => {
                const participants = new Map<string, CursorState>()
                Object.entries(presenceState).forEach(([key, states]) => {
                    if (states.length > 0 && key !== userId) {
                        participants.set(key, states[0] as CursorState)
                    }
                })
                setState(s => ({
                    ...s,
                    participants,
                    participantCount: participants.size + 1
                }))
            },
            // On join
            (key: string, cursor: CursorState) => {
                if (key !== userId) {
                    setState(s => {
                        const newParticipants = new Map(s.participants)
                        newParticipants.set(key, cursor)
                        return {
                            ...s,
                            participants: newParticipants,
                            participantCount: newParticipants.size + 1
                        }
                    })
                }
            },
            // On leave
            (key: string) => {
                setState(s => {
                    const newParticipants = new Map(s.participants)
                    newParticipants.delete(key)
                    return {
                        ...s,
                        participants: newParticipants,
                        participantCount: newParticipants.size + 1
                    }
                })
            }
        )

        // Subscribe to cursors
        subscribeToCursors(channel, (cursor: CursorState) => {
            if (cursor.userId !== userId) {
                setState(s => {
                    const newParticipants = new Map(s.participants)
                    newParticipants.set(cursor.userId, cursor)
                    return { ...s, participants: newParticipants }
                })
            }
        })

        // Subscribe to strokes
        if (onStrokeReceived) {
            subscribeToStrokes(channel, onStrokeReceived)
        }

        // Subscribe to objects
        if (onObjectReceived) {
            subscribeToObjects(channel, onObjectReceived)
        }

        // Subscribe and track presence
        await channel.subscribe(async (status) => {
            if (status === 'SUBSCRIBED') {
                // Track our presence
                await trackPresence(channel, {
                    userId,
                    userName,
                    userColor: state.myColor,
                    x: 0,
                    y: 0,
                })

                // Join room in database
                const token = await getToken({ template: 'supabase' })
                await joinRoom(room!.id, userId, userName, state.myColor, token || undefined)

                setState(s => ({
                    ...s,
                    room,
                    isConnected: true,
                    isHost: room!.created_by === userId,
                    shareUrl: getShareUrl(room!.share_code),
                    accessLevel: room!.access_level,
                }))
            }
        })

        channelRef.current = channel

        // Start heartbeat
        heartbeatRef.current = setInterval(async () => {
            const token = await getToken({ template: 'supabase' })
            // Heartbeat handled by presence
        }, 30000)

    }, [userId, user, shareCode, projectId, getToken, state.myColor, onStrokeReceived, onObjectReceived])

    // ═══════════════════════════════════════════════════════════════════════
    // DISCONNECT
    // ═══════════════════════════════════════════════════════════════════════

    const disconnect = useCallback(async () => {
        if (heartbeatRef.current) {
            clearInterval(heartbeatRef.current)
        }

        if (channelRef.current) {
            await supabase.removeChannel(channelRef.current)
            channelRef.current = null
        }

        if (state.room && userId) {
            const token = await getToken({ template: 'supabase' })
            await leaveRoom(state.room.id, userId, token || undefined)
        }

        setState(s => ({
            ...s,
            room: null,
            isConnected: false,
            participants: new Map(),
            participantCount: 0,
        }))
    }, [state.room, userId, getToken])

    // ═══════════════════════════════════════════════════════════════════════
    // CREATE ROOM
    // ═══════════════════════════════════════════════════════════════════════

    const createRoom = useCallback(async (
        targetProjectId: string,
        accessLevel: 'view' | 'edit' = 'edit'
    ): Promise<string | null> => {
        if (!userId) return null

        const token = await getToken({ template: 'supabase' })
        const result = await createCollaborationRoom(
            targetProjectId,
            userId,
            accessLevel,
            token || undefined
        )

        if (result.room) {
            setState(s => ({
                ...s,
                room: result.room,
                isHost: true,
                shareUrl: getShareUrl(result.room!.share_code),
                accessLevel: result.room!.access_level,
            }))
            return getShareUrl(result.room.share_code)
        }

        return null
    }, [userId, getToken])

    // ═══════════════════════════════════════════════════════════════════════
    // BROADCAST FUNCTIONS
    // ═══════════════════════════════════════════════════════════════════════

    const sendCursor = useCallback((x: number, y: number, tool?: string, isDrawing?: boolean) => {
        if (!channelRef.current || !userId || !user) return

        const cursor: CursorState = {
            userId,
            userName: user.firstName || user.username || 'Anonymous',
            userColor: state.myColor,
            x,
            y,
            tool,
            isDrawing,
        }

        broadcastCursor(channelRef.current, cursor)

        // Also update presence for reliability
        trackPresence(channelRef.current, cursor)

    }, [userId, user, state.myColor])

    const sendStroke = useCallback((event: Omit<StrokeEvent, 'userId'>) => {
        if (!channelRef.current || !userId) return
        if (state.accessLevel === 'view') return // View-only users can't draw

        broadcastStroke(channelRef.current, {
            ...event,
            userId,
        })
    }, [userId, state.accessLevel])

    const sendObject = useCallback((event: Omit<ObjectEvent, 'userId'>) => {
        if (!channelRef.current || !userId) return
        if (state.accessLevel === 'view') return

        broadcastObject(channelRef.current, {
            ...event,
            userId,
        })
    }, [userId, state.accessLevel])

    // ═══════════════════════════════════════════════════════════════════════
    // CLEANUP
    // ═══════════════════════════════════════════════════════════════════════

    useEffect(() => {
        return () => {
            disconnect()
        }
    }, [disconnect])

    // ═══════════════════════════════════════════════════════════════════════
    // RETURN
    // ═══════════════════════════════════════════════════════════════════════

    return {
        // State
        ...state,

        // Actions
        connect,
        disconnect,
        createRoom,

        // Broadcast
        sendCursor,
        sendStroke,
        sendObject,

        // Computed
        canEdit: state.accessLevel === 'edit',
        isViewOnly: state.accessLevel === 'view',
    }
}
