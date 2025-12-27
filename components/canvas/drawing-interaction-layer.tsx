"use client"

import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react"
import { useCanvasStore, Point } from "@/lib/store/canvas-store"
import { getStroke } from "perfect-freehand"
import { cn } from "@/lib/utils"

interface PointWithPressure extends Point {
  pressure: number
  tiltX?: number
  tiltY?: number
  timestamp: number
}

export interface DrawingInteractionAPI {
  handlePointerDown: (e: React.PointerEvent | PointerEvent, coords: Point) => void
  handlePointerMove: (e: React.PointerEvent | PointerEvent, coords: Point) => void
  handlePointerUp: () => void
}

export const DrawingInteractionLayer = forwardRef<DrawingInteractionAPI>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointsRef = useRef<PointWithPressure[]>([])
  const isDrawing = useRef(false)
  const lastRenderedLength = useRef(0)
  
  const tool = useCanvasStore(s => s.tool)
  const color = useCanvasStore(s => s.color)
  const strokeWidth = useCanvasStore(s => s.strokeWidth)
  const opacity = useCanvasStore(s => s.opacity)
  const panX = useCanvasStore(s => s.panX)
  const panY = useCanvasStore(s => s.panY)
  const scale = useCanvasStore(s => s.scale)
  const canvasRot = useCanvasStore(s => s.canvasRotation)
  
  // RULER STATE
  const showRuler = useCanvasStore(s => s.showRuler)
  const rulerPos = useCanvasStore(s => s.rulerPosition)
  const rulerRot = useCanvasStore(s => s.rulerRotation)
  
  const toolActive = ["pen", "pencil", "marker", "fill"].includes(tool)

  // Helper: Screen -> World with Rotation
  const getCoords = (clientX: number, clientY: number) => {
    const cx = window.innerWidth / 2
    const cy = window.innerHeight / 2
    const dx = clientX - cx
    const dy = clientY - cy
    const rad = -canvasRot * (Math.PI / 180)
    const rx = dx * Math.cos(rad) - dy * Math.sin(rad)
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad)
    return { 
      x: (rx - (panX - cx)) / scale, 
      y: (ry - (panY - cy)) / scale 
    }
  }

  // GUIDANCE: Stage 1: Ultra-fast 'Active Ink' (Incremental)
  // We only draw new segments to avoid the overhead of clearing/redrawing the whole path.
  const renderIncremental = (ctx: CanvasRenderingContext2D) => {
    const pts = pointsRef.current
    if (pts.length === 0) return

    let strokeColor = color
    if (color === "currentColor") {
      strokeColor = getComputedStyle(document.body).getPropertyValue("--foreground")
    }

    // Set Context Transform - Always reset first to be safe
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    
    ctx.save()
    const cx = window.innerWidth / 2
    const cy = window.innerHeight / 2
    ctx.translate(cx, cy)
    ctx.rotate(canvasRot * Math.PI / 180)
    ctx.translate(panX - cx, panY - cy)
    ctx.scale(scale, scale)

    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.strokeStyle = strokeColor
    ctx.globalAlpha = opacity

    // Draw 'Dot' if it's the very first point
    if (pts.length === 1 && lastRenderedLength.current === 0) {
        const p = pts[0]
        const pWidth = strokeWidth * (p.pressure || 0.5)
        ctx.beginPath()
        ctx.arc(p.x, p.y, pWidth / 2, 0, Math.PI * 2)
        ctx.fillStyle = strokeColor
        ctx.fill()
        lastRenderedLength.current = 1
        ctx.restore()
        return
    }

    // Draw new segments
    const startIdx = Math.max(1, lastRenderedLength.current)
    
    for (let i = startIdx; i < pts.length; i++) {
      const p1 = pts[i-1]
      const p2 = pts[i]
      
      // Calculate responsive width based on pressure
      const pWidth = strokeWidth * (p2.pressure || 0.5) * 1.5
      
      ctx.beginPath()
      ctx.lineWidth = Math.max(0.5, pWidth)
      ctx.moveTo(p1.x, p1.y)
      ctx.lineTo(p2.x, p2.y)
      ctx.stroke()
    }

    lastRenderedLength.current = pts.length
    ctx.restore()
  }

  const handlePointerDown = useCallback((e: React.PointerEvent | PointerEvent, coords: Point) => {
    isDrawing.current = true
    lastRenderedLength.current = 0
    
    let finalCoords = { ...coords }
    
    if (showRuler) {
       const clientX = (e as PointerEvent).clientX
       const clientY = (e as PointerEvent).clientY
       const dx = clientX - rulerPos.x
       const dy = clientY - rulerPos.y
       const rad = -rulerRot * (Math.PI / 180)
       const localX = dx * Math.cos(rad) - dy * Math.sin(rad)
       const localY = dx * Math.sin(rad) + dy * Math.cos(rad)
       const halfH = 48 
       const snapThreshold = 40 
       let snappedLocalY = localY
       let isSnapped = false
       if (Math.abs(localY - (-halfH)) < snapThreshold) { snappedLocalY = -halfH; isSnapped = true }
       else if (Math.abs(localY - halfH) < snapThreshold) { snappedLocalY = halfH; isSnapped = true }
       if (isSnapped) {
          const invRad = rulerRot * (Math.PI / 180)
          const snappedScreenX = (localX * Math.cos(invRad) - snappedLocalY * Math.sin(invRad)) + rulerPos.x
          const snappedScreenY = (localX * Math.sin(invRad) + snappedLocalY * Math.cos(invRad)) + rulerPos.y
          finalCoords = getCoords(snappedScreenX, snappedScreenY)
       }
    }

    const pointerEvent = e as PointerEvent
    
    // GUIDANCE: Huion-optimized pressure curve
    let pressure = pointerEvent.pressure || 0.5
    if (pointerEvent.pointerType === 'pen') {
      if (pressure === 0) pressure = 0.05
      pressure = Math.pow(pressure, 0.8) // Soften the curve
    }
    
    const pt: PointWithPressure = { 
      ...finalCoords, 
      pressure, 
      tiltX: pointerEvent.tiltX,
      tiltY: pointerEvent.tiltY,
      timestamp: Date.now() 
    }
    pointsRef.current = [pt]

    useCanvasStore.getState().setIsDrawing(true)
    useCanvasStore.getState().startPath(pt)

    // Render initial dot immediately - CLEAR CANVAS FIRST
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d", { desynchronized: true })
    if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
        renderIncremental(ctx)
    }
  }, [panX, panY, scale, showRuler, rulerPos, rulerRot, canvasRot])

  const renderRequested = useRef(false)

  const handlePointerMove = useCallback((e: React.PointerEvent | PointerEvent, coords: Point) => {
    if (!isDrawing.current) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d", { desynchronized: true })
    if (!ctx) return

    const pointerEvent = e as PointerEvent
    const events = (pointerEvent as any).getCoalescedEvents?.() || [pointerEvent]
    
    for (const ev of events) {
      let worldPt = getCoords(ev.clientX, ev.clientY)
      
      if (showRuler) {
         const dx = ev.clientX - rulerPos.x
         const dy = ev.clientY - rulerPos.y
         const rad = -rulerRot * (Math.PI / 180)
         const localX = dx * Math.cos(rad) - dy * Math.sin(rad)
         const localY = dx * Math.sin(rad) + dy * Math.cos(rad)
         const halfH = 48 
         const snapThreshold = 40
         let snappedLocalY = localY
         let isSnapped = false
         if (Math.abs(localY - (-halfH)) < snapThreshold) { snappedLocalY = -halfH; isSnapped = true }
         else if (Math.abs(localY - halfH) < snapThreshold) { snappedLocalY = halfH; isSnapped = true }
         if (isSnapped) {
            const invRad = rulerRot * (Math.PI / 180)
            const snappedScreenX = (localX * Math.cos(invRad) - snappedLocalY * Math.sin(invRad)) + rulerPos.x
            const snappedScreenY = (localX * Math.sin(invRad) + snappedLocalY * Math.cos(invRad)) + rulerPos.y
            worldPt = getCoords(snappedScreenX, snappedScreenY)
         }
      }

      let p = ev.pressure || 0.5
      if (ev.pointerType === 'pen') {
        if (p === 0) p = 0.05
        p = Math.pow(p, 0.8)
      }

      const rawPt: PointWithPressure = {
        x: worldPt.x,
        y: worldPt.y,
        pressure: p,
        tiltX: ev.tiltX,
        tiltY: ev.tiltY,
        timestamp: Date.now() 
      }
      pointsRef.current.push(rawPt)
    }

    // GUIDANCE: Throttle rendering to screen refresh rate
    if (!renderRequested.current) {
      renderRequested.current = true
      requestAnimationFrame(() => {
        if (isDrawing.current) renderIncremental(ctx)
        renderRequested.current = false
      })
    }
  }, [panX, panY, scale, color, strokeWidth, opacity, tool, showRuler, rulerPos, rulerRot, canvasRot])

  const handlePointerUp = useCallback(() => {
    if (!isDrawing.current) return
    isDrawing.current = false
    
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    }

    if (tool === "fill") {
      useCanvasStore.setState(s => ({
        currentPath: s.currentPath ? { ...s.currentPath, points: [...pointsRef.current] } : null
      }))
    } else {
      const stroke = getStroke(pointsRef.current, {
        size: strokeWidth,
        thinning: 0.5,
        smoothing: 0.6, 
        streamline: 0.6, 
        easing: (t) => t,
        start: { taper: strokeWidth * 2, cap: true }, 
        end: { taper: strokeWidth * 2, cap: true },   
        simulatePressure: pointsRef.current.every(p => p.pressure === 0.5 || p.pressure === 0),
      })
      const polygonPoints = stroke.map(p => ({ x: p[0], y: p[1] }))
      useCanvasStore.setState(s => ({
        currentPath: s.currentPath ? { 
          ...s.currentPath, 
          points: polygonPoints,
          strokeWidth: 0,
          closed: true 
        } : null
      }))
    }

    useCanvasStore.getState().setIsDrawing(false)
    useCanvasStore.getState().endPath()
    pointsRef.current = []
  }, [tool, strokeWidth])

  useImperativeHandle(ref, () => ({
    handlePointerDown,
    handlePointerMove,
    handlePointerUp
  }))

  useEffect(() => {
    const resize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth
        canvasRef.current.height = window.innerHeight
      }
    }
    window.addEventListener("resize", resize)
    resize()
    return () => window.removeEventListener("resize", resize)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className={cn(
        "fixed inset-0 w-full h-full z-[15] touch-none pointer-events-none"
      )}
    />
  )
})

DrawingInteractionLayer.displayName = "DrawingInteractionLayer"