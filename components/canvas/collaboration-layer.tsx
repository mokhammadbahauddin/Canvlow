"use client"

import { useEffect, useRef, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { CursorState } from "@/lib/collaboration"
import { MousePointer2 } from "lucide-react"

interface CollaborationLayerProps {
    participants: Map<string, CursorState>
    panX: number
    panY: number
    scale: number
}

// Tool icons for cursor display
const toolIcons: Record<string, string> = {
    pen: "✏️",
    pencil: "🖊️",
    marker: "🖌️",
    highlighter: "🖍️",
    eraser: "🧹",
    select: "👆",
    text: "T",
    rectangle: "⬜",
    circle: "⭕",
    arrow: "➡️",
    line: "━",
    sticky: "📝",
}

export function CollaborationLayer({
    participants,
    panX,
    panY,
    scale
}: CollaborationLayerProps) {

    // Convert map to array for rendering
    const participantList = useMemo(() =>
        Array.from(participants.entries()).map(([id, cursor]) => ({
            id,
            ...cursor,
        })),
        [participants]
    )

    if (participantList.length === 0) return null

    return (
        <div
            className="absolute inset-0 pointer-events-none z-[500] overflow-hidden"
            style={{
                // Apply canvas transform to cursors
                transform: `translate(${panX}px, ${panY}px) scale(${scale})`,
                transformOrigin: '0 0',
            }}
        >
            <AnimatePresence>
                {participantList.map((participant) => (
                    <motion.div
                        key={participant.id}
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{
                            opacity: 1,
                            scale: 1,
                            x: participant.x,
                            y: participant.y,
                        }}
                        exit={{ opacity: 0, scale: 0 }}
                        transition={{
                            type: "spring",
                            damping: 30,
                            stiffness: 400,
                            mass: 0.5,
                        }}
                        className="absolute top-0 left-0"
                        style={{
                            // Counter-scale to keep cursor size consistent
                            transform: `scale(${1 / scale})`,
                            transformOrigin: '0 0',
                        }}
                    >
                        {/* Cursor */}
                        <div className="relative">
                            {/* Cursor Icon */}
                            <div
                                className="drop-shadow-lg"
                                style={{ color: participant.userColor }}
                            >
                                <MousePointer2
                                    size={20}
                                    fill={participant.userColor}
                                    strokeWidth={1.5}
                                    className="transform -rotate-[15deg]"
                                />
                            </div>

                            {/* Drawing indicator ring */}
                            {participant.isDrawing && (
                                <motion.div
                                    initial={{ scale: 0.8, opacity: 0 }}
                                    animate={{ scale: [1, 1.5, 1], opacity: [0.8, 0.4, 0.8] }}
                                    transition={{ repeat: Infinity, duration: 1 }}
                                    className="absolute top-0 left-0 w-6 h-6 rounded-full border-2"
                                    style={{ borderColor: participant.userColor }}
                                />
                            )}

                            {/* Name Label */}
                            <motion.div
                                initial={{ opacity: 0, y: -5 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="absolute top-5 left-5 whitespace-nowrap"
                            >
                                <div
                                    className="flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold shadow-lg backdrop-blur-sm"
                                    style={{
                                        backgroundColor: participant.userColor,
                                        color: 'white',
                                    }}
                                >
                                    {/* Tool indicator */}
                                    {participant.tool && toolIcons[participant.tool] && (
                                        <span className="text-xs opacity-80">
                                            {toolIcons[participant.tool]}
                                        </span>
                                    )}
                                    <span className="max-w-[80px] truncate">
                                        {participant.userName}
                                    </span>
                                </div>
                            </motion.div>
                        </div>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    )
}

// ═══════════════════════════════════════════════════════════════════════════
// PRESENCE INDICATOR (for header/toolbar)
// ═══════════════════════════════════════════════════════════════════════════

interface PresenceIndicatorProps {
    participants: Map<string, CursorState>
    maxShow?: number
}

export function PresenceIndicator({ participants, maxShow = 4 }: PresenceIndicatorProps) {
    const participantList = Array.from(participants.values())
    const visibleParticipants = participantList.slice(0, maxShow)
    const extraCount = participantList.length - maxShow

    if (participantList.length === 0) return null

    return (
        <div className="flex items-center -space-x-2">
            {visibleParticipants.map((participant, i) => (
                <motion.div
                    key={participant.userId}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="relative"
                >
                    <div
                        className="w-7 h-7 rounded-full border-2 border-background flex items-center justify-center text-[10px] font-bold text-white shadow-md"
                        style={{ backgroundColor: participant.userColor }}
                        title={participant.userName}
                    >
                        {participant.userName.charAt(0).toUpperCase()}
                    </div>
                    {/* Online dot */}
                    <div
                        className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-background"
                    />
                </motion.div>
            ))}

            {extraCount > 0 && (
                <div className="w-7 h-7 rounded-full bg-muted border-2 border-background flex items-center justify-center text-[10px] font-bold text-muted-foreground">
                    +{extraCount}
                </div>
            )}
        </div>
    )
}
