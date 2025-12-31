"use client"

import { useEffect, useRef } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { useAuth } from "@clerk/nextjs"

export function AutoSave() {
    const { getToken, isSignedIn, userId } = useAuth()
    const {
        paths, layers, activeProjectId, saveToCloud,
        lastAction
    } = useCanvasStore()

    const timeoutRef = useRef<NodeJS.Timeout | null>(null)

    useEffect(() => {
        if (!isSignedIn || !activeProjectId || !userId) return

        // Clear existing timeout
        if (timeoutRef.current) clearTimeout(timeoutRef.current)

        // Debounce: 5 seconds
        timeoutRef.current = setTimeout(async () => {
            // IMPORTANT: Use "supabase" template for Clerk JWT
            const token = await getToken({ template: "supabase" })
            if (token && activeProjectId && userId) {
                saveToCloud(activeProjectId, token, userId)
            }
        }, 5000)

        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current)
        }
    }, [paths, layers, activeProjectId, isSignedIn, userId, getToken, saveToCloud])

    return null
}

