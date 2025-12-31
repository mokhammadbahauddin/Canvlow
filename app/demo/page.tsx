"use client"

import { useEffect, useState } from "react"
import { DynamicInfiniteCanvas, DynamicCanvasTour } from "@/lib/dynamic-imports"
import { PomodoroEngine } from "@/components/canvas/pomodoro-engine"
import { ActionNotifier } from "@/components/canvas/action-notifier"
import { CanvasErrorBoundary } from "@/components/error-boundary"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { SignUpButton } from "@clerk/nextjs"
import { X, Sparkles, Clock, Save, Infinity as InfinityIcon } from "lucide-react"
import Link from "next/link"

// Demo session timer (5 minutes before prompting signup)
const DEMO_PROMPT_TIME = 5 * 60 * 1000 // 5 minutes

export default function DemoPage() {
    const router = useRouter()
    const [showPrompt, setShowPrompt] = useState(false)
    const [timeUsed, setTimeUsed] = useState(0)
    const [dismissed, setDismissed] = useState(false)

    // Track demo session time
    useEffect(() => {
        const startTime = Date.now()
        const interval = setInterval(() => {
            const elapsed = Date.now() - startTime
            setTimeUsed(elapsed)

            // Show signup prompt after 5 minutes
            if (elapsed >= DEMO_PROMPT_TIME && !dismissed) {
                setShowPrompt(true)
            }
        }, 1000)

        return () => clearInterval(interval)
    }, [dismissed])

    // Format time for display
    const formatTime = (ms: number) => {
        const minutes = Math.floor(ms / 60000)
        const seconds = Math.floor((ms % 60000) / 1000)
        return `${minutes}:${seconds.toString().padStart(2, '0')}`
    }

    return (
        <CanvasErrorBoundary>
            <main className="h-screen w-full overflow-hidden bg-background text-foreground relative">
                {/* Demo Mode Banner */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-3">
                    <div className="bg-amber-500/20 backdrop-blur-xl border border-amber-500/30 rounded-full px-4 py-2 flex items-center gap-3 shadow-lg">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Demo Mode</span>
                        </div>
                        <div className="text-xs text-amber-300/80 flex items-center gap-1">
                            <Clock size={12} />
                            {formatTime(timeUsed)}
                        </div>
                        <SignUpButton mode="modal">
                            <button className="bg-white text-black text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full hover:bg-amber-100 transition-colors">
                                Save Work →
                            </button>
                        </SignUpButton>
                    </div>
                </div>

                {/* Main Canvas (same as /canvas but without AutoSave for guests) */}
                <ActionNotifier />
                <PomodoroEngine />
                {/* Note: No AutoSave - demo data is localStorage only */}
                <DynamicInfiniteCanvas onBackToDashboard={() => router.push("/")} />
                <DynamicCanvasTour />

                {/* Signup Prompt Modal (appears after 5 min) */}
                <AnimatePresence>
                    {showPrompt && !dismissed && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[300] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6"
                        >
                            <motion.div
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.9, opacity: 0 }}
                                className="bg-card border border-border rounded-2xl p-8 max-w-md w-full shadow-2xl relative"
                            >
                                <button
                                    onClick={() => {
                                        setShowPrompt(false)
                                        setDismissed(true)
                                    }}
                                    className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    <X size={20} />
                                </button>

                                <div className="text-center">
                                    <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                                        <InfinityIcon size={32} className="text-white" />
                                    </div>

                                    <h2 className="text-2xl font-bold mb-2">Enjoying Infinite Ideas?</h2>
                                    <p className="text-muted-foreground mb-6">
                                        You've been creating for {formatTime(timeUsed)}! Sign up for free to:
                                    </p>

                                    <ul className="text-left space-y-3 mb-8">
                                        <li className="flex items-center gap-3 text-sm">
                                            <Save size={16} className="text-purple-500" />
                                            <span>Save your work permanently</span>
                                        </li>
                                        <li className="flex items-center gap-3 text-sm">
                                            <Sparkles size={16} className="text-purple-500" />
                                            <span>Access from any device</span>
                                        </li>
                                        <li className="flex items-center gap-3 text-sm">
                                            <Clock size={16} className="text-purple-500" />
                                            <span>Focus Timer & productivity tools</span>
                                        </li>
                                    </ul>

                                    <div className="flex flex-col gap-3">
                                        <SignUpButton mode="modal">
                                            <button className="w-full py-3 rounded-xl bg-[#a855f7] hover:bg-[#9333ea] text-white font-bold transition-all">
                                                Sign Up Free
                                            </button>
                                        </SignUpButton>
                                        <button
                                            onClick={() => {
                                                setShowPrompt(false)
                                                setDismissed(true)
                                            }}
                                            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                                        >
                                            Continue without saving
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
        </CanvasErrorBoundary>
    )
}
