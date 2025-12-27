"use client"

import { ActionNotifier } from "./action-notifier"
import { FreehandDrawingLayer } from "./FreehandDrawingLayer"
import type React from "react"
import { useRef, useCallback, useEffect, useState } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { ZoomControl } from "./zoom-control"
import { HeaderActions } from "./header-actions"
import { DrawingLayer } from "./drawing-layer"
import { GridLayer } from "./grid-layer"
import { SelectionTransformer } from "./selection-transformer"
import { PropertiesPanel } from "./properties-panel"
import { CursorPreview } from "./cursor-preview"
import { LayersPanelMVP } from "./layers-panel-mvp"
import { WelcomeOverlay } from "./welcome-overlay"
import { KeyboardShortcuts } from "./keyboard-shortcuts"
import { Minimap } from "./minimap"
import { CreativeDock } from "./creative-dock"
import { TextEditor } from "./text-editor"
import { InstrumentStatus } from "./instrument-status"
import { cn } from "@/lib/utils"

export default function InfiniteCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [startPan, setStartPan] = useState({ x: 0, y: 0 })
  const [shapeStart, setShapeStart] = useState<{ x: number; y: number } | null>(null)
  const [showLayers, setShowLayers] = useState(false)
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null)
  const [isSpacePressed, setIsSpacePressed] = useState(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const rafRef = useRef<number | null>(null)

  const {
    scale, panX, panY, tool, isDrawing, isPanning, setScale, setPan, setIsPanning,
    setIsDrawing, addPoint, startPath, endPath, selectedId, setSelectedId,
    deletePath, undo, redo, addShape, addText, snapToGrid, gridSize, paths,
    movePath, currentPath, color, strokeWidth, opacity, deletePaths, addSticky,
    setEditingId, editingId
  } = useCanvasStore()

  const isZenMode = isDrawing || isPanning

  const snapPoint = useCallback((point: { x: number; y: number }) => {
    if (!snapToGrid) return point
    return {
      x: Math.round(point.x / gridSize) * gridSize,
      y: Math.round(point.y / gridSize) * gridSize,
    }
  }, [snapToGrid, gridSize])

  const getCanvasCoords = useCallback((clientX: number, clientY: number) => {
    return {
      x: (clientX - panX) / scale,
      y: (clientY - panY) / scale,
    }
  }, [panX, panY, scale])

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const coords = getCanvasCoords(e.clientX, e.clientY)
        const delta = -e.deltaY
        const factor = delta > 0 ? 1.1 : 0.9
        let newScale = scale * factor
        newScale = Math.min(Math.max(0.05, newScale), 20)
        const newPanX = e.clientX - coords.x * newScale
        const newPanY = e.clientY - coords.y * newScale
        setScale(newScale)
        setPan(newPanX, newPanY)
      } else {
        setPan(panX - e.deltaX, panY - e.deltaY)
      }
    }
    window.addEventListener("wheel", handleWheel, { passive: false })
    return () => window.removeEventListener("wheel", handleWheel)
  }, [scale, panX, panY, setScale, setPan, getCanvasCoords])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isDrawing && !editingId) setIsSpacePressed(true)
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey) undo()
      else if ((e.metaKey || e.ctrlKey) && e.key === "z" && e.shiftKey) redo()
      else if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
        deletePath(selectedId); setSelectedId(null)
      } else if (e.key === "Escape") setSelectedId(null)
    }
    const handleKeyUp = (e: KeyboardEvent) => { if (e.code === "Space") setIsSpacePressed(false) }
    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
    }
  }, [undo, redo, selectedId, deletePath, setSelectedId, isDrawing, editingId])

  const handleMouseDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY
    if ((e.target as HTMLElement).closest('[data-ui="true"]')) return
    const coords = getCanvasCoords(clientX, clientY)
    const snappedCoords = snapPoint(coords)

    if (("button" in e && e.button === 1) || tool === "hand" || isSpacePressed) {
      setIsPanning(true)
      setStartPan({ x: clientX - panX, y: clientY - panY })
      return
    }

    if (tool === "select") {
      const target = e.target as HTMLElement
      const pathId = target.closest(".canvas-path")?.getAttribute("data-path-id")
      if (pathId) {
        setSelectedId(pathId); setDragStart(coords); lastPointRef.current = coords
      } else setSelectedId(null)
      return
    }

    if (tool === "eraser") { setIsDrawing(true); lastPointRef.current = coords; return }
    if (tool === "text") { addText(snappedCoords, "Type something..."); return }
    if (tool === "sticky") { addSticky(snappedCoords, "New Note"); return }
    if (tool === "frame") { addShape("frame", snappedCoords, { x: snappedCoords.x + 400, y: snappedCoords.y + 300 }); return }

    if (["rectangle", "circle", "line", "arrow"].includes(tool)) {
      setShapeStart(snappedCoords)
      useCanvasStore.setState({ currentPath: { id: "preview", type: tool as any, points: [snappedCoords, snappedCoords], color, strokeWidth, opacity } })
      setIsDrawing(true)
      return
    }

    if (["pen", "pencil", "marker"].includes(tool)) { startPath(coords); setIsDrawing(true) }
  }, [tool, getCanvasCoords, startPath, setIsDrawing, setIsPanning, panX, panY, setSelectedId, addText, addSticky, addShape, snapPoint, color, strokeWidth, opacity, isSpacePressed])

  const handleMouseMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY
    const coords = getCanvasCoords(clientX, clientY)

    if (isPanning) setPan(clientX - startPan.x, clientY - startPan.y)
    else if (selectedId && dragStart) {
      const dx = coords.x - lastPointRef.current!.x
      const dy = coords.y - lastPointRef.current!.y
      movePath(selectedId, dx, dy)
      lastPointRef.current = coords
    } else if (isDrawing) {
      if (tool === "eraser") {
        const eraserRadius = (strokeWidth * 2) / scale
        const toDelete: string[] = []
        paths.forEach((path) => {
          if (path.points.some((pt) => Math.sqrt((pt.x - coords.x) ** 2 + (pt.y - coords.y) ** 2) < eraserRadius)) toDelete.push(path.id)
        })
        if (toDelete.length > 0) deletePaths(toDelete)
      } else if (["rectangle", "circle", "line", "arrow"].includes(tool) && shapeStart) {
        const snapped = snapPoint(coords)
        useCanvasStore.setState((state) => ({ currentPath: state.currentPath ? { ...state.currentPath, points: [shapeStart, snapped] } : null }))
      } else if (["pen", "pencil", "marker"].includes(tool)) {
        if (rafRef.current) cancelAnimationFrame(rafRef.current)
        rafRef.current = requestAnimationFrame(() => addPoint(coords))
      }
    }
  }, [isPanning, isDrawing, startPan, setPan, getCanvasCoords, addPoint, tool, snapPoint, selectedId, dragStart, movePath, shapeStart, paths, deletePaths, scale, strokeWidth])

  const handleMouseUp = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (isPanning) setIsPanning(false)
    if (dragStart) setDragStart(null)
    if (isDrawing) {
      if (["rectangle", "circle", "line", "arrow"].includes(tool) && shapeStart) {
        const clientX = "changedTouches" in e ? e.changedTouches[0].clientX : (e as React.MouseEvent).clientX
        const clientY = "changedTouches" in e ? e.changedTouches[0].clientY : (e as React.MouseEvent).clientY
        addShape(tool as any, shapeStart, snapPoint(getCanvasCoords(clientX, clientY)))
        setShapeStart(null); useCanvasStore.setState({ currentPath: null })
      } else if (["pen", "pencil", "marker"].includes(tool)) endPath()
      setIsDrawing(false)
    }
  }, [isPanning, isDrawing, setIsPanning, endPath, setIsDrawing, tool, shapeStart, addShape, getCanvasCoords, snapPoint, dragStart])

  const getCursor = () => {
    if (isSpacePressed) return isPanning ? "grabbing" : "grab"
    switch (tool) {
      case "hand": return isPanning ? "grabbing" : "grab"
      case "eraser": return "crosshair"
      case "select": return "default"
      default: return "crosshair"
    }
  }

  return (
    <div
      ref={canvasRef}
      className={cn(
        "fixed inset-0 overflow-hidden select-none bg-[#0c0c0e] transition-colors duration-1000 canvas-root",
        isZenMode && "is-drawing"
      )}
      style={{ cursor: getCursor(), touchAction: "none" }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleMouseDown}
      onTouchMove={handleMouseMove}
      onTouchEnd={handleMouseUp}
    >
      {/* Creation Vignette */}
      <div className="focus-vignette" />

      <div
        ref={wrapperRef}
        className="absolute origin-top-left will-change-transform"
        style={{ transform: `translate(${panX}px, ${panY}px) scale(${scale})` }}
      >
        <GridLayer />
        <DrawingLayer />
        <svg 
          className="absolute pointer-events-none overflow-visible"
          style={{ width: "20000px", height: "20000px", left: "-10000px", top: "-10000px" }}
        >
          <g transform="translate(10000, 10000)">
            <FreehandDrawingLayer />
            <SelectionTransformer />
          </g>
        </svg>
      </div>

      <WelcomeOverlay />
      
      {/* Deep Flow Wrapper */}
      <div className="ui-recessive">
        {/* Top Left Instrument Panel */}
        <InstrumentStatus />

        {/* Top Right Utility Hub */}
        <div className="fixed top-6 right-6 z-[60]" data-ui="true">
          <HeaderActions 
            onToggleLayers={() => setShowLayers(!showLayers)} 
            layersOpen={showLayers} 
          />
        </div>

        {/* Bottom Left Keymap Hub */}
        <KeyboardShortcuts />

        {/* Bottom Center Creative Dock */}
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100]" data-ui="true">
          <CreativeDock />
        </div>

        {/* Bottom Right Navigation Hub */}
        <div className="fixed bottom-6 right-6 z-[60] flex items-end gap-3" data-ui="true">
          <ZoomControl />
          <Minimap />
        </div>

        {/* Floating Sidebars */}
        {showLayers && (
          <div className="fixed top-20 right-6 z-[70] animate-in slide-in-from-top-4 duration-300" data-ui="true">
            <LayersPanelMVP onClose={() => setShowLayers(false)} />
          </div>
        )}

        {selectedId && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[130] animate-in zoom-in-95 duration-200" data-ui="true">
            <PropertiesPanel />
          </div>
        )}
      </div>

      <TextEditor />
      <CursorPreview />
      <ActionNotifier />
    </div>
  )
}
