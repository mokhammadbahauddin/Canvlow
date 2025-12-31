"use client"

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CursorPosition } from '@/lib/collaboration/cursor-sync'

interface CollaboratorCursor {
    userId: string
    userName: string
    userColor: string
    x: number
    y: number
    lastUpdate: number
}

interface Props {
    cursors: CursorPosition[]
    canvasRotation?: number
}

/**
 * Collaborator Cursors
 * Renders real-time cursors for other users
 */
export function CollaboratorCursors({ cursors, canvasRotation = 0 }: Props) {
    const [activeCursors, setActiveCursors] = useState<Map<string, CollaboratorCursor>>(new Map())

    // Update cursor positions with smooth interpolation
    useEffect(() => {
        cursors.forEach(cursor => {
            setActiveCursors(prev => {
                const newMap = new Map(prev)
                newMap.set(cursor.userId, {
                    ...cursor,
                    lastUpdate: Date.now()
                })
                return newMap
            })
        })

        // Remove stale cursors (>3s old)
        const cleanupInterval = setInterval(() => {
            const now = Date.now()
            setActiveCursors(prev => {
                const newMap = new Map(prev)
                for (const [userId, cursor] of newMap.entries()) {
                    if (now - cursor.lastUpdate > 3000) {
                        newMap.delete(userId)
                    }
                }
                return newMap
            })
        }, 1000)

        return () => clearInterval(cleanupInterval)
    }, [cursors])

    return (
        <div className="pointer-events-none fixed inset-0 z-[1000]">
            <AnimatePresence>
                {Array.from(activeCursors.values()).map(cursor => (
                    <motion.div
                        key={cursor.userId}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{
                            opacity: 1,
                            scale: 1,
                            x: cursor.x,
                            y: cursor.y
                        }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                        className="absolute"
                        style={{
                            transform: `rotate(${-canvasRotation}deg)`,
                            transformOrigin: '0 0'
                        }}
                    >
                        {/* Cursor Icon */}
                        <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }}
                        >
                            <path
                                d="M5 3L19 12L12 14L9 21L5 3Z"
                                fill={cursor.userColor}
                                stroke="white"
                                strokeWidth="1.5"
                            />
                        </svg>

                        {/* Name Label */}
                        <div
                            className="absolute top-6 left-2 px-2 py-1 rounded-md text-xs font-medium whitespace-nowrap"
                            style={{
                                backgroundColor: cursor.userColor,
                                color: 'white',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                            }}
                        >
                            {cursor.userName}
                        </div>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    )
}
