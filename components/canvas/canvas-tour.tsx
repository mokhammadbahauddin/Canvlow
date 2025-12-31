"use client"

import { useState, useEffect } from "react"
import { SpotlightTour, TourStep } from "@/components/ui/spotlight-tour"
import { MousePointer2, PenTool, Palette, SlidersHorizontal, Layers, ZoomIn } from "lucide-react"

const CANVAS_TOUR_STEPS: TourStep[] = [
    {
        target: '[data-tour="tool-dock"]',
        title: "Your Creative Toolkit",
        description: "This is your tool dock. Select pen, shapes, eraser, and more. Drag it anywhere you like!",
        position: "right",
        action: "Try selecting a tool"
    },
    {
        target: '[data-tour="color-picker"]',
        title: "Express Yourself",
        description: "Click to open the color wheel. Pick any color with our Concepts-style radial picker.",
        position: "left",
        action: "Pick a color"
    },
    {
        target: '[data-tour="zoom-control"]',
        title: "Navigate Your Canvas",
        description: "Zoom in/out or use scroll + pinch gestures. The minimap shows your location on the infinite canvas.",
        position: "left"
    },
    {
        target: '[data-tour="settings-panel"]',
        title: "Fine-Tune Your Tools",
        description: "Adjust brush size, opacity, and style. Each tool has unique settings for professional results.",
        position: "left",
        action: "Explore tool settings"
    },
    {
        target: '[data-tour="canvas-area"]',
        title: "Your Infinite Workspace",
        description: "Draw, write, and design without limits. Pan by dragging, zoom with scroll, and create freely!",
        position: "center"
    }
]

interface CanvasTourProps {
    onComplete?: () => void
}

export function CanvasTour({ onComplete }: CanvasTourProps) {
    const [canStart, setCanStart] = useState(false)

    // Wait for Welcome Overlay to be closed
    useEffect(() => {
        const checkWelcome = () => {
            const hasSeenWelcome = localStorage.getItem("canvas-welcome-mvp-v1")

            // If welcome screen was already seen, start tour
            if (hasSeenWelcome === "true") {
                setCanStart(true)
            }
        }

        // Check initially
        checkWelcome()

        // Listen for close event
        const handleWelcomeClosed = () => {
            setCanStart(true)
        }

        window.addEventListener("welcome-closed", handleWelcomeClosed)
        return () => window.removeEventListener("welcome-closed", handleWelcomeClosed)
    }, [])

    const handleComplete = () => {
        console.log("Canvas tour completed!")
        onComplete?.()
    }

    const handleSkip = () => {
        // console.log("Canvas tour skipped")
        onComplete?.()
    }

    // Don't render SpotlightTour until Welcome Overlay is gone
    if (!canStart) return null

    return (
        <SpotlightTour
            steps={CANVAS_TOUR_STEPS}
            storageKey="canvas-tour-seen-v1"
            onComplete={handleComplete}
            onSkip={handleSkip}
        />
    )
}
