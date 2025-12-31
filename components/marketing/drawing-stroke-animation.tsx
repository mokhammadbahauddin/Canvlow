"use client"

import { motion, useInView } from "framer-motion"
import { useRef } from "react"

interface DrawingStrokeAnimationProps {
    className?: string
    color?: string
    strokeWidth?: number
    duration?: number
    delay?: number
}

/**
 * DrawingStrokeAnimation
 * 
 * Animated SVG that draws flowing strokes on viewport entry.
 * Represents the "infinite canvas" concept with electric blue strokes.
 */
export function DrawingStrokeAnimation({
    className = "",
    color = "#00e5ff",
    strokeWidth = 3,
    duration = 2,
    delay = 0
}: DrawingStrokeAnimationProps) {
    const ref = useRef<SVGSVGElement>(null)
    const isInView = useInView(ref, { once: true, amount: 0.3 })

    // Multiple flowing paths that represent creative drawing
    const paths = [
        // Main flowing curve
        "M20,80 Q60,20 100,60 T180,40 Q220,80 260,50 T340,70",
        // Secondary accent stroke
        "M40,120 Q80,80 120,100 T200,90 Q240,110 280,85",
        // Small detail strokes
        "M60,50 Q80,30 100,45",
        "M200,100 Q220,80 240,95",
        // Circle accent
        "M280,60 A10,10 0 1,1 280,61",
    ]

    const pathVariants = {
        hidden: { pathLength: 0, opacity: 0 },
        visible: (i: number) => ({
            pathLength: 1,
            opacity: 1,
            transition: {
                delay: delay + (i * 0.3),
                duration: duration,
                ease: [0.4, 0, 0.2, 1] as [number, number, number, number]
            }
        })
    }

    return (
        <svg
            ref={ref}
            viewBox="0 0 360 160"
            className={`w-full h-auto ${className}`}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Glow filter */}
            <defs>
                <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                    <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>

                <linearGradient id="strokeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={color} stopOpacity="0.5" />
                    <stop offset="50%" stopColor={color} stopOpacity="1" />
                    <stop offset="100%" stopColor={color} stopOpacity="0.5" />
                </linearGradient>
            </defs>

            {paths.map((d, i) => (
                <motion.path
                    key={i}
                    d={d}
                    stroke="url(#strokeGradient)"
                    strokeWidth={strokeWidth - (i > 2 ? 1 : 0)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter="url(#glow)"
                    custom={i}
                    variants={pathVariants}
                    initial="hidden"
                    animate={isInView ? "visible" : "hidden"}
                />
            ))}

            {/* Animated dot at the end (pen nib) */}
            <motion.circle
                cx="340"
                cy="70"
                r="6"
                fill={color}
                filter="url(#glow)"
                initial={{ scale: 0, opacity: 0 }}
                animate={isInView ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                transition={{ delay: delay + duration + 0.5, duration: 0.3, type: "spring" }}
            />
        </svg>
    )
}

/**
 * DrawingStrokesBackground
 * 
 * Full-width background animation with multiple stroke sets.
 */
export function DrawingStrokesBackground({ className = "" }: { className?: string }) {
    return (
        <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 opacity-30">
                <DrawingStrokeAnimation
                    className="absolute top-10 left-0 w-1/2"
                    delay={0}
                    color="#00e5ff"
                />
                <DrawingStrokeAnimation
                    className="absolute top-40 right-0 w-2/3 scale-x-[-1]"
                    delay={0.5}
                    color="#a78bfa"
                />
                <DrawingStrokeAnimation
                    className="absolute bottom-20 left-1/4 w-1/3"
                    delay={1}
                    color="#00e5ff"
                />
            </div>
        </div>
    )
}
