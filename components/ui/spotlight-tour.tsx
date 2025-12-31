"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { X, ChevronRight, ChevronLeft, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"

export interface TourStep {
    target: string // CSS selector for the element to highlight
    title: string
    description: string
    position?: "top" | "bottom" | "left" | "right" | "center"
    action?: string // Optional action hint
}

interface SpotlightTourProps {
    steps: TourStep[]
    onComplete: () => void
    onSkip: () => void
    storageKey: string
}

export function SpotlightTour({ steps, onComplete, onSkip, storageKey }: SpotlightTourProps) {
    const [currentStep, setCurrentStep] = useState(0)
    const [targetRect, setTargetRect] = useState<DOMRect | null>(null)
    const [show, setShow] = useState(false)
    const observerRef = useRef<ResizeObserver | null>(null)

    // Check if tour should be shown
    useEffect(() => {
        const hasSeen = localStorage.getItem(storageKey)
        if (!hasSeen) {
            // Delay to allow DOM to settle
            const timer = setTimeout(() => setShow(true), 500)
            return () => clearTimeout(timer)
        }
    }, [storageKey])

    // Find and track target element
    const updateTargetRect = useCallback(() => {
        if (!show || currentStep >= steps.length) return

        const step = steps[currentStep]
        const target = document.querySelector(step.target)

        if (target) {
            const rect = target.getBoundingClientRect()
            setTargetRect(rect)

            // Scroll element into view if needed
            target.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" })
        } else {
            setTargetRect(null)
        }
    }, [currentStep, steps, show])

    useEffect(() => {
        updateTargetRect()

        // Observe for resize/layout changes
        const resizeObserver = new ResizeObserver(updateTargetRect)
        observerRef.current = resizeObserver

        const target = document.querySelector(steps[currentStep]?.target || "")
        if (target) {
            resizeObserver.observe(target)
        }

        window.addEventListener("resize", updateTargetRect)
        window.addEventListener("scroll", updateTargetRect, true)

        return () => {
            resizeObserver.disconnect()
            window.removeEventListener("resize", updateTargetRect)
            window.removeEventListener("scroll", updateTargetRect, true)
        }
    }, [currentStep, steps, updateTargetRect])

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(prev => prev + 1)
        } else {
            handleComplete()
        }
    }

    const handlePrev = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1)
        }
    }

    const handleComplete = () => {
        localStorage.setItem(storageKey, "true")
        setShow(false)
        onComplete()
    }

    const handleSkip = () => {
        localStorage.setItem(storageKey, "true")
        setShow(false)
        onSkip()
    }

    if (!show) return null

    const step = steps[currentStep]
    const padding = 12 // Padding around highlighted element

    // Calculate tooltip position
    const getTooltipStyle = (): React.CSSProperties => {
        if (!targetRect) {
            return {
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)"
            }
        }

        const pos = step.position || "bottom"
        const tooltipWidth = 320
        const tooltipHeight = 180
        const gap = 16

        switch (pos) {
            case "top":
                return {
                    bottom: `${window.innerHeight - targetRect.top + gap}px`,
                    left: `${targetRect.left + targetRect.width / 2}px`,
                    transform: "translateX(-50%)"
                }
            case "bottom":
                return {
                    top: `${targetRect.bottom + gap}px`,
                    left: `${targetRect.left + targetRect.width / 2}px`,
                    transform: "translateX(-50%)"
                }
            case "left":
                return {
                    top: `${targetRect.top + targetRect.height / 2}px`,
                    right: `${window.innerWidth - targetRect.left + gap}px`,
                    transform: "translateY(-50%)"
                }
            case "right":
                return {
                    top: `${targetRect.top + targetRect.height / 2}px`,
                    left: `${targetRect.right + gap}px`,
                    transform: "translateY(-50%)"
                }
            default:
                return {
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)"
                }
        }
    }

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[10000] pointer-events-auto">
                {/* Dark overlay with cutout */}
                <svg className="absolute inset-0 w-full h-full">
                    <defs>
                        <mask id="spotlight-mask">
                            <rect x="0" y="0" width="100%" height="100%" fill="white" />
                            {targetRect && (
                                <motion.rect
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    x={targetRect.left - padding}
                                    y={targetRect.top - padding}
                                    width={targetRect.width + padding * 2}
                                    height={targetRect.height + padding * 2}
                                    rx="16"
                                    fill="black"
                                />
                            )}
                        </mask>
                    </defs>
                    <rect
                        x="0"
                        y="0"
                        width="100%"
                        height="100%"
                        fill="rgba(0, 0, 0, 0.75)"
                        mask="url(#spotlight-mask)"
                        className="backdrop-blur-sm"
                    />
                </svg>

                {/* Highlight ring around target */}
                {targetRect && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="absolute pointer-events-none"
                        style={{
                            top: targetRect.top - padding,
                            left: targetRect.left - padding,
                            width: targetRect.width + padding * 2,
                            height: targetRect.height + padding * 2,
                        }}
                    >
                        <div className="absolute inset-0 rounded-2xl border-2 border-accent animate-pulse" />
                        <div className="absolute inset-0 rounded-2xl shadow-[0_0_30px_rgba(0,229,255,0.4)]" />
                    </motion.div>
                )}

                {/* Tooltip card */}
                <motion.div
                    key={currentStep}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    className="absolute w-80 bg-background/95 backdrop-blur-xl border border-border rounded-3xl shadow-2xl overflow-hidden"
                    style={getTooltipStyle()}
                >
                    {/* Header */}
                    <div className="p-6 pb-4">
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center">
                                    <Sparkles size={18} className="text-accent" />
                                </div>
                                <div>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                        Step {currentStep + 1} of {steps.length}
                                    </span>
                                </div>
                            </div>
                            <button
                                onClick={handleSkip}
                                className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
                            >
                                <X size={14} className="text-muted-foreground" />
                            </button>
                        </div>

                        <h3 className="text-xl font-black text-foreground mb-2">{step.title}</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>

                        {step.action && (
                            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/10 border border-accent/20">
                                <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-accent">
                                    {step.action}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Navigation Footer */}
                    <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center justify-between">
                        <button
                            onClick={handlePrev}
                            disabled={currentStep === 0}
                            className={cn(
                                "flex items-center gap-1 text-sm font-bold transition-colors",
                                currentStep === 0 ? "text-muted-foreground/30 cursor-not-allowed" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <ChevronLeft size={16} /> Back
                        </button>

                        <div className="flex gap-1.5">
                            {steps.map((_, idx) => (
                                <div
                                    key={idx}
                                    className={cn(
                                        "h-1.5 rounded-full transition-all duration-300",
                                        idx === currentStep ? "w-6 bg-accent" : "w-1.5 bg-muted-foreground/30"
                                    )}
                                />
                            ))}
                        </div>

                        <button
                            onClick={handleNext}
                            className="flex items-center gap-1 text-sm font-bold text-accent hover:text-accent/80 transition-colors"
                        >
                            {currentStep === steps.length - 1 ? "Finish" : "Next"} <ChevronRight size={16} />
                        </button>
                    </div>
                </motion.div>

                {/* Click anywhere to skip hint */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2">
                    <span className="text-xs font-medium text-white/40">Press ESC or click X to skip</span>
                </div>
            </div>
        </AnimatePresence>
    )
}
