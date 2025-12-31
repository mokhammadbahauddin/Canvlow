import { useCallback } from "react"
import { useCanvasStore, Point } from "@/lib/store/canvas-store"
import { getWindowWidth, getWindowHeight, getDevicePixelRatio } from "@/lib/ssr-safe"

/**
 * useCanvasMath
 * 
 * A centralized hook for all screen-to-world and world-to-screen coordinate transformations.
 * Handles:
 * - Pan & Zoom
 * - Canvas Rotation
 * - Split-View Offset
 * - PDF Pane vs Canvas Pane coordinate systems
 * - Deterministic rounding (Math.fround)
 * - SSR-safe window access
 */
export const useCanvasMath = () => {
    // We subscribe to the individual state slices to minimize re-renders, 
    // but for the math functions, we'll often need the latest state imperatively 
    // or pass values in. For this hook, we'll grab the current state values
    // to return stable callbacks that access the *latest* state via getState() 
    // to avoid stale closures in event listeners.

    const screenToWorld = useCallback((screenPoint: Point, pane: "canvas" | "pdf" = "canvas"): Point => {
        const state = useCanvasStore.getState()
        const dpr = getDevicePixelRatio()
        const windowWidth = getWindowWidth()
        const windowHeight = getWindowHeight()

        // Split View Calculations
        const isSplit = state.isSplitView && state.isDocumentMode
        const splitOffset = isSplit ? Math.fround(windowWidth * state.splitRatio) : 0

        if (pane === "pdf" && isSplit) {
            // PDF Pane Logic (Fixed 0.75 scale, centered in left pane)
            const paneWidth = splitOffset
            const paneHeight = windowHeight
            const centerX = Math.fround(paneWidth / 2)
            const centerY = Math.fround(paneHeight / 2)

            // Apply scale 0.75 (inverse is 1/0.75)
            const scale = 0.75
            const x = Math.fround((screenPoint.x - centerX) / scale)
            const y = Math.fround((screenPoint.y - centerY) / scale)

            return { x, y }
        } else {
            // Infinite Canvas Logic
            // The canvas area starts AFTER the split offset
            const paneX = isSplit ? splitOffset : 0
            const paneWidth = windowWidth - paneX
            const paneHeight = windowHeight

            const centerX = Math.fround(paneWidth / 2)
            const centerY = Math.fround(paneHeight / 2)

            // 1. Adjust screen point relative to the canvas pane center
            // screenPoint.x is global clientX. We subtract paneX to get local x in pane.
            const localX = Math.fround(screenPoint.x - paneX)
            const dx = Math.fround(localX - centerX)
            const dy = Math.fround(screenPoint.y - centerY)

            // 2. Un-Rotate
            const rad = Math.fround(-(state.canvasRotation * Math.PI / 180))
            const cos = Math.cos(rad)
            const sin = Math.sin(rad)

            const rx = Math.fround(dx * cos - dy * sin)
            const ry = Math.fround(dx * sin + dy * cos)

            // 3. Un-Pan and Un-Scale
            // worldX = (rotatedX - panOffset) / scale
            // Note: panX/panY are stored as offsets from the CENTER
            const worldX = Math.fround((rx - (state.panX - centerX)) / state.scale)
            const worldY = Math.fround((ry - (state.panY - centerY)) / state.scale)

            return { x: worldX, y: worldY }
        }
    }, [])

    const projectToScreen = useCallback((worldPoint: Point, pane: "canvas" | "pdf" = "canvas"): Point => {
        const state = useCanvasStore.getState()
        const windowWidth = getWindowWidth()
        const windowHeight = getWindowHeight()

        const isSplit = state.isSplitView && state.isDocumentMode
        const splitOffset = Math.fround(windowWidth * (isSplit ? state.splitRatio : 0))

        if (pane === "pdf" && isSplit) {
            const centerX = Math.fround(splitOffset / 2)
            const centerY = Math.fround(windowHeight / 2)
            const scale = 0.75

            return {
                x: Math.fround(worldPoint.x * scale + centerX),
                y: Math.fround(worldPoint.y * scale + centerY)
            }
        } else {
            const paneX = isSplit ? splitOffset : 0
            const paneWidth = windowWidth - paneX
            const centerX = Math.fround(paneWidth / 2)
            const centerY = Math.fround(windowHeight / 2)

            const rx = Math.fround(worldPoint.x * state.scale + (state.panX - centerX))
            const ry = Math.fround(worldPoint.y * state.scale + (state.panY - centerY))

            const rad = Math.fround(state.canvasRotation * Math.PI / 180)
            const cos = Math.cos(rad)
            const sin = Math.sin(rad)

            const dx = Math.fround(rx * cos - ry * sin)
            const dy = Math.fround(rx * sin + ry * cos)

            return {
                x: Math.fround(dx + centerX + paneX),
                y: Math.fround(dy + centerY)
            }
        }
    }, [])

    const getCanvasCenter = useCallback((pane: "canvas" | "pdf" = "canvas"): Point => {
        const state = useCanvasStore.getState()
        const windowWidth = getWindowWidth()
        const windowHeight = getWindowHeight()

        const isSplit = state.isSplitView && state.isDocumentMode
        const splitOffset = isSplit ? Math.fround(windowWidth * state.splitRatio) : 0

        if (pane === "pdf") {
            return {
                x: Math.fround(splitOffset / 2),
                y: Math.fround(windowHeight / 2)
            }
        } else {
            const paneX = isSplit ? splitOffset : 0
            const width = windowWidth - paneX
            return {
                x: Math.fround(paneX + width / 2),
                y: Math.fround(windowHeight / 2)
            }
        }
    }, [])

    return { screenToWorld, projectToScreen, getCanvasCenter }
}
