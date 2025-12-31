"use client"

import { Users, Circle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { PresenceState } from '@/lib/collaboration/cursor-sync'
import { cn } from '@/lib/utils'

interface Props {
    presenceStates: PresenceState[]
    className?: string
}

/**
 * User List Panel
 * Shows who's currently online/collaborating
 */
export function UserListPanel({ presenceStates, className }: Props) {
    const onlineUsers = presenceStates.filter(u => u.isOnline)

    return (
        <div className={cn("flex items-center gap-3", className)}>
            {/* Active Users Count */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted border border-border">
                <Users size={16} className="text-muted-foreground" />
                <span className="text-sm font-medium">{onlineUsers.length}</span>
            </div>

            {/* User Avatars */}
            <div className="flex -space-x-2">
                <AnimatePresence>
                    {onlineUsers.slice(0, 5).map((user) => (
                        <motion.div
                            key={user.userId}
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0 }}
                            className="relative"
                        >
                            <div
                                className={cn(
                                    "w-8 h-8 rounded-full border-2 border-background",
                                    "flex items-center justify-center text-xs font-medium text-white",
                                    "ring-2 ring-offset-2 ring-offset-background"
                                )}
                                style={{
                                    backgroundColor: user.userColor
                                }}
                                title={user.userName}
                            >
                                {user.userName.charAt(0).toUpperCase()}
                            </div>

                            {/* Online Indicator */}
                            <Circle
                                size={8}
                                className="absolute bottom-0 right-0 fill-green-500 text-green-500"
                            />
                        </motion.div>
                    ))}
                </AnimatePresence>

                {/* +N more */}
                {onlineUsers.length > 5 && (
                    <div className="w-8 h-8 rounded-full bg-muted border-2 border-background flex items-center justify-center text-xs font-medium">
                        +{onlineUsers.length - 5}
                    </div>
                )}
            </div>
        </div>
    )
}
