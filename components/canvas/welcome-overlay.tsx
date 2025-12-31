"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Sparkles, Navigation, PenTool, Keyboard } from "lucide-react"
import { cn } from "@/lib/utils"

export function WelcomeOverlay() {
    const [isVisible, setIsVisible] = useState(false)

    useEffect(() => {
        // Check if user has seen welcome screen
        const hasSeenWelcome = localStorage.getItem("canvas-welcome-mvp-v1")
        if (!hasSeenWelcome) {
            // Small delay to appear after canvas loads
            const timer = setTimeout(() => setIsVisible(true), 1000)
            return () => clearTimeout(timer)
        }
    }, [])

    // Manage body cursor state
    useEffect(() => {
        if (isVisible) {
            document.body.classList.add("welcome-open")
        } else {
            document.body.classList.remove("welcome-open")
        }
        return () => document.body.classList.remove("welcome-open")
    }, [isVisible])

    const handleClose = () => {
        setIsVisible(false)
        localStorage.setItem("canvas-welcome-mvp-v1", "true")

        // Trigger the tour after welcome closes
        window.dispatchEvent(new Event("welcome-closed"))
    }

    if (!isVisible) return null

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 md:p-0 cursor-default pointer-events-auto"
                onClick={handleClose} // Click outside to close
            >
                {/* Force cursor restoration style */}
                <style jsx global>{`
                    body.welcome-open { cursor: default !important; }
                `}</style>
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    transition={{ type: "spring", damping: 25, stiffness: 300 }}
                    className="w-full max-w-lg bg-[#0a0a0a] border border-white/10 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
                    onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
                >
                    {/* Header */}
                    <div className="relative p-8 pb-0 flex items-start justify-between shrink-0">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] flex items-center justify-center shadow-lg shadow-indigo-500/20">
                                <Sparkles className="text-white" size={24} />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-white tracking-tight">Infinite Ideas</h1>
                                <p className="text-xs font-bold tracking-widest text-indigo-400 uppercase mt-0.5">V1.0 STUDIO MVP</p>
                            </div>
                        </div>
                        <button
                            onClick={handleClose}
                            className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/40 hover:text-white transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Content - Scrollable on mobile */}
                    <div className="p-8 space-y-8 overflow-y-auto custom-scrollbar">
                        <div className="space-y-6">
                            {/* Feature 1 */}
                            <div className="flex gap-4 group">
                                <div className="w-12 h-12 rounded-2xl bg-[#6366f1]/10 flex items-center justify-center shrink-0 group-hover:bg-[#6366f1]/20 transition-colors">
                                    <Navigation className="text-[#6366f1]" size={24} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-white mb-1">Fluid Workspace</h3>
                                    <p className="text-sm text-zinc-400 leading-relaxed">
                                        Scroll/drag to pan, pinch or Ctrl+Scroll to zoom. Experience a truly infinite canvas without boundaries.
                                    </p>
                                </div>
                            </div>

                            {/* Feature 2 */}
                            <div className="flex gap-4 group">
                                <div className="w-12 h-12 rounded-2xl bg-[#a855f7]/10 flex items-center justify-center shrink-0 group-hover:bg-[#a855f7]/20 transition-colors">
                                    <PenTool className="text-[#a855f7]" size={24} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-white mb-1">Professional Ink</h3>
                                    <p className="text-sm text-zinc-400 leading-relaxed">
                                        High-performance drawing with smoothing, pressure sensitivity, and reliable palm rejection.
                                    </p>
                                </div>
                            </div>

                            {/* Feature 3 */}
                            <div className="flex gap-4 group">
                                <div className="w-12 h-12 rounded-2xl bg-[#ec4899]/10 flex items-center justify-center shrink-0 group-hover:bg-[#ec4899]/20 transition-colors">
                                    <Keyboard className="text-[#ec4899]" size={24} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-white mb-1">Power Shortcuts</h3>
                                    <p className="text-sm text-zinc-400 leading-relaxed">
                                        Ctrl+Z undo, Del to delete, Space to pan. Use standard creative app shortcuts for maximum speed.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* CTA */}
                        <div className="pt-4 space-y-3">
                            <button
                                onClick={handleClose}
                                className="w-full py-4 rounded-xl bg-gradient-to-r from-[#6366f1] to-[#a855f7] text-white font-bold text-lg hover:shadow-lg hover:shadow-indigo-500/25 active:scale-[0.98] transition-all"
                            >
                                Enter the Studio
                            </button>
                            <p className="text-center text-[10px] text-zinc-600 font-medium uppercase tracking-widest">
                                Your work is secured locally & in the cloud
                            </p>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    )
}
