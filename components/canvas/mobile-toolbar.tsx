"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useCanvasStore } from "@/lib/store/canvas-store"
import {
    PenTool, Eraser, Undo, Redo, Palette,
    X, Plus, Menu, ChevronUp, ChevronDown, Zap
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface MobileToolbarProps {
    onRequestSensor: () => Promise<boolean>
    sensorActive: boolean
}

export function MobileToolbar({ onRequestSensor, sensorActive }: MobileToolbarProps) {
    const [isOpen, setIsOpen] = useState(false)
    const {
        tool, setTool, undo, redo, color, setColor,
        toggleMobileMode
    } = useCanvasStore()

    // Arc Menu Config - 48px+ tap targets for accessibility
    const menuItems = [
        { id: "pen", icon: <PenTool size={24} />, action: () => setTool("pen"), active: tool === "pen" },
        { id: "eraser", icon: <Eraser size={24} />, action: () => setTool("eraser"), active: tool === "eraser" },
        { id: "undo", icon: <Undo size={24} />, action: () => undo() },
        { id: "redo", icon: <Redo size={24} />, action: () => redo() },
        { id: "color", icon: <Palette size={24} />, action: () => setColor(color === "#000" ? "#ef4444" : "#000") }, // Simple toggle for now
        { id: "sensors", icon: <Zap size={24} className={sensorActive ? "fill-current text-yellow-400" : "text-muted-foreground"} />, action: async () => { await onRequestSensor() } },
    ]

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end pointer-events-none">
            {/* The Arc Menu */}
            <div className="relative w-48 h-48 pointer-events-none">
                <AnimatePresence>
                    {isOpen && menuItems.map((item, index) => {
                        // Calculate position on arc (Top-Left quadrant relative to button)
                        const angle = 180 + (90 / (menuItems.length - 1)) * index // 180 to 270 degrees
                        const radius = 100 // px
                        const rad = (angle * Math.PI) / 180
                        const x = Math.cos(rad) * radius
                        const y = Math.sin(rad) * radius

                        return (
                            <motion.button
                                key={item.id}
                                initial={{ x: 0, y: 0, opacity: 0, scale: 0.5 }}
                                animate={{ x, y, opacity: 1, scale: 1 }}
                                exit={{ x: 0, y: 0, opacity: 0, scale: 0.5 }}
                                transition={{ type: "spring", stiffness: 300, damping: 20, delay: index * 0.05 }}
                                onClick={() => {
                                    item.action()
                                    // setIsOpen(false) // Keep open for multi-action
                                }}
                                className={cn(
                                    "absolute bottom-0 right-0 w-14 h-14 rounded-full flex items-center justify-center shadow-lg border pointer-events-auto backdrop-blur-md",
                                    item.active
                                        ? "bg-accent text-white border-accent"
                                        : "bg-background/80 border-border text-foreground hover:bg-muted"
                                )}
                            >
                                {item.icon}
                            </motion.button>
                        )
                    })}
                </AnimatePresence>
            </div>

            {/* Main FAB (Trigger) */}
            <motion.button
                onClick={() => setIsOpen(!isOpen)}
                whileTap={{ scale: 0.9 }}
                className={cn(
                    "w-16 h-16 rounded-full bg-foreground text-background shadow-2xl flex items-center justify-center pointer-events-auto border-4 border-background/20 z-50",
                    isOpen && "bg-accent text-white"
                )}
            >
                <AnimatePresence mode="wait">
                    {isOpen ? (
                        <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                            <X size={28} strokeWidth={3} />
                        </motion.div>
                    ) : (
                        <motion.div key="menu" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                            <Menu size={28} strokeWidth={3} />
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.button>

            {/* Exit Mobile Mode Button (Top Left of this zone) */}
            <div className="absolute bottom-20 right-4 pointer-events-auto">
                <button
                    onClick={toggleMobileMode}
                    className="text-[10px] text-muted-foreground bg-background/50 px-2 py-1 rounded-full border border-border/50 hover:bg-background"
                >
                    Exit Mobile
                </button>
            </div>
        </div>
    )
}
