/**
 * Real-Time Cursor Sync
 * Broadcasts cursor positions using Supabase Realtime
 * 
 * Target: <50ms latency, 60fps updates
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export interface CursorPosition {
    userId: string
    userName: string
    userColor: string
    x: number
    y: number
    timestamp: number
}

export interface PresenceState {
    userId: string
    userName: string
    userColor: string
    isOnline: boolean
    lastSeen: number
}

/**
 * Cursor Sync Manager
 */
export class CursorSyncManager {
    private supabase: ReturnType<typeof createClient>
    private channel: any
    private canvasId: string
    private userId: string
    private userName: string
    private userColor: string
    private lastBroadcast: number = 0
    private throttleMs: number = 16 // ~60fps

    constructor(canvasId: string, userId: string, userName: string) {
        this.supabase = createClient(supabaseUrl, supabaseKey)
        this.canvasId = canvasId
        this.userId = userId
        this.userName = userName
        this.userColor = this.generateUserColor(userId)
    }

    /**
     * Generate consistent color for user
     */
    private generateUserColor(userId: string): string {
        const colors = [
            '#FF6B6B', // Red
            '#4ECDC4', // Teal
            '#45B7D1', // Blue
            '#FFA07A', // Orange
            '#98D8C8', // Mint
            '#F7DC6F', // Yellow
            '#BB8FCE', // Purple
            '#85C1E2', // Sky
        ]

        const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
        return colors[hash % colors.length]
    }

    /**
     * Join cursor sync channel
     */
    async join(onCursorUpdate: (cursor: CursorPosition) => void, onPresenceUpdate: (states: PresenceState[]) => void) {
        this.channel = this.supabase.channel(`canvas:${this.canvasId}`)
            .on('broadcast', { event: 'cursor' }, ({ payload }) => {
                if (payload.userId !== this.userId) {
                    onCursorUpdate(payload as CursorPosition)
                }
            })
            .on('presence', { event: 'sync' }, () => {
                const state = this.channel.presenceState()
                const presenceList = Object.values(state).flat() as PresenceState[]
                onPresenceUpdate(presenceList)
            })
            .subscribe(async (status) => {
                if (status === 'SUBSCRIBED') {
                    await this.channel.track({
                        userId: this.userId,
                        userName: this.userName,
                        userColor: this.userColor,
                        isOnline: true,
                        lastSeen: Date.now()
                    })
                }
            })
    }

    /**
     * Broadcast cursor position (throttled)
     */
    broadcastCursor(x: number, y: number) {
        const now = Date.now()

        if (now - this.lastBroadcast < this.throttleMs) {
            return // Throttle
        }

        this.lastBroadcast = now

        this.channel?.send({
            type: 'broadcast',
            event: 'cursor',
            payload: {
                userId: this.userId,
                userName: this.userName,
                userColor: this.userColor,
                x,
                y,
                timestamp: now
            }
        })
    }

    /**
     * Leave channel
     */
    async leave() {
        if (this.channel) {
            await this.channel.unsubscribe()
        }
    }
}
