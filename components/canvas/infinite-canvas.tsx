"use client"

import { ActionNotifier } from "./action-notifier"
import { FreehandDrawingLayer } from "./FreehandDrawingLayer"
import type React from "react"
import { useRef, useCallback, useEffect, useState, useMemo } from "react"
import { useCanvasMath } from "@/hooks/use-canvas-math"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { useShallow } from "zustand/react/shallow"
import { useDeviceOrientation } from "@/hooks/use-device-orientation" // Mobile Innovation
import { renderPathToCtx } from "@/lib/canvas-render-utils"
import { ZoomControl } from "./zoom-control"
import { DrawingLayer } from "./drawing-layer"
import { ImageLayer } from "./image-layer"
import { GridLayer } from "./grid-layer"
import { SelectionTransformer } from "./selection-transformer"
import { CursorPreview } from "./cursor-preview"
import { MobileToolbar } from "./mobile-toolbar"
import { LayersPanelMVP } from "./layers-panel-mvp"
import { FocusAssistant } from "./focus-assistant"
import { Minimap } from "./minimap"
import { CreativeDock } from "./creative-dock"
import { StudioVault } from "./studio-vault"
import { TextEditor } from "./text-editor"
import { InstrumentStatus } from "./instrument-status"
import { DrawingInteractionLayer, type DrawingInteractionAPI } from "./drawing-interaction-layer"
import { cn } from "@/lib/utils"
import { RulerOverlay } from "./ruler-overlay"
import { IslandHeader } from "./island-header"
import { getErasedPaths } from "@/lib/tools/eraser-engine"
import { ControlIsland } from "./control-island"
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts"


import { DocumentLayer } from "./document-layer"
import { useDocumentDrop } from "@/hooks/use-document-drop"
import { PresentationControls } from "./presentation-controls"
import { useGesture } from "@use-gesture/react"
import { documentBinaryCache } from "@/lib/store/canvas-store"
import { ChevronLeft, ChevronRight, Focus, LayoutGrid } from "lucide-react"
import dynamic from "next/dynamic"
import { useSearchParams } from "next/navigation"
import { CollaborationLayer } from "./collaboration-layer"
import { useCollaboration } from "@/hooks/use-collaboration"
import { ToolPropertiesPanel } from "./tool-properties-panel"
import { ShareDialog } from "./share-dialog"

import { HandwritingConverter } from "./handwriting-converter"
import { ShapeConverter } from "./shape-converter"
import { CollaboratorCursors } from "./collaborator-cursors"
import { KeyboardShortcuts } from "./keyboard-shortcuts"
import { UserListPanel } from "./user-list-panel"
import { CursorSyncManager, type CursorPosition, type PresenceState } from "@/lib/collaboration/cursor-sync"

const PDFLayer = dynamic(() => import("./pdf-layer"), { ssr: false })

interface InfiniteCanvasProps {
  onBackToDashboard?: () => void
}

