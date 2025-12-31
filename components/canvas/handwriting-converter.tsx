"use client"

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Type, Sparkles, X, Check } from 'lucide-react'
import { useCanvasStore } from '@/lib/store/canvas-store'
import { recognizeHandwriting } from '@/lib/ml/handwriting-recognition'
import { cn } from '@/lib/utils'

/**
 * Handwriting to Text Converter
 * Shows when pen strokes are selected
 */
export function HandwritingConverter() {
    const { selectedIds, paths, addText, deletePaths } = useCanvasStore()
    const [isConverting, setIsConverting] = useState(false)
    const [recognizedText, setRecognizedText] = useState<string | null>(null)
    const [confidence, setConfidence] = useState(0)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    // Check if selected paths contain pen strokes
    const selectedPaths = paths.filter(p => selectedIds.includes(p.id))
    const hasPenStrokes = selectedPaths.some(p =>
        p.type === 'path' || p.type === 'bezier'
    )

    const showConverter = hasPenStrokes && selectedIds.length > 0

    const handleConvert = async () => {
        if (selectedPaths.length === 0) return

        setIsConverting(true)
        setErrorMessage(null)

        try {
            const result = await recognizeHandwriting(selectedPaths)

            if (result) {
                setRecognizedText(result.text)
                setConfidence(result.confidence)
            } else {
                setErrorMessage("Couldn't recognize handwriting. Try drawing more clearly.")
            }
        } catch (error) {
            console.error('Conversion failed:', error)
            setErrorMessage('Recognition failed. Please try again.')
        } finally {
            setIsConverting(false)
        }
    }

    const handleAccept = () => {
        if (!recognizedText) return

        // Calculate center of selection
        let sumX = 0
        let sumY = 0
        let pointCount = 0

        selectedPaths.forEach(path => {
            path.points.forEach(pt => {
                sumX += pt.x
                sumY += pt.y
                pointCount++
            })
        })

        const centerX = sumX / pointCount
        const centerY = sumY / pointCount

        // Add text at center
        addText({ x: centerX, y: centerY }, recognizedText)

        // Delete original strokes
        deletePaths(selectedIds)

        // Reset
        setRecognizedText(null)
    }

    const handleCancel = () => {
        setRecognizedText(null)
    }

    if (!showConverter) return null

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className={cn(
                    "fixed bottom-24 right-4 z-[100]",
                    "bg-background/95 backdrop-blur-xl border border-border",
                    "rounded-2xl shadow-2xl p-4 w-80"
                )}
                data-ui="true"
                onPointerDown={(e) => e.stopPropagation()}
            >
                {!recognizedText ? (
                    <button
                        onClick={handleConvert}
                        disabled={isConverting}
                        title="Convert selected pen strokes to text (Ctrl+Shift+H)"
                        className={cn(
                            "w-full h-12 rounded-xl flex items-center justify-center gap-2",
                            "bg-accent text-background font-medium",
                            "hover:bg-accent/90 transition-all",
                            "disabled:opacity-50 disabled:cursor-not-allowed"
                        )}
                    >
                        {isConverting ? (
                            <>
                                <Sparkles size={18} className="animate-spin" />
                                <span>Converting...</span>
                            </>
                        ) : (
                            <>
                                <Type size={18} />
                                <span>Convert to Text</span>
                                <kbd className="ml-auto px-2 py-1 text-xs bg-background/20 rounded">
                                    Ctrl+Shift+H
                                </kbd>
                            </>
                        )}
                    </button>
                ) : (
                    <div className="space-y-3">
                        <div className="flex items-start gap-2">
                            <Type size={16} className="mt-1 text-accent" />
                            <div className="flex-1">
                                <div className="text-sm font-medium mb-1">Recognized:</div>
                                <input
                                    type="text"
                                    value={recognizedText}
                                    onChange={(e) => setRecognizedText(e.target.value)}
                                    className={cn(
                                        "w-full px-3 py-2 rounded-lg",
                                        "bg-muted border border-border",
                                        "text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                                    )}
                                />
                                <div className="text-xs text-muted-foreground mt-1">
                                    Confidence: {(confidence * 100).toFixed(0)}%
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <button
                                onClick={handleAccept}
                                className={cn(
                                    "flex-1 h-10 rounded-xl flex items-center justify-center gap-2",
                                    "bg-accent text-background font-medium",
                                    "hover:bg-accent/90 transition-all"
                                )}
                            >
                                <Check size={16} />
                                <span>Accept</span>
                            </button>
                            <button
                                onClick={handleCancel}
                                className={cn(
                                    "flex-1 h-10 rounded-xl flex items-center justify-center gap-2",
                                    "bg-muted text-foreground font-medium",
                                    "hover:bg-muted/80 transition-all"
                                )}
                            >
                                <X size={16} />
                                <span>Cancel</span>
                            </button>
                        </div>
                    </div>
                )}
            </motion.div>
        </AnimatePresence>
    )
}
