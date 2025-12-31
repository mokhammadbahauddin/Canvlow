"use client"

import { useEffect, useState, useCallback } from "react"
import { usePathname, useSearchParams } from "next/navigation"

/**
 * Page Progress Indicator
 * 
 * A thin progress bar at the top of the page that shows during route transitions.
 * Uses electric blue color to match the brand.
 */
export function PageProgress() {
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const [isNavigating, setIsNavigating] = useState(false)
    const [progress, setProgress] = useState(0)

    // Reset when route changes complete
    useEffect(() => {
        setIsNavigating(false)
        setProgress(100)
        const timer = setTimeout(() => setProgress(0), 200)
        return () => clearTimeout(timer)
    }, [pathname, searchParams])

    // Simulate progress animation
    useEffect(() => {
        if (!isNavigating) return

        const timer = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 90) return prev
                return prev + Math.random() * 10
            })
        }, 100)

        return () => clearInterval(timer)
    }, [isNavigating])

    // Listen for navigation start
    useEffect(() => {
        const handleStart = () => {
            setIsNavigating(true)
            setProgress(10)
        }

        // Intercept link clicks
        const handleClick = (e: MouseEvent) => {
            const target = e.target as HTMLElement
            const anchor = target.closest("a")
            if (anchor && anchor.href && !anchor.target && !anchor.download) {
                const url = new URL(anchor.href)
                if (url.origin === window.location.origin && url.pathname !== pathname) {
                    handleStart()
                }
            }
        }

        document.addEventListener("click", handleClick)
        return () => document.removeEventListener("click", handleClick)
    }, [pathname])

    if (progress === 0) return null

    return (
        <div
            className="fixed top-0 left-0 right-0 z-[9999] h-0.5 pointer-events-none"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
        >
            <div
                className="h-full bg-gradient-to-r from-[#00e5ff] via-[#00e5ff] to-[#00b8cc] transition-all duration-300 ease-out shadow-[0_0_10px_rgba(0,229,255,0.5)]"
                style={{
                    width: `${progress}%`,
                    opacity: isNavigating ? 1 : 0,
                    transition: isNavigating
                        ? "width 300ms ease-out"
                        : "width 200ms ease-out, opacity 200ms ease-out 100ms"
                }}
            />
        </div>
    )
}
