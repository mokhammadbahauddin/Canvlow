"use client"

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, Check, X, EyeOff } from 'lucide-react'
import { useCanvasStore } from '@/lib/store/canvas-store'
import { recognizeShape, ShapeRecognitionResult } from '@/lib/ml/shape-recognition'
import { cn } from '@/lib/utils'

const STORAGE_KEY = 'shape-converter-disabled'

/**
 * Shape Auto-Correction
 * Shows toast suggestion when rough shape detected
 */
export function ShapeConverter() {
    const { paths, addShape, deletePaths } = useCanvasStore()
    const [suggestion, setSuggestion] = useState<{
        pathId: string
        result: ShapeRecognitionResult
    } | null>(null)
    const [isDisabled, setIsDisabled] = useState(false)
    const lastPathCountRef = useRef(0)

    // Check if user disabled shape suggestions
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const disabled = localStorage.getItem(STORAGE_KEY) === 'true'
            setIsDisabled(disabled)
        }
    }, [])

    // Monitor for new pen strokes
    useEffect(() => {
        if (isDisabled) return // Skip if user disabled

        const currentPathCount = paths.length

        // New path added
        if (currentPathCount > lastPathCountRef.current) {
            const lastPath = paths[paths.length - 1]

            // Only analyze pen strokes
            if (lastPath.type === 'path') {
                // Longer delay to avoid annoying popups
                const timer = setTimeout(async () => {
                    const result = await recognizeShape(lastPath)

                    // Higher threshold for less false positives
                    if (result && result.confidence > 0.85) {
                        setSuggestion({
                            pathId: lastPath.id,
                            result
                        })
                    }
                }, 1500) // Increased from 300ms

                return () => clearTimeout(timer)
            }
        }

        lastPathCountRef.current = currentPathCount
    }, [paths, isDisabled])

    const handleAccept = () => {
        if (!suggestion) return

        const { pathId, result } = suggestion
        const path = paths.find(p => p.id === pathId)
        if (!path) return

        // Create perfect shape
        const { perfectShape } = result
        const start = perfectShape.points[0]
        const end = perfectShape.points[perfectShape.points.length - 1]

        addShape(
            perfectShape.type as any,
            start,
            end
        )

        // Delete rough sketch
        deletePaths([pathId])

        // Clear suggestion
        setSuggestion(null)
    }

    const handleDismiss = () => {
        setSuggestion(null)
    }

    const handleDontShowAgain = () => {
        localStorage.setItem(STORAGE_KEY, 'true')
        setIsDisabled(true)
        setSuggestion(null)
    }

    if (!suggestion || isDisabled) return null

    const { result } = suggestion

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, x: 20, y: 20 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                exit={{ opacity: 0, x: 20, y: 20 }}
                className={cn(
                    "fixed bottom-24 right-6 z-[100]",
                    "bg-background/95 backdrop-blur-xl border border-border",
                    "rounded-2xl shadow-2xl p-3 min-w-[280px]"
                )}
                data-ui="true"
                onPointerDown={(e) => e.stopPropagation()}
            >
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                        <Sparkles size={20} className="text-accent" />
                    </div>

                    <div className="flex-1">
                        <div className="text-sm font-medium mb-1">
                            Convert to perfect {result.shapeType}?
                        </div>
                        <div className="text-xs text-muted-foreground">
                            {(result.confidence * 100).toFixed(0)}% confidence
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button
                            onClick={handleAccept}
                            className={cn(
                                "w-9 h-9 rounded-lg flex items-center justify-center",
                                "bg-accent text-background",
                                "hover:bg-accent/90 transition-all"
                            )}
                            title="Accept"
                        >
                            <Check size={18} />
                        </button>
                        <button
                            onClick={handleDismiss}
                            className={cn(
                                "w-9 h-9 rounded-lg flex items-center justify-center",
                                "bg-muted text-foreground",
                                "hover:bg-muted/80 transition-all"
                            )}
                            title="Dismiss"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Don't show again option */}
                <button
                    onClick={handleDontShowAgain}
                    className="w-full mt-2 pt-2 border-t border-border/50 text-[10px] text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1"
                >
                    <EyeOff size={10} />
                    Don't show again
                </button>
            </motion.div>
        </AnimatePresence>
    )
}
