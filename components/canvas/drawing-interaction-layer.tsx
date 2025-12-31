"use client"

import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react"
import { useCanvasStore, Point, Layer } from "@/lib/store/canvas-store"
import { getStroke } from "perfect-freehand"
import { cn } from "@/lib/utils"
import { useCanvasMath } from "@/hooks/use-canvas-math"
import { StrokeStabilizer } from "@/lib/drawing/stabilizer"
import { correctPath } from "@/lib/drawing/line-correction"

interface PointWithPressure extends Point {
    pressure: number
    tiltX?: number
    tiltY?: number
    timestamp: number
}

interface BatchedPath {
    points: PointWithPressure[]
    color: string
    width: number
    options: any
}

export interface DrawingInteractionAPI {
    handlePointerDown: (e: React.PointerEvent | PointerEvent, coords: Point) => void
    handlePointerMove: (e: React.PointerEvent | PointerEvent, coords: Point) => void
    handlePointerUp: (e?: React.PointerEvent | PointerEvent) => void
}

export interface DrawingInteractionProps {
    deviceOrientationRef?: React.MutableRefObject<{ beta: number, gamma: number }>
}

export const DrawingInteractionLayer = forwardRef<DrawingInteractionAPI, DrawingInteractionProps>(({ deviceOrientationRef }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const pointsRef = useRef<PointWithPressure[]>([])
    const batchRef = useRef<BatchedPath[]>([])

    const isDrawingRef = useRef(false)
    const rafIdRef = useRef<number>(0)
    const computedColorRef = useRef<string>("#000")

    // Bezier Tool Refs
    const bezierPointsRef = useRef<Point[]>([])
    const previewPointRef = useRef<Point | null>(null)
    const lastClickTimeRef = useRef<number>(0)

    const tool = useCanvasStore(s => s.tool)
    const color = useCanvasStore(s => s.color)
    const opacity = useCanvasStore(s => s.opacity) ?? 1 // Get Opacity
    const strokeWidth = useCanvasStore(s => s.strokeWidth) || 5
    const brushStyle = useCanvasStore(s => s.brushStyle)
    const setLastAction = useCanvasStore(s => s.setLastAction)

    // Mouse-Friendly Drawing: Stabilization & Correction
    const stabilizationStrength = useCanvasStore(s => s.stabilizationStrength) ?? 5
    const velocityPressure = useCanvasStore(s => s.velocityPressure) ?? true
    const correctionLevel = useCanvasStore(s => s.correctionLevel) ?? 0
    const isMobileMode = useCanvasStore(s => s.isMobileMode) // Mobile Innovation
    const stabilizerRef = useRef<StrokeStabilizer | null>(null)

    const { screenToWorld } = useCanvasMath()

    // Mobile Helper: Apply fixed offset (60px ~ 15mm) to lift cursor above finger
    const getEffectiveCoords = useCallback((e: React.PointerEvent | PointerEvent) => {
        if (!isMobileMode) return null

        const clientX = e.clientX
        const clientY = e.clientY - 60 // 60px offset
        return screenToWorld({ x: clientX, y: clientY })
    }, [isMobileMode, screenToWorld])

    useEffect(() => {
        if (color === "currentColor") {
            const style = typeof window !== 'undefined' ? getComputedStyle(document.body) : null
            computedColorRef.current = style ? style.getPropertyValue("--foreground").trim() || "#000" : "#000"
        } else {
            computedColorRef.current = color
        }
    }, [color])

    // Cleanup RAF on unmount
    useEffect(() => {
        return () => {
            if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current)
        }
    }, [])

    const computeDynamics = (e: React.PointerEvent | PointerEvent) => {
        let rawPressure = e.pressure !== undefined ? e.pressure : 0.5
        if (e.pointerType === 'pen') {
            rawPressure = Math.pow(rawPressure, 0.8)
            if (rawPressure < 0.05) rawPressure = 0.1
        } else if (e.pointerType === 'touch' || e.pointerType === 'mouse') {
            // Gyro Modulation (Mobile Only)
            if (isMobileMode && deviceOrientationRef?.current) {
                // Beta is Front-to-Back tilt.
                // -180 to 180. Resting flat ~ 0.
                // Tilt Forward (away, negative beta) -> Thinner (0.1)
                // Tilt Back (towards, positive beta) -> Thicker (1.5)
                // Range: -30 (Thin) to +30 (Thick)
                const { beta } = deviceOrientationRef.current
                // Clamp beta -45 to 45
                const clampedBeta = Math.max(-45, Math.min(45, beta))
                // Map -45..45 to 0.1..2.0
                // 0 is 0.5 (Base)
                // formula: (beta + 45) / 90 * 1.9 + 0.1
                rawPressure = ((clampedBeta + 45) / 90) * 1.9 + 0.1
            } else {
                rawPressure = 0.5
            }
        }
        return Math.min(rawPressure, 2.5)
    }

    const renderPathToContext = (
        ctx: CanvasRenderingContext2D,
        points: PointWithPressure[],
        pathColor: string,
        width: number
    ) => {
        if (points.length === 0) return

        ctx.fillStyle = pathColor
        ctx.globalCompositeOperation = tool === "marker" ? "multiply" : "source-over"
        // Fix: Use store opacity for non-marker tools
        ctx.globalAlpha = tool === "marker" ? 0.4 : opacity

        if (points.length === 1) {
            const p = points[0]
            ctx.beginPath()
            ctx.arc(p.x, p.y, (width * p.pressure) / 2, 0, Math.PI * 2)
            ctx.fill()
            return
        }

        // BRUSH STYLES: Different stroke options based on brushStyle
        const brushStyleOptions = () => {
            const brushStyleValue = useCanvasStore.getState().brushStyle
            switch (brushStyleValue) {
                case "textured":
                    // Textured: Slight randomness in size for organic feel
                    return {
                        size: width,
                        thinning: 0.6,
                        smoothing: 0.3,
                        streamline: 0.2,
                        simulatePressure: false,
                        easing: (t: number) => t + (Math.random() - 0.5) * 0.1,
                    }
                case "airbrush":
                    // Airbrush: Soft edges, low thinning, very smooth
                    return {
                        size: width * 1.5,
                        thinning: 0.1,
                        smoothing: 0.8,
                        streamline: 0.7,
                        simulatePressure: false,
                    }
                case "calligraphy":
                    // Calligraphy: High thinning for chisel-like strokes
                    return {
                        size: width,
                        thinning: 0.9,
                        smoothing: 0.2,
                        streamline: 0.1,
                        simulatePressure: false,
                        start: { taper: width * 2, cap: true },
                        end: { taper: width * 2, cap: true },
                    }
                case "solid":
                default:
                    // Solid: Standard balanced settings
                    return {
                        size: width,
                        thinning: 0.5,
                        smoothing: 0.35,
                        streamline: 0.32,
                        simulatePressure: false,
                    }
            }
        }

        const stroke = getStroke(points, brushStyleOptions())

        if (stroke.length < 2) return

        // Airbrush: Add gradient/blur effect for soft edges
        const brushStyleValue = useCanvasStore.getState().brushStyle
        if (brushStyleValue === "airbrush") {
            ctx.globalAlpha = opacity * 0.3 // Lighter for layering
            ctx.filter = "blur(2px)"
        }

        ctx.beginPath()
        const [first, ...rest] = stroke
        ctx.moveTo(first[0], first[1])
        for (const pt of rest) ctx.lineTo(pt[0], pt[1])
        ctx.fill()

        // Reset filter after airbrush
        ctx.filter = "none"
    }

    const renderLiveLoop = useCallback(() => {
        if (!canvasRef.current) return
        const canvas = canvasRef.current
        const ctx = canvas.getContext("2d", { desynchronized: true })
        if (!ctx) return

        const state = useCanvasStore.getState()
        const dpr = window.devicePixelRatio || 1

        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.scale(dpr, dpr)

        const cx = window.innerWidth / 2
        const cy = window.innerHeight / 2
        ctx.translate(cx, cy)
        ctx.rotate((state.canvasRotation || 0) * Math.PI / 180)
        ctx.translate((state.panX ?? 0) - cx, (state.panY ?? 0) - cy)
        ctx.scale(state.scale || 1, state.scale || 1)

        batchRef.current.forEach(path => renderPathToContext(ctx, path.points, path.color, path.width))
        if (pointsRef.current.length > 0) renderPathToContext(ctx, pointsRef.current, computedColorRef.current, strokeWidth)

        // Render Bezier Preview
        if (tool === "bezier" && bezierPointsRef.current.length > 0) {
            const pointsToRender = [...bezierPointsRef.current]
            if (previewPointRef.current) {
                pointsToRender.push(previewPointRef.current)
            }

            // Render with points visualization
            renderPathToContext(ctx, pointsToRender as any, computedColorRef.current, strokeWidth)

            // Draw control points
            ctx.fillStyle = computedColorRef.current
            pointsToRender.forEach(p => {
                ctx.beginPath()
                ctx.arc(p.x, p.y, 4, 0, Math.PI * 2)
                ctx.fill()
                ctx.stroke()
            })
        }

        // 📱 Mobile Ghost Cursor
        // Draw connection line from finger to cursor
        if (isMobileMode && pointsRef.current.length > 0) {
            const lastPt = pointsRef.current[pointsRef.current.length - 1]
            // We can't easily get the 'finger' position here without passing it around
            // But we can draw the cursor at least
            ctx.beginPath()
            ctx.arc(lastPt.x, lastPt.y, strokeWidth / 2 + 5, 0, Math.PI * 2)
            ctx.strokeStyle = computedColorRef.current
            ctx.lineWidth = 1
            ctx.stroke()

            ctx.beginPath()
            ctx.arc(lastPt.x, lastPt.y, 2, 0, Math.PI * 2)
            ctx.fillStyle = computedColorRef.current
            ctx.fill()
        }

        rafIdRef.current = requestAnimationFrame(renderLiveLoop)
    }, [strokeWidth, tool, opacity, isMobileMode]) // Add opacity dependency

    const flushBatch = useCallback(() => {
        if (batchRef.current.length === 0) return
        const store = useCanvasStore.getState()
        const currentLayerId = store.activeLayerId || (store.layers.length > 0 ? store.layers[0].id : "layer-1")
        const newPaths: any[] = []

        batchRef.current.forEach(path => {
            // Fix: Apply Smart Line Correction (RDP Simplification)
            // This auto-fixes wobble for mouse users
            let finalPoints = path.points
            if (correctionLevel > 0) {
                finalPoints = correctPath(path.points, correctionLevel) as any
            }

            // Fix: Match smoothing params with renderPathToContext
            const stroke = getStroke(finalPoints, {
                size: path.width,
                thinning: 0.5,
                smoothing: 0.35,
                streamline: 0.32,
                simulatePressure: false,
            })
            const polyPoints = stroke.map(p => ({ x: p[0], y: p[1] }))
            newPaths.push({
                id: Math.random().toString(36).substring(7),
                type: "path",
                points: polyPoints,
                width: path.width,
                color: path.color,
                strokeWidth: 0,
                // Fix: Save opacity and blendMode correctly
                opacity: tool === "marker" ? 0.4 : (store.opacity ?? 1),
                blendMode: tool === "marker" ? "multiply" : "normal",
                closed: true,
                fill: path.color,
                layerId: currentLayerId,
                createdAt: Date.now()
            })
        })

        // CRITICAL FIX: Link new paths to the active layer
        const updatedLayers = (store.layers || []).map((layer: Layer) => {
            if (layer.id === currentLayerId) {
                return { ...layer, paths: [...layer.paths, ...newPaths.map((p: { id: string }) => p.id)] }
            }
            return layer
        })

        // If no layers exist (edge case), create one
        if (updatedLayers.length === 0) {
            updatedLayers.push({
                id: "layer-1",
                name: "Layer 1",
                visible: true,
                locked: false,
                opacity: 1,
                paths: newPaths.map(p => p.id)
            })
        }

        useCanvasStore.setState({
            paths: [...(store.paths || []), ...newPaths],
            layers: updatedLayers,
            isDrawing: false
        })
        batchRef.current = []
    }, [tool])

    const finishBezierPath = () => {
        if (bezierPointsRef.current.length < 2) {
            bezierPointsRef.current = []
            previewPointRef.current = null
            return
        }

        batchRef.current = [{
            points: bezierPointsRef.current as any,
            color: computedColorRef.current,
            width: strokeWidth,
            options: {}
        }]
        flushBatch()
        bezierPointsRef.current = []
        previewPointRef.current = null
    }

    const handlePointerDown = (e: React.PointerEvent | PointerEvent, coords: Point) => {
        const nativeEvent = (e as React.PointerEvent).nativeEvent || e

        // Mobile Offset Logic
        const mobilePos = getEffectiveCoords(nativeEvent)
        const activeCoords = mobilePos || coords

        // Handle Bezier Tool
        if (tool === "bezier") {
            const worldPos = activeCoords
            const now = Date.now()

            // Double click detection (finish path)
            if (now - lastClickTimeRef.current < 300) {
                finishBezierPath()
                lastClickTimeRef.current = 0
                return
            }
            lastClickTimeRef.current = now

            bezierPointsRef.current.push(worldPos)
            if (!rafIdRef.current) rafIdRef.current = requestAnimationFrame(renderLiveLoop)
            return
        }

        const isPenOrTouch = nativeEvent.pointerType === 'pen' || nativeEvent.pressure > 0

        if (isPenOrTouch) {
            setLastAction("pressure-detected", "drawing")
        }

        // Initialize stabilizer for this stroke (mouse users get smoothing)
        if (!isPenOrTouch && stabilizationStrength > 0) {
            stabilizerRef.current = new StrokeStabilizer({
                enabled: true,
                strength: stabilizationStrength,
                velocityPressure: velocityPressure,
                velocityDirection: 'normal',
                velocitySensitivity: 'medium'
            })
        } else {
            stabilizerRef.current = null // No stabilization for pen/stylus
        }

        isDrawingRef.current = true

        // Apply stabilization to first point if mouse
        const timestamp = performance.now()
        let finalPoint = coords
        let finalPressure = computeDynamics(nativeEvent)

        if (stabilizerRef.current) {
            const result = stabilizerRef.current.process(coords, timestamp)
            finalPoint = { x: result.x, y: result.y }
            finalPressure = result.pressure
        }

        pointsRef.current = [{
            ...finalPoint,
            pressure: finalPressure,
            timestamp
        }]

        if (!rafIdRef.current) rafIdRef.current = requestAnimationFrame(renderLiveLoop)
    }

    const handlePointerMove = (e: React.PointerEvent | PointerEvent, coords: Point) => {
        const nativeEvent = (e as React.PointerEvent).nativeEvent || e

        // Mobile Offset Logic
        const mobilePos = getEffectiveCoords(nativeEvent)
        const activeCoords = mobilePos || coords

        // Handle Bezier Preview
        if (tool === "bezier") {
            previewPointRef.current = activeCoords
            return
        }

        if (!isDrawingRef.current) return

        // Handle Coalesced Events for perfect pen tracking
        const events = (nativeEvent as any).getCoalescedEvents ? (nativeEvent as any).getCoalescedEvents() : [nativeEvent]

        for (const ev of events) {
            const rawPressure = computeDynamics(ev)

            // Apply offset to coalesced events manually if mobile
            let effectiveX = ev.clientX
            let effectiveY = ev.clientY
            if (isMobileMode) {
                effectiveY -= 60
            }
            const worldPos = screenToWorld({ x: effectiveX, y: effectiveY })

            const timestamp = performance.now()

            // Apply stabilization for mouse users
            let finalPoint = worldPos
            let finalPressure = rawPressure

            if (stabilizerRef.current) {
                const result = stabilizerRef.current.process(worldPos, timestamp)
                finalPoint = { x: result.x, y: result.y }
                finalPressure = result.pressure // Use velocity-based pressure
            }

            pointsRef.current.push({
                x: finalPoint.x,
                y: finalPoint.y,
                pressure: finalPressure,
                timestamp
            })
        }
    }

    const handlePointerUp = () => {
        if (!isDrawingRef.current) return
        isDrawingRef.current = false
        if (pointsRef.current.length > 0) {
            batchRef.current.push({
                points: [...pointsRef.current],
                color: computedColorRef.current,
                width: strokeWidth,
                options: {}
            })
            // Remove delay for instant response
            flushBatch()
        }
        pointsRef.current = []
    }

    useImperativeHandle(ref, () => ({ handlePointerDown, handlePointerMove, handlePointerUp }))

    useEffect(() => {
        const handleResize = () => {
            const dpr = window.devicePixelRatio || 1
            const canvas = canvasRef.current
            if (!canvas) return
            canvas.width = window.innerWidth * dpr
            canvas.height = window.innerHeight * dpr
        }
        window.addEventListener("resize", handleResize)
        handleResize()
        return () => window.removeEventListener("resize", handleResize)
    }, [])

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 z-[15] pointer-events-none touch-none"
            style={{ width: '100vw', height: '100vh' }}
        />
    )
})

DrawingInteractionLayer.displayName = "DrawingInteractionLayer"