export default function InfiniteCanvas({ onBackToDashboard }: InfiniteCanvasProps) {
  // ⚡ Enable keyboard shortcuts (Ctrl+Z, tool switching)
  useKeyboardShortcuts()

  const canvasRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const drawingRef = useRef<DrawingInteractionAPI>(null)

  const lassoPointsRef = useRef<{ x: number; y: number }[]>([])
  const [lassoPoints, setLassoPointsState] = useState<{ x: number; y: number }[]>([])
  const [startPan, setStartPan] = useState({ x: 0, y: 0 })
  const [shapeStart, setShapeStart] = useState<{ x: number; y: number } | null>(null)
  const [showLayers, setShowLayers] = useState(false)
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null)
  const [isSpacePressed, setIsSpacePressed] = useState(false)
  const [isAltPressed, setIsAltPressed] = useState(false) // For center-draw shapes
  const [isShiftPressed, setIsShiftPressed] = useState(false) // For constrained proportions
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const [selectionMarquee, setSelectionMarquee] = useState<{ start: { x: number; y: number }; end: { x: number; y: number } } | null>(null)
  const [selectionScreenMarquee, setSelectionScreenMarquee] = useState<{ start: { x: number; y: number }; end: { x: number; y: number } } | null>(null)
  const [activeSparks, setActiveSparks] = useState<{ x: number, y: number }[]>([])
  const [isMounted, setIsMounted] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [showShare, setShowShare] = useState(false)

  // Education Features State
  const [collaboratorCursors, setCollaboratorCursors] = useState<CursorPosition[]>([])
  const [presenceStates, setPresenceStates] = useState<PresenceState[]>([])
  const cursorSyncManagerRef = useRef<CursorSyncManager | null>(null)

  // Mobile Sensors (Phase 3)
  const { orientationRef, requestPermission, permissionGranted } = useDeviceOrientation()

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Initialize Cursor Sync (Education Feature)
  useEffect(() => {
    // Only initialize if Supabase env vars are set
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseKey) {
      console.warn('Supabase not configured - cursor sync disabled')
      return
    }

    try {
      const userId = `user-${Math.random().toString(36).substr(2, 9)}`
      const userName = `User ${Math.floor(Math.random() * 1000)}`
      const canvasId = 'main-canvas'

      const manager = new CursorSyncManager(canvasId, userId, userName)
      cursorSyncManagerRef.current = manager

      manager.join(
        (cursor) => {
          setCollaboratorCursors(prev => {
            const filtered = prev.filter(c => c.userId !== cursor.userId)
            return [...filtered, cursor]
          })
        },
        (states) => setPresenceStates(states)
      )
    } catch (error) {
      console.error('Cursor sync initialization failed:', error)
    }

    return () => {
      cursorSyncManagerRef.current?.leave()
    }
  }, [])

  // GESTURE REFS
  const activeTouches = useRef(new Set<number>())
  const gestureMaxTouches = useRef(0)
  const gestureStartTime = useRef(0)
  const gestureMoved = useRef(false)

  // GUIDANCE: Using a Ref for the preview point to achieve Zero-Latency bypassing React render
  const pentoolPreviewRef = useRef<SVGCircleElement>(null)

  // --- STORE SELECTORS (PERFORMANCE OPTIMIZATION) ---
  // We split state access to prevent unnecessary re-renders.
  // usage: const val = useCanvasStore(useShallow(s => s.val))

  const state = useCanvasStore(useShallow((s: any) => ({
    tool: s.tool,
    isDrawing: s.isDrawing,
    isPanning: s.isPanning,
    selectedIds: s.selectedIds,
    isMobileMode: s.isMobileMode,
    snapToGrid: s.snapToGrid,
    gridSize: s.gridSize,
    paths: s.paths, // Still triggers re-render on path change (necessary for SVG, but mapped below)
    currentPath: s.currentPath,
    color: s.color,
    strokeWidth: s.strokeWidth,
    opacity: s.opacity,
    editingId: s.editingId,
    hoveredId: s.hoveredId,
    zenMode: s.zenMode,
    isPresenting: s.isPresenting,
    hudRotation: s.hudRotation,
    eraserStyle: s.eraserStyle,
    isDocumentMode: s.isDocumentMode,
    documentId: s.documentId,
    currentPage: s.currentPage,
    isSplitView: s.isSplitView,
    splitRatio: s.splitRatio,
    showRuler: s.showRuler,
    rulerPosition: s.rulerPosition,
    rulerRotation: s.rulerRotation,
    totalPages: s.totalPages,
    layers: s.layers,
    scale: s.scale // Re-added for JSX rendering (lasso/spark strokes)
    // panX, panY, canvasRotation removed to prevent re-renders on pan
  })))

  // Actions can be destructured directly as they are stable (created once)
  // or we can just use store.getState() for handlers, but easier to grab them here.
  // Note: We intentionally DO NOT put these in the shallow selector above to avoid object recreation cost if we mixed them.
  // But actually, zustand actions are stable. Let's grab them from the store directly without selector.
  const {
    setScale, setPan, setIsPanning, setIsDrawing, addPoint, startPath, endPath, setSelectedIds,
    deletePath, undo, redo, addShape, addText, movePath, deletePaths, addSticky, setEditingId,
    duplicatePath, movePaths, scalePaths, updatePath, addImage, slicePaths, groupSelected, ungroupSelected,
    setTool, previousTool, setPreviousTool, setCanvasRotation, setDocument, setPage, nextPage, prevPage,
    focusDocument, toggleSplitView, setLastAction
  } = useCanvasStore()

  // Destructure state for easier usage below (preserving existing variable names)
  const {
    tool, isDrawing, isPanning, selectedIds, snapToGrid, gridSize, paths,
    currentPath, color, strokeWidth, opacity, editingId, hoveredId, zenMode, isPresenting, hudRotation,
    eraserStyle, isDocumentMode, documentId, currentPage, totalPages, isSplitView, splitRatio, showRuler, rulerPosition, rulerRotation, layers, scale
  } = state

  const { screenToWorld, projectToScreen } = useCanvasMath()

  // COLLABORATION: Real-time multi-user support
  const searchParams = useSearchParams()
  const collabCode = searchParams.get('collab')
  const activeProjectId = useCanvasStore(s => s.activeProjectId)

  const {
    isConnected: isCollabConnected,
    participants,
    sendCursor,
    sendStroke,
    sendObject,
    canEdit: canCollabEdit,
    connect: connectCollab,
    disconnect: disconnectCollab,
  } = useCollaboration({
    projectId: activeProjectId || undefined,
    shareCode: collabCode || undefined,
  })

  // Auto-connect to collab room when code is present
  useEffect(() => {
    if (collabCode && !isCollabConnected) {
      connectCollab()
    }
    return () => {
      if (isCollabConnected) {
        disconnectCollab()
      }
    }
  }, [collabCode, isCollabConnected, connectCollab, disconnectCollab])

  // GUIDANCE: Hybrid Rendering - Static Background Canvas
  const staticCanvasRef = useRef<HTMLCanvasElement>(null)

  // Memoize the separation of paths into static (Canvas) vs interactive (SVG)
  const { staticPaths, interactivePaths } = useMemo(() => {
    const staticP: any[] = []
    const interactiveP: any[] = []

    paths.forEach((p: any) => {
      // Conditions for being static:
      // 1. Is a drawing stroke (pen, pencil, marker, eraser)
      // 2. Is NOT selected
      // 3. Is NOT being hovered (optional, but safer for highlighting)
      // 4. Is NOT currently being grouped/edited
      const isDrawing = ["pen", "pencil", "marker", "highlighter", "eraser"].includes(p.type)
      const isSelected = selectedIds.includes(p.id)
      const isHovered = hoveredId === p.id

      if (isDrawing && !isSelected && !isHovered) {
        staticP.push(p)
      } else {
        interactiveP.push(p)
      }
    })
    return { staticPaths: staticP, interactivePaths: interactiveP }
  }, [paths, selectedIds, hoveredId])

  // --- SUBSCRIPTION BASED RENDERING (60FPS) ---
  const renderStaticCanvas = useCallback((currentState: any) => {
    const can = staticCanvasRef.current
    if (!can) return
    const ctx = can.getContext('2d')
    if (!ctx) return

    // Clear canvas
    ctx.clearRect(0, 0, can.width, can.height)

    // Apply Transform (Pan/Zoom/Rotate)
    const { panX, panY, scale, canvasRotation } = currentState
    const splitOffset = (isSplitView && isDocumentMode) ? window.innerWidth * splitRatio : 0
    const activeWidth = window.innerWidth - splitOffset
    const cx = activeWidth / 2
    const cy = window.innerHeight / 2

    // Update JSX wrapper transform directly
    if (wrapperRef.current) {
      wrapperRef.current.style.transform = `translate(${cx}px, ${cy}px) rotate(${canvasRotation}deg) translate(${panX - cx}px, ${panY - cy}px) scale(${scale})`
    }

    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate((canvasRotation || 0) * Math.PI / 180)
    ctx.translate(panX - cx, panY - cy)
    ctx.scale(scale, scale)

    const renderUtils = require("@/lib/canvas-render-utils")

    staticPaths.forEach(p => {
      if (p.points.length > 0) {
        renderUtils.renderPathToCtx(ctx, p.points, {
          color: p.color,
          width: p.strokeWidth,
          opacity: p.opacity,
          brushStyle: p.brushStyle,
          type: p.type
        })
      }
    })

    ctx.restore()
  }, [staticPaths, isSplitView, isDocumentMode, splitRatio])

  // Subscribe to store updates for pan/zoom to bypass React re-renders
  useEffect(() => {
    // Initial Render
    renderStaticCanvas(useCanvasStore.getState())

    const unsub = useCanvasStore.subscribe((state) => {
      renderStaticCanvas(state)
    })
    return unsub
  }, [renderStaticCanvas])

  useEffect(() => {
    // Expose store for testing/benchmarking
    if (typeof window !== 'undefined') {
      (window as any).useCanvasStore = useCanvasStore
    }
  }, [])

  useEffect(() => {
    setLastAction("performance-check", "canvas-mount")
    // Expose store to window for testing
    if (typeof window !== 'undefined') {
      (window as any).useCanvasStore = useCanvasStore
    }
  }, [setLastAction])

  // Document mode is now handled without logging

  const isZenMode = isDrawing || isPanning || zenMode || isPresenting

  const bindGestures = useGesture(
    {
      onPinch: ({ offset: [dScale], origin: [oX, oY], memo, event }) => {
        gestureMoved.current = true // Mark as moved
        // GUIDANCE: Ignore gestures starting over UI
        const target = event.target as HTMLElement
        if (target.closest('[data-ui="true"]')) return memo

        const currentState = useCanvasStore.getState()
        const newScale = Math.min(Math.max(0.05, dScale), 20);

        const worldPos = screenToWorld({ x: oX, y: oY });
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const dx = oX - cx;
        const dy = oY - cy;

        const rad = -currentState.canvasRotation * (Math.PI / 180);
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const ux = dx * cos - dy * sin;
        const uy = dx * sin + dy * cos;

        const newPan = {
          x: ux - worldPos.x * newScale + cx,
          y: uy - worldPos.y * newScale + cy,
        };

        currentState.setPanAndScale(newScale, newPan);
        return memo
      },
      onDrag: ({ delta: [dx, dy], pinching, touches, event }) => {
        gestureMoved.current = true // Mark as moved
        if (pinching || touches < 2) return // Only 2+ finger pan here

        // GUIDANCE: Ignore gestures starting over UI
        const target = event.target as HTMLElement
        if (target.closest('[data-ui="true"]')) return

        const currentState = useCanvasStore.getState()
        const rad = -currentState.canvasRotation * (Math.PI / 180)
        const rdx = dx * Math.cos(rad) - dy * Math.sin(rad)
        const rdy = dx * Math.sin(rad) + dy * Math.cos(rad)

        currentState.setPan(currentState.panX + rdx, currentState.panY + rdy)
      },
    },
    {
      pinch: { scaleBounds: { min: 0.05, max: 20 }, modifierKey: null },
      drag: { filterTaps: true, threshold: 3 }
    }
  )

  const isFrameSelected = useMemo(() => {
    return selectedIds.length > 0 && paths.some((p: any) => p.type === "frame" && selectedIds.includes(p.id))
  }, [selectedIds, paths])

  const isDimmed = isPresenting || isFrameSelected

  // --- AUTOMATIC TOOL SWITCHING REMOVED TO ALLOW ANNOTATION ---
  // User can now draw on documents. 2-finger scroll handles panning.

  const { onDrop, onDragOver } = useDocumentDrop({ getCanvasCoords: (x, y) => screenToWorld({ x, y }) })

  const snapPoint = useCallback((point: { x: number; y: number }) => {
    let snapped = point

    // RULER EDGE SNAPPING: When ruler is visible, snap to ruler edge if close
    if (showRuler && rulerPosition) {
      const screenPos = projectToScreen(point)
      const rulerRad = (rulerRotation || 0) * (Math.PI / 180)

      // Calculate perpendicular distance to ruler line (ruler is centered at rulerPosition)
      const dx = screenPos.x - rulerPosition.x
      const dy = screenPos.y - rulerPosition.y

      // Rotate to ruler's local space
      const localX = dx * Math.cos(-rulerRad) - dy * Math.sin(-rulerRad)
      const localY = dx * Math.sin(-rulerRad) + dy * Math.cos(-rulerRad)

      // Ruler is 600px wide, 96px tall - snap to top or bottom edge
      const rulerHalfWidth = 300
      const rulerHalfHeight = 48
      const snapThreshold = 20

      if (Math.abs(localX) < rulerHalfWidth) {
        // Near top edge
        if (Math.abs(localY + rulerHalfHeight) < snapThreshold) {
          // Snap to top edge - project back to world coordinates
          const newLocalY = -rulerHalfHeight
          const newScreenX = rulerPosition.x + localX * Math.cos(rulerRad) - newLocalY * Math.sin(rulerRad)
          const newScreenY = rulerPosition.y + localX * Math.sin(rulerRad) + newLocalY * Math.cos(rulerRad)
          snapped = screenToWorld({ x: newScreenX, y: newScreenY })
        }
        // Near bottom edge
        else if (Math.abs(localY - rulerHalfHeight) < snapThreshold) {
          const newLocalY = rulerHalfHeight
          const newScreenX = rulerPosition.x + localX * Math.cos(rulerRad) - newLocalY * Math.sin(rulerRad)
          const newScreenY = rulerPosition.y + localX * Math.sin(rulerRad) + newLocalY * Math.cos(rulerRad)
          snapped = screenToWorld({ x: newScreenX, y: newScreenY })
        }
      }
    }

    // Grid snapping (applied after ruler snapping)
    if (snapToGrid) {
      snapped = { x: Math.round(snapped.x / gridSize) * gridSize, y: Math.round(snapped.y / gridSize) * gridSize }
    }

    return snapped
  }, [snapToGrid, gridSize, showRuler, rulerPosition, rulerRotation, projectToScreen, screenToWorld])

  // --- PRECISION GEOMETRY MATH ---
  const isPointInPoly = (point: { x: number, y: number }, poly: { x: number, y: number }[]) => {
    let inside = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y
      const xj = poly[j].x, yj = poly[j].y
      const intersect = ((yi > point.y) !== (yj > point.y)) && (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi)
      if (intersect) inside = !inside
    }
    return inside
  }

  const segmentsIntersect = (p1: any, p2: any, p3: any, p4: any) => {
    const denom = ((p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y))
    if (denom === 0) return false
    const ua = ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / denom
    const ub = ((p2.x - p1.x) * (p1.y - p3.y) - (p2.y - p1.y) * (p1.x - p3.x)) / denom
    return (ua >= 0 && ua <= 1) && (ub >= 0 && ub <= 1)
  }

  const getIntersection = (p1: any, p2: any, p3: any, p4: any) => {
    const denom = ((p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y))
    if (denom === 0) return null
    const ua = ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / denom
    return { x: p1.x + ua * (p2.x - p1.x), y: p1.y + ua * (p2.y - p1.y) }
  }

  // ENHANCED: Point-to-segment distance for precise stroke hit-testing
  const pointToSegmentDistance = (p: { x: number, y: number }, a: { x: number, y: number }, b: { x: number, y: number }) => {
    const dx = b.x - a.x, dy = b.y - a.y
    const lenSq = dx * dx + dy * dy
    if (lenSq === 0) return Math.sqrt(Math.pow(p.x - a.x, 2) + Math.pow(p.y - a.y, 2))
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq
    t = Math.max(0, Math.min(1, t))
    const projX = a.x + t * dx, projY = a.y + t * dy
    return Math.sqrt(Math.pow(p.x - projX, 2) + Math.pow(p.y - projY, 2))
  }

  const getObjectAsPolygon = (p: any) => {
    const [start, end] = p.points
    const isExplicit = p.type === "sticky" || p.type === "image" || p.type === "icon" || p.type === "text" || p.type === "document"
    const w = isExplicit ? (p.width || (p.type === "text" ? (p.text?.length || 10) * 12 : 180)) : (end ? Math.abs(end.x - start.x) : (p.width || 0))
    const h = isExplicit ? (p.height || (p.type === "text" ? 40 : 180)) : (end ? Math.abs(end.y - start.y) : (p.height || 0))
    const x = isExplicit ? start.x : (end ? Math.min(start.x, end.x) : start.x)
    const y = isExplicit ? start.y : (end ? Math.min(start.y, end.y) : start.y)

    if (p.type === "rectangle" || isExplicit) {
      return [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }, { x, y }]
    }
    if (p.type === "triangle") {
      return [{ x: x + w / 2, y }, { x: x + w, y: y + h }, { x: x, y: y + h }, { x: x + w / 2, y }]
    }
    if (p.type === "circle") {
      const pts = []
      const cx = start.x + w / 2, cy = start.y + h / 2
      for (let i = 0; i <= 32; i++) {
        const ang = (i / 32) * Math.PI * 2
        pts.push({ x: cx + Math.cos(ang) * w / 2, y: cy + Math.sin(ang) * h / 2 })
      }
      return pts
    }
    return p.points
  }

  const sliceVectorPath = (pathPoints: any[], lasso: any[]) => {
    const segments: any[][] = [[]]
    let currentIdx = 0
    for (let i = 0; i < pathPoints.length - 1; i++) {
      const p1 = pathPoints[i], p2 = pathPoints[i + 1]
      segments[currentIdx].push(p1)
      let inter = null
      for (let j = 0; j < lasso.length - 1; j++) {
        if (segmentsIntersect(p1, p2, lasso[j], lasso[j + 1])) {
          inter = getIntersection(p1, p2, lasso[j], lasso[j + 1]); break
        }
      }
      if (inter) {
        segments[currentIdx].push(inter); currentIdx++; segments[currentIdx] = [inter]
      }
    }
    segments[currentIdx].push(pathPoints[pathPoints.length - 1])
    return segments.filter(s => s.length > 1)
  }

  const isPathSlicedByLasso = (path: any, lasso: any[]) => {
    const poly = getObjectAsPolygon(path)
    if (poly.some((pt: any) => isPointInPoly(pt, lasso))) return true
    for (let i = 0; i < lasso.length - 1; i++) {
      const l1 = lasso[i], l2 = lasso[i + 1]
      for (let j = 0; j < poly.length - 1; j++) {
        if (segmentsIntersect(l1, l2, poly[j], poly[j + 1])) return true
      }
    }
    return false
  }

  const findPathAt = (coords: { x: number, y: number }, isBucket = false) => {
    return [...paths].reverse().find(p => {
      const poly = getObjectAsPolygon(p)
      const xs = poly.map((pt: { x: number, y: number }) => pt.x), ys = poly.map((pt: { x: number, y: number }) => pt.y)
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
      const scale = useCanvasStore.getState().scale
      const margin = 25 / scale // Slightly increased margin for easier hit detection
      if (coords.x < minX - margin || coords.x > maxX + margin || coords.y < minY - margin || coords.y > maxY + margin) return false
      if (isBucket || ["rectangle", "circle", "triangle", "sticky", "image", "icon", "document"].includes(p.type)) {
        return coords.x >= minX && coords.x <= maxX && coords.y >= minY && coords.y <= maxY
      }
      // ENHANCED: Use segment-based hit-testing for freehand paths (much more accurate than point-only)
      // Minimum 20px hit zone ensures thin strokes are still easy to select/erase
      const hitTolerance = Math.max((p.strokeWidth || 2) / 2 + 12, 20) / scale
      // Check distance to each line segment, not just points
      for (let i = 0; i < p.points.length - 1; i++) {
        const dist = pointToSegmentDistance(coords, p.points[i], p.points[i + 1])
        if (dist < hitTolerance) return true
      }
      // Fallback: also check first/last points for single-point clicks
      return p.points.some((pt: any) =>
        Math.sqrt(Math.pow(pt.x - coords.x, 2) + Math.pow(pt.y - coords.y, 2)) < hitTolerance
      )
    })
  }

  // CONNECTOR AUTO-SNAP: Find nearest snap port on objects
  const findNearestSnapPort = (coords: { x: number, y: number }, threshold = 30): { point: { x: number, y: number }, objectId: string } | null => {
    const currentScale = useCanvasStore.getState().scale
    const snapThreshold = threshold / currentScale
    let closest: { point: { x: number, y: number }, objectId: string, dist: number } | null = null

    paths.filter((p: any) => ["rectangle", "circle", "triangle", "sticky", "image", "icon", "document", "frame", "text"].includes(p.type))
      .forEach((p: any) => {
        const poly = getObjectAsPolygon(p)
        const xs = poly.map((pt: { x: number, y: number }) => pt.x)
        const ys = poly.map((pt: { x: number, y: number }) => pt.y)
        const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
        const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2

        // Snap ports: top, bottom, left, right centers
        const ports = [
          { x: cx, y: minY }, // top
          { x: cx, y: maxY }, // bottom
          { x: minX, y: cy }, // left
          { x: maxX, y: cy }, // right
        ]

        ports.forEach(port => {
          const dist = Math.sqrt(Math.pow(port.x - coords.x, 2) + Math.pow(port.y - coords.y, 2))
          if (dist < snapThreshold && (!closest || dist < closest.dist)) {
            closest = { point: port, objectId: p.id, dist }
          }
        })
      })

    if (closest) {
      return { point: (closest as any).point, objectId: (closest as any).objectId }
    }
    return null
  }

  // --- HANDLERS ---
  useEffect(() => {
    setIsMounted(true)
    const handleWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest('[data-ui="true"]')) return
      e.preventDefault()

      const currentState = useCanvasStore.getState()

      if (e.ctrlKey || e.metaKey) {
        // ZOOM LOGIC - Rotation Compensated
        const factor = -e.deltaY > 0 ? 1.1 : 0.9
        const newScale = Math.min(Math.max(0.05, currentState.scale * factor), 20)

        // 1. Get Mouse World Position (Invariant)
        const worldPos = screenToWorld({ x: e.clientX, y: e.clientY })

        // 2. We want this World Pos to stay at the same Screen Pos
        // Formula: NewPan = Unrotated(ScreenMouse - Center) - WorldMouse * NewScale
        // Note: Our CSS transform is: Translate(Center) Rotate(Rot) Translate(Pan - Center) Scale(Scale)
        // Let's deduce NewPan from:
        // ScreenPos = Rotate((WorldPos * Scale) + (Pan - Center)) + Center

        // Let's simplify:
        // P_screen = M_rot * (P_world * s + T_pan) + C_screen
        // We want P_screen to stay constant (e.clientX, e.clientY)
        // (P_screen - C_screen) = M_rot * (P_world * s_new + T_pan_new)
        // M_rot_inv * (P_screen - C_screen) = P_world * s_new + T_pan_new
        // T_pan_new = M_rot_inv * (P_screen - C_screen) - P_world * s_new
        // And PanState = T_pan_new + C_screen

        const cx = window.innerWidth / 2
        const cy = window.innerHeight / 2
        const dx = e.clientX - cx
        const dy = e.clientY - cy

        const rad = -currentState.canvasRotation * (Math.PI / 180)
        // Unrotate mouse vector relative to center
        const ux = dx * Math.cos(rad) - dy * Math.sin(rad)
        const uy = dx * Math.sin(rad) + dy * Math.cos(rad)

        // Calculate new Pan
        // PanState = (UnrotatedMouse) - (World * NewScale) + Center
        const newPanX = ux - (worldPos.x * newScale) + cx
        const newPanY = uy - (worldPos.y * newScale) + cy

        currentState.setScale(newScale)
        currentState.setPan(newPanX, newPanY)

      } else {
        // PAN LOGIC - Needs Rotation Compensation
        // e.deltaX/Y are Screen Space deltas.
        // We need to rotate them into Canvas Space to update panX/panY.

        const dx = -e.deltaX
        const dy = -e.deltaY

        const rad = -currentState.canvasRotation * (Math.PI / 180)
        const rdx = dx * Math.cos(rad) - dy * Math.sin(rad)
        const rdy = dx * Math.sin(rad) + dy * Math.cos(rad)

        currentState.setPan(currentState.panX + rdx, currentState.panY + rdy)
      }
    }
    window.addEventListener("wheel", handleWheel, { passive: false })
    return () => window.removeEventListener("wheel", handleWheel)
  }, [screenToWorld])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (useCanvasStore.getState().isDocumentMode) {
        if (e.key === "ArrowLeft") { e.preventDefault(); prevPage(); return }
        if (e.key === "ArrowRight") { e.preventDefault(); nextPage(); return }
      }

      if (e.code === "Space" && !isDrawing && !editingId) setIsSpacePressed(true)
      if (e.code === "AltLeft" || e.code === "AltRight") setIsAltPressed(true) // Track Alt for center-draw
      if (e.shiftKey) setIsShiftPressed(true) // Track Shift for constrained proportions
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey) undo()
      else if ((e.metaKey || e.ctrlKey) && e.key === "z" && e.shiftKey) redo()
      else if ((e.metaKey || e.ctrlKey) && e.key === "d") { e.preventDefault(); selectedIds.forEach((id: any) => duplicatePath(id)) }
      else if ((e.key === "Delete" || e.key === "Backspace") && selectedIds.length > 0) deletePaths(selectedIds)
      else if (e.key === "Escape") { if (useCanvasStore.getState().currentPath) useCanvasStore.setState({ currentPath: null }); else setSelectedIds([]) }
      else if (e.key === "Enter") { if (useCanvasStore.getState().currentPath) useCanvasStore.getState().endPath() }
      else if ((e.metaKey || e.ctrlKey) && e.key === "g") {
        e.preventDefault()
        if (e.shiftKey) useCanvasStore.getState().ungroupSelected()
        else useCanvasStore.getState().groupSelected()
      }
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setIsSpacePressed(false)
      if (e.code === "AltLeft" || e.code === "AltRight") setIsAltPressed(false)
      if (!e.shiftKey) setIsShiftPressed(false) // Track Shift release
    }
    window.addEventListener("keydown", handleKeyDown); window.addEventListener("keyup", handleKeyUp)
    return () => { window.removeEventListener("keydown", handleKeyDown); window.removeEventListener("keyup", handleKeyUp) }
  }, [undo, redo, selectedIds, deletePaths, setSelectedIds, isDrawing, editingId, duplicatePath])

  // --- UNIFIED POINTER HANDLERS ---
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    const target = e.target as HTMLElement

    // GESTURE TRACKING
    if (e.pointerType === 'touch') {
      activeTouches.current.add(e.pointerId)
      gestureMaxTouches.current = Math.max(gestureMaxTouches.current, activeTouches.current.size)
      if (activeTouches.current.size === 1) {
        gestureStartTime.current = Date.now()
        gestureMoved.current = false
      }
    }

    // GUIDANCE: Explicitly isolate UI from Canvas interaction
    // Only return if we are clicking a button, a menu, or a HUD panel
    if (target.closest('[data-ui="true"]') || target.closest('button') || target.closest('.pro-panel')) return

    // Allow Left (0) or Middle (1) for Panning
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return

    const clientX = e.clientX
    const clientY = e.clientY
    // Use screenToWorld for consistent coordinates
    const coords = screenToWorld({ x: clientX, y: clientY })
    const snapped = snapPoint(coords)

    // Set focus to allow keyboard shortcuts to work
    if (canvasRef.current) canvasRef.current.focus()

    // PANNING START (Middle Click, Hand Tool, or Space)
    if (e.button === 1 || tool === "hand" || isSpacePressed || (isMobile && !target.closest('[data-ui="true"]'))) {
      setIsPanning(true)
      lastPointRef.current = { x: clientX, y: clientY }
      return
    }

    if (isMobile) return // Stop further editing interactions on mobile

    if (tool === "select") {
      const hit = findPathAt(coords);
      if (hit) {
        setSelectedIds([hit.id]);
        setDragStart(coords);
        lastPointRef.current = coords
      }
      else {
        setSelectedIds([]);
        setSelectionMarquee({ start: coords, end: coords });
        setSelectionScreenMarquee({ start: { x: clientX, y: clientY }, end: { x: clientX, y: clientY } })
        setIsDrawing(true)
      }
      return
    }

    if (tool === "lasso") { lassoPointsRef.current = [coords]; setLassoPointsState([coords]); setIsDrawing(true); return }
    if (tool === "eraser") {
      // ERASER STYLES: Different behaviors based on eraserStyle
      if (eraserStyle === "stroke" || eraserStyle === "point") {
        // Stroke: Delete entire path, Point: same for click (difference is in drag behavior)
        const hit = findPathAt(coords)
        if (hit) deletePaths([hit.id])
      } else if (eraserStyle === "precision") {
        // Precision: Smaller hit zone for fine erasing
        const precisionHit = [...paths].reverse().find((p: any) => {
          const currentScale = useCanvasStore.getState().scale
          const hitTolerance = 8 / currentScale // Very small
          return p.points.some((pt: any) =>
            Math.sqrt(Math.pow(pt.x - coords.x, 2) + Math.pow(pt.y - coords.y, 2)) < hitTolerance
          )
        })
        if (precisionHit) deletePaths([precisionHit.id])
      }
      // Area eraser doesn't delete on click - only on drag
      setIsDrawing(true); lastPointRef.current = coords; return
    }
    if (tool === "text") { if (!editingId) addText(snapped, "Type something..."); return }
    if (tool === "sticky") { if (!editingId) addSticky(snapped, "New Note"); return }
    if (tool === "frame") { addShape("frame", snapped, { x: snapped.x + 400, y: snapped.y + 300 }); return }

    if (tool === "pentool") {
      const state = useCanvasStore.getState()
      if (!state.currentPath) { state.startPath(snapped); useCanvasStore.setState((s: any) => ({ currentPath: s.currentPath ? { ...s.currentPath, type: "bezier" } : null })) }
      else {
        const currentState = useCanvasStore.getState()
        const start = state.currentPath.points[0], dist = Math.sqrt(Math.pow(coords.x - start.x, 2) + Math.pow(coords.y - start.y, 2))
        if (dist < 15 / currentState.scale && state.currentPath.points.length > 2) { useCanvasStore.setState({ currentPath: { ...state.currentPath, closed: true } }); state.endPath() }
        else state.addPoint(snapped)
      }
      return
    }

    if (["rectangle", "circle", "triangle", "line", "arrow"].includes(tool)) {
      const currentRotation = useCanvasStore.getState().canvasRotation
      setShapeStart(snapped);
      useCanvasStore.setState({
        currentPath: {
          id: "preview", type: tool as any, points: [snapped, snapped], color, strokeWidth, opacity, rotation: -currentRotation
        }
      });
      setIsDrawing(true);
      return
    }

    if (["pen", "pencil", "marker", "fill"].includes(tool)) {
      setIsDrawing(true)
      drawingRef.current?.handlePointerDown(e.nativeEvent, coords)
      return
    }
  }, [tool, screenToWorld, snapPoint, color, strokeWidth, opacity, setSelectedIds, setIsDrawing, addText, addSticky, addShape, editingId, isSpacePressed])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    const clientX = e.clientX
    const clientY = e.clientY

    if (isPanning) {
      let dx = 0, dy = 0
      if (lastPointRef.current) {
        dx = clientX - lastPointRef.current.x
        dy = clientY - lastPointRef.current.y
        lastPointRef.current = { x: clientX, y: clientY }
      }

      const currentRotation = useCanvasStore.getState().canvasRotation
      const rad = -currentRotation * (Math.PI / 180)
      const rdx = dx * Math.cos(rad) - dy * Math.sin(rad)
      const rdy = dx * Math.sin(rad) + dy * Math.cos(rad)

      const state = useCanvasStore.getState()
      state.setPan(state.panX + rdx, state.panY + rdy)
      return
    }

    const coords = screenToWorld({ x: clientX, y: clientY })

    if (selectedIds.length > 0 && dragStart && lastPointRef.current) {
      const dx = coords.x - lastPointRef.current.x, dy = coords.y - lastPointRef.current.y
      if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
        movePaths(selectedIds, dx, dy)
        lastPointRef.current = coords
      }
      return
    }

    if (isDrawing) {
      if (tool === "select" && selectionMarquee) {
        setSelectionMarquee(prev => prev ? { ...prev, end: coords } : null)
        setSelectionScreenMarquee(prev => prev ? { ...prev, end: { x: clientX, y: clientY } } : null)
      }
      else if (tool === "lasso") {
        lassoPointsRef.current.push(coords); setLassoPointsState([...lassoPointsRef.current])
        if (lassoPointsRef.current.length > 1) {
          const l1 = lassoPointsRef.current[lassoPointsRef.current.length - 2], l2 = lassoPointsRef.current[lassoPointsRef.current.length - 1]
          const newSparks: any[] = []
          paths.forEach((p: any) => {
            const poly = getObjectAsPolygon(p)
            for (let j = 0; j < poly.length - 1; j++) if (segmentsIntersect(l1, l2, poly[j], poly[j + 1])) { const inter = getIntersection(l1, l2, poly[j], poly[j + 1]); if (inter) newSparks.push(inter) }
          })
          if (newSparks.length > 0) setActiveSparks(prev => [...prev, ...newSparks].slice(-20))
        }
      } else if (tool === "eraser") {
        // Track eraser path for professional eraser engine
        lassoPointsRef.current.push(coords)
        setLassoPointsState([...lassoPointsRef.current])
      }
      else if (["rectangle", "circle", "triangle", "line", "arrow"].includes(tool) && shapeStart) {
        let s = snapPoint(coords);

        // CONSTRAINED PROPORTIONS: When Shift is held, constrain to 1:1 ratio or 45-degree angles
        if (isShiftPressed) {
          const dx = s.x - shapeStart.x
          const dy = s.y - shapeStart.y
          if (["rectangle", "circle", "triangle"].includes(tool)) {
            // Constrain to square/circle (1:1 ratio)
            const maxDim = Math.max(Math.abs(dx), Math.abs(dy))
            s = {
              x: shapeStart.x + Math.sign(dx) * maxDim,
              y: shapeStart.y + Math.sign(dy) * maxDim
            }
          } else if (["line", "arrow"].includes(tool)) {
            // Constrain to 15-degree angles (0, 15, 30, 45, 60, 75, 90, etc.)
            const angle = Math.atan2(dy, dx)
            const snapAngle = Math.round(angle / (Math.PI / 12)) * (Math.PI / 12)
            const length = Math.sqrt(dx * dx + dy * dy)
            s = {
              x: shapeStart.x + Math.cos(snapAngle) * length,
              y: shapeStart.y + Math.sin(snapAngle) * length
            }
          }
        }

        // CONNECTOR AUTO-SNAP: For arrows/lines, snap endpoint to nearest object port
        if (["line", "arrow"].includes(tool) && !isShiftPressed) {
          const snapResult = findNearestSnapPort(s)
          if (snapResult) {
            s = snapResult.point
          }
        }

        // CENTER-DRAW MODE: When Alt is held, treat shapeStart as center and mirror the end point
        let adjustedStart = shapeStart
        let adjustedEnd = s
        if (isAltPressed && ["rectangle", "circle", "triangle"].includes(tool)) {
          // Calculate distance from center to current point
          const dx = s.x - shapeStart.x
          const dy = s.y - shapeStart.y
          // Mirror: start becomes (center - delta), end becomes (center + delta)
          adjustedStart = { x: shapeStart.x - dx, y: shapeStart.y - dy }
          adjustedEnd = s
        }
        useCanvasStore.setState((st: any) => ({ currentPath: st.currentPath ? { ...st.currentPath, points: [adjustedStart, adjustedEnd] } : null }))
      }
    }

    if (["pen", "pencil", "marker", "fill"].includes(tool) && isDrawing) {
      drawingRef.current?.handlePointerMove(e.nativeEvent, coords)
    }

    // GUIDANCE: Update preview point directly on the DOM for zero-latency tracking
    if (tool === "pentool" && pentoolPreviewRef.current) {
      const screenPos = projectToScreen({ x: coords.x, y: coords.y })
      pentoolPreviewRef.current.style.transform = `translate3d(${screenPos.x}px, ${screenPos.y}px, 0)`
      pentoolPreviewRef.current.style.display = 'block'
    } else if (pentoolPreviewRef.current) {
      pentoolPreviewRef.current.style.display = 'none'
    }
  }, [isPanning, isDrawing, tool, selectionMarquee, screenToWorld, selectedIds, dragStart, deletePaths, shapeStart, snapPoint, movePaths, paths, projectToScreen, isShiftPressed, isAltPressed])

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    // GESTURE COMPLETION
    if (e.pointerType === 'touch') {
      activeTouches.current.delete(e.pointerId)
      if (activeTouches.current.size === 0) {
        const duration = Date.now() - gestureStartTime.current
        if (duration < 300 && !gestureMoved.current) {
          if (gestureMaxTouches.current === 2) undo()
          if (gestureMaxTouches.current === 3) redo()
        }
        gestureMaxTouches.current = 0
      }
    }

    if (isPanning) { setIsPanning(false); lastPointRef.current = null }
    if (dragStart) setDragStart(null)

    if (["pen", "pencil", "marker", "fill"].includes(tool)) {
      drawingRef.current?.handlePointerUp(e.nativeEvent)
    }

    // CLICK SELECTION FALLBACK (For Hybrid Rendering)
    // If we are in Select mode, not dragging, and clicked something:
    if (tool === "select" && !isPanning && !dragStart && !gestureMoved.current) {
      // Check if we hit something (Math-based hit test)
      const coords = screenToWorld({ x: e.clientX, y: e.clientY })
      const hitId = findPathAt(coords)

      if (hitId) {
        // If we hit something, select it (replacing current selection unless shift held)
        // Simple selection logic:
        if (!selectedIds.includes(hitId)) {
          setSelectedIds([hitId])
        }
      } else if (!selectionScreenMarquee) {
        // Clicked empty space -> Deselect
        setSelectedIds([])
      }
    }

    if (tool === "select" && selectionScreenMarquee) {
      const minX = Math.min(selectionScreenMarquee.start.x, selectionScreenMarquee.end.x)
      const maxX = Math.max(selectionScreenMarquee.start.x, selectionScreenMarquee.end.x)
      const minY = Math.min(selectionScreenMarquee.start.y, selectionScreenMarquee.end.y)
      const maxY = Math.max(selectionScreenMarquee.start.y, selectionScreenMarquee.end.y)

      const ids = paths.filter((p: any) => {
        return p.points.some((pt: any) => {
          const s = projectToScreen({ x: pt.x, y: pt.y })
          return s.x >= minX && s.x <= maxX && s.y >= minY && s.y <= maxY
        })
      }).map((p: any) => p.id)

      setSelectedIds(ids);
      setSelectionMarquee(null);
      setSelectionScreenMarquee(null);
      setIsDrawing(false)
    }

    if (tool === "lasso" && lassoPointsRef.current.length > 2) {
      const fl = [...lassoPointsRef.current], toD: string[] = [], toS: string[] = [], newP: any[] = []
      const start = fl[0], end = fl[fl.length - 1]
      const currentScale = useCanvasStore.getState().scale
      const isAreaSelect = Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2)) < 50 / currentScale

      paths.forEach((p: any) => {
        const canSlice = p.type === "path" || p.type === "bezier"
        if (canSlice) {
          const segments = sliceVectorPath(p.points, fl)
          if (segments.length > 1) {
            toD.push(p.id)
            segments.forEach((segPoints, idx) => {
              const nid = `${p.id.slice(0, 4)}-${idx}-${Math.random().toString(36).substring(2, 5)}`
              const isInside = isAreaSelect ? segPoints.some(pt => isPointInPoly(pt, fl)) : true
              newP.push({ ...p, id: nid, points: segPoints, type: "bezier" })
              if (isInside) toS.push(nid)
            })
          } else if (isPathSlicedByLasso(p, fl)) {
            toS.push(p.id)
          }
        } else {
          if (isPathSlicedByLasso(p, fl)) toS.push(p.id)
        }
      })

      if (toD.length > 0 || newP.length > 0 || toS.length > 0) slicePaths(toD, newP, toS)
      setActiveSparks([]); lassoPointsRef.current = []; setLassoPointsState([]); setIsDrawing(false)
    } else {
      lassoPointsRef.current = []; setLassoPointsState([]); setActiveSparks([])
    }

    if (isDrawing) {
      if (["rectangle", "circle", "triangle", "line", "arrow", "frame"].includes(tool) && shapeStart) {
        let endPoint = snapPoint(screenToWorld({ x: e.clientX, y: e.clientY }))

        // CONSTRAINED PROPORTIONS: Apply same logic as preview
        if (isShiftPressed) {
          const dx = endPoint.x - shapeStart.x
          const dy = endPoint.y - shapeStart.y
          if (["rectangle", "circle", "triangle"].includes(tool)) {
            const maxDim = Math.max(Math.abs(dx), Math.abs(dy))
            endPoint = {
              x: shapeStart.x + Math.sign(dx) * maxDim,
              y: shapeStart.y + Math.sign(dy) * maxDim
            }
          } else if (["line", "arrow"].includes(tool)) {
            const angle = Math.atan2(dy, dx)
            const snapAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4)
            const length = Math.sqrt(dx * dx + dy * dy)
            endPoint = {
              x: shapeStart.x + Math.cos(snapAngle) * length,
              y: shapeStart.y + Math.sin(snapAngle) * length
            }
          }
        }

        // CONNECTOR AUTO-SNAP: For arrows/lines, snap endpoint to nearest object port
        if (["line", "arrow"].includes(tool) && !isShiftPressed) {
          const snapResult = findNearestSnapPort(endPoint)
          if (snapResult) {
            endPoint = snapResult.point
          }
        }

        // CENTER-DRAW MODE: Match the preview logic
        let finalStart = shapeStart
        let finalEnd = endPoint
        if (isAltPressed && ["rectangle", "circle", "triangle"].includes(tool)) {
          const dx = endPoint.x - shapeStart.x
          const dy = endPoint.y - shapeStart.y
          finalStart = { x: shapeStart.x - dx, y: shapeStart.y - dy }
          finalEnd = endPoint
        }
        addShape(tool as any, finalStart, finalEnd)
        setShapeStart(null);
        useCanvasStore.setState({ currentPath: null })
      }
      setIsDrawing(false)
    }
  }, [isPanning, dragStart, tool, selectionScreenMarquee, paths, isDrawing, shapeStart, snapPoint, screenToWorld, addShape, projectToScreen, setSelectedIds, setIsPanning, setIsDrawing, slicePaths, isAltPressed, isShiftPressed])

  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    if (tool !== "select") return
    const coords = screenToWorld({ x: e.clientX, y: e.clientY })
    const hit = findPathAt(coords)

    // Check if inside selection bounds
    let insideSelection = false
    if (selectedIds.length > 0) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
      const selectedPaths = paths.filter((p: any) => selectedIds.includes(p.id))

      selectedPaths.forEach((p: any) => {
        const poly = getObjectAsPolygon(p)
        poly.forEach((pt: any) => {
          minX = Math.min(minX, pt.x); minY = Math.min(minY, pt.y)
          maxX = Math.max(maxX, pt.x); maxY = Math.max(maxY, pt.y)
        })
      })

      // Tight bounds check with slight padding for UI tolerance
      if (coords.x >= minX - 5 && coords.x <= maxX + 5 && coords.y >= minY - 5 && coords.y <= maxY + 5) {
        insideSelection = true
      }
    }

    // REMOVED: Auto-text creation on empty double-click
    // This was annoying for users who accidentally double-clicked the background.
  }, [tool, screenToWorld, findPathAt, addText, snapPoint, selectedIds, paths, getObjectAsPolygon])

  return (
    <div
      ref={canvasRef}
      data-testid="canvas-root"
      className={cn(
        "fixed inset-0 select-none bg-background transition-colors duration-1000 canvas-root flex",
        isZenMode && "is-drawing",
        isDimmed && "is-dimmed"
      )}
      style={{
        cursor: (tool === "hand" || isSpacePressed) ? (isPanning ? "grabbing" : "grab") : (tool === "select" ? "default" : "crosshair"),
        touchAction: "none"
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      onDrop={onDrop}
      onDragOver={onDragOver}
    >
      {/* 1. GESTURE INTERACTION LAYER (Under HUD) */}
      <div {...bindGestures()} data-gesture-shield="true" className="absolute inset-0 pointer-events-auto" />

      <div className="focus-vignette" />

      {/* LEFT PANE: Document (In Split View) or Background Grid */}
      {isSplitView && isDocumentMode ? (
        <div
          className="h-full border-r border-border bg-muted/10 relative overflow-hidden flex items-center justify-center shadow-inner z-[10]"
          style={{ width: `${splitRatio * 100}%` }}
        >
          <div className="scale-75 origin-center">
            <PDFLayer documentId={documentId} pageNumber={currentPage} />
          </div>
        </div>
      ) : <GridLayer />}

      {/* RIGHT PANE: Infinite Canvas */}
      <div className="flex-1 relative overflow-hidden h-full">
        {/* HYBRID RENDERING: Static Canvas Layer (Fixed) */}
        <canvas
          ref={staticCanvasRef}
          className="absolute inset-0 pointer-events-none"
          style={{ zIndex: 0 }} // Behind SVG
          width={typeof window !== 'undefined' ? window.innerWidth : 1920}
          height={typeof window !== 'undefined' ? window.innerHeight : 1080}
        />

        <div
          ref={wrapperRef}
          className={cn(
            "absolute origin-top-left will-change-transform",
            isPresenting && "transition-all duration-1000 cubic-bezier(0.65, 0, 0.35, 1)"
          )}
          style={{
            // Initial style set by ref, dynamic updates via subscription
          }}
        >
          {/* HYBRID RENDERING: Static Background Canvas
               We place this INSIDE the transform wrapper so it moves with the SVG.
               However, to avoid huge canvas limits, we might need a different strategy for MVP.
               For now, we'll try a simpler approach:
               A fixed-size canvas is tricky with zoom.
               Let's use a canvas that covers the viewport but is transformed?
               If we put it here, it will be transformed via CSS.
               The canvas logic in useEffect draws in World Coordinates? No, it draws in local?
               Wait, if we use `renderPathToCtx`, it draws coordinates as-is (World).
               So if we have a canvas here, and apply CSS transform, the valid drawing area is only the canvas size.
               If the canvas is 1000x1000, and we draw at x=5000, it's clipped.
               
               BETTER APPROACH FOR MVP HYBRID:
               Do NOT use CSS transform on the canvas.
               Use a FIXED canvas (screen size) and apply ctx.transform().
               So we move this canvas OUTSIDE the wrapperRef.
           */}

          {/* Only render PDF in the main canvas if NOT in split view */}
          {!isSplitView && isDocumentMode && <PDFLayer documentId={documentId} pageNumber={currentPage} />}

          <svg className="absolute pointer-events-none overflow-visible" style={{ width: "20000px", height: "20000px", left: "-10000px", top: "-10000px" }}>
            <g transform="translate(10000, 10000)">
              <DocumentLayer />
              <DrawingLayer paths={interactivePaths} />
              <FreehandDrawingLayer />

              {lassoPoints.length > 1 && (
                <g>
                  <path
                    d={lassoPoints.reduce((acc, pt, i) => i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`, "") + " Z"}
                    fill="rgba(129, 140, 248, 0.1)"
                    className="pointer-events-none"
                  />
                  <path d={lassoPoints.reduce((acc, pt, i) => i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`, "")} fill="none" stroke="rgba(0,0,0,0.4)" strokeWidth={3 / scale} strokeLinecap="round" />
                  <path d={lassoPoints.reduce((acc, pt, i) => i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`, "")} fill="none" stroke="white" strokeWidth={1.5 / scale} strokeDasharray={`${4 / scale} ${4 / scale}`} strokeLinecap="round" />
                </g>
              )}
              {activeSparks.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={3 / scale} fill="#fff" className="animate-ping" style={{ filter: 'drop-shadow(0 0 4px #818cf8)' }} />)}
            </g>
          </svg>
        </div>

        <SelectionTransformer />

        {/* Screen Space Selection Overlay */}
        {selectionScreenMarquee && (
          <div className="absolute inset-0 pointer-events-none z-50">
            <div
              className="absolute border border-indigo-500 bg-indigo-500/10"
              style={{
                left: Math.min(selectionScreenMarquee.start.x, selectionScreenMarquee.end.x),
                top: Math.min(selectionScreenMarquee.start.y, selectionScreenMarquee.end.y),
                width: Math.abs(selectionScreenMarquee.end.x - selectionScreenMarquee.start.x),
                height: Math.abs(selectionScreenMarquee.end.y - selectionScreenMarquee.start.y)
              }}
            />
          </div>
        )}

        <DrawingInteractionLayer ref={drawingRef} deviceOrientationRef={orientationRef} />

        {/* COLLABORATION: Remote Cursors Layer */}
        {isCollabConnected && participants.size > 0 && (
          <CollaborationLayer
            participants={participants}
            panX={useCanvasStore.getState().panX}
            panY={useCanvasStore.getState().panY}
            scale={scale}
          />
        )}

        {/* ZERO-LATENCY PEN PREVIEW (Direct DOM Update) */}
        <div className="fixed inset-0 pointer-events-none z-[10000]">
          <svg className="w-full h-full">
            <circle
              ref={pentoolPreviewRef}
              r={4}
              fill="var(--accent)"
              className="hidden will-change-transform"
              style={{ filter: 'drop-shadow(0 0 4px var(--accent))' }}
            />
          </svg>
        </div>

        {/* ADAPTIVE HUD ROTATION WRAPPER */}
        <div
          className={cn(
            "fixed inset-0 pointer-events-none z-[5000]",
            hudRotation !== 0 && "flex items-center justify-center overflow-hidden"
          )}
          onPointerDown={(e) => {
            // GUIDANCE: Explicitly block drawing when clicking on HUD panels
            const target = e.target as HTMLElement
            if (target.closest('[data-ui="true"]') || target.closest('button')) {
              e.stopPropagation()
            }
          }}
          style={hudRotation !== 0 ? {
            transform: `rotate(${hudRotation}deg)`,
            width: '200vmax',
            height: '200vmax',
            left: '50%',
            top: '50%',
            translate: '-50% -50%',
          } : undefined}
        >
          <div
            className="relative pointer-events-none"
            style={{
              width: (hudRotation % 180 !== 0) ? '100vh' : '100vw',
              height: (hudRotation % 180 !== 0) ? '100vw' : '100vh',
            }}
          >
            {/* ZenMode Hover Shield - Helps reveal HUD in ZenMode */}
            {zenMode && (
              <div className="absolute inset-0 pointer-events-auto z-[-1] opacity-0 group/hud-hover" />
            )}

            <RulerOverlay />

            <IslandHeader onBackToDashboard={onBackToDashboard} />
            {isMobile && (
              <div className="absolute top-24 left-1/2 -translate-x-1/2 bg-amber-500/90 text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-xl backdrop-blur-md animate-in slide-in-from-top-4 duration-500 z-50 border border-white/20">
                Mobile Review Mode
              </div>
            )}
            <div className="ui-recessive w-full h-full">
              {!isMobile && <ControlIsland onToggleLayers={() => setShowLayers(!showLayers)} layersOpen={showLayers} presenceStates={presenceStates} onShare={() => setShowShare(true)} />}
              <FocusAssistant />
              <StudioVault />
              <InstrumentStatus />
              {!isMobile && !state.isMobileMode && <ToolPropertiesPanel />}
              {!isMobile && !state.isMobileMode && <CreativeDock />}
              {state.isMobileMode && <MobileToolbar onRequestSensor={requestPermission} sensorActive={permissionGranted} />}
              <ZoomControl />
              <Minimap />
              {showLayers && <LayersPanelMVP onClose={() => setShowLayers(false)} />}
            </div>
          </div>
        </div>

        {isDocumentMode && (
          <div data-ui="true" className="fixed bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 pointer-events-auto z-[6000]">
            <div className="w-64 bg-background/60 backdrop-blur-xl border border-border px-4 py-2 rounded-full shadow-lg group hover:bg-background/80 transition-all">
              <input
                type="range"
                min="1"
                max={totalPages || 1}
                value={currentPage}
                onChange={(e) => setPage(parseInt(e.target.value))}
                className="w-full h-1.5 bg-accent/10 rounded-full appearance-none cursor-pointer accent-accent outline-none"
              />
            </div>
            <div className="flex items-center gap-4 bg-background/80 backdrop-blur-xl border border-border p-2 rounded-2xl shadow-xl shadow-accent/5">
              <button
                onClick={toggleSplitView}
                className={cn("p-2 rounded-xl transition-all", isSplitView ? "bg-accent text-white" : "hover:bg-accent/10")}
                title="Toggle Split View"
              >
                <LayoutGrid size={20} />
              </button>
              <div className="w-px h-4 bg-border/50" />
              <button
                onClick={focusDocument}
                className="p-2 hover:bg-accent/10 rounded-xl transition-colors"
                title="Center View"
              >
                <Focus size={20} />
              </button>
              <div className="w-px h-4 bg-border/50" />
              <button onClick={prevPage} disabled={currentPage <= 1} className="p-2 hover:bg-accent/10 rounded-xl disabled:opacity-30 transition-colors">
                <ChevronLeft size={20} />
              </button>
              <span className="text-[10px] font-black uppercase tracking-widest tabular-nums w-24 text-center">
                {currentPage} / {totalPages || '-'}
              </span>
              <button onClick={nextPage} disabled={currentPage >= totalPages} className="p-2 hover:bg-accent/10 rounded-xl disabled:opacity-30 transition-colors">
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        )}

        {/* Education Features */}
        <HandwritingConverter />
        <ShapeConverter />
        <CollaboratorCursors cursors={collaboratorCursors} canvasRotation={state.hudRotation} />
        <TextEditor />
        <CursorPreview />
        <KeyboardShortcuts />

        {/* Share Dialog */}
        <ShareDialog
          projectId={activeProjectId || 'default'}
          isOpen={showShare}
          onClose={() => setShowShare(false)}
        />
      </div>
    </div>
  )
}

const UserIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={cn("w-5 h-5", className)}
  >
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
)
