"use client"

import { useCanvasStore, Path, Point } from "@/lib/store/canvas-store"
import { useEffect, useState, useMemo, useRef } from "react"
import { Trash2, Palette, ArrowUp, ArrowDown, Copy, Maximize2, X, Move, Type, Edit2, Group, Ungroup, RotateCw, FlipHorizontal } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCanvasMath } from "@/hooks/use-canvas-math"
import ColorWheel from "./color-wheel"

export function SelectionTransformer() {
  const {
    selectedIds, paths, deletePaths, setSelectedIds, updatePath,
    reorderPath, scale, duplicatePath, movePaths, scalePaths, setEditingId,
    groupSelected, ungroupSelected, flipSelected, canvasRotation, panX, panY
  } = useCanvasStore()

  const { projectToScreen } = useCanvasMath()

  const [isResizing, setIsResizing] = useState(false)
  const [isMoving, setIsMoving] = useState(false)
  const [isRotating, setIsRotating] = useState(false)

  const selectedPaths = useMemo(() =>
    paths.filter((p: Path) => selectedIds.includes(p.id)),
    [paths, selectedIds]
  )

  const isMulti = selectedPaths.length > 1
  const firstPath = selectedPaths[0]
  const isGroup = selectedPaths.length > 0 && !!firstPath?.groupId &&
    paths.filter((p: Path) => p.groupId === firstPath.groupId).every((p: Path) => selectedIds.includes(p.id))

  const isEditable = selectedPaths.length === 1 && (selectedPaths[0].type === "text" || selectedPaths[0].type === "sticky")

  // --- MATH: WORLD -> SCREEN PROJECTION ---
  const screenBounds = useMemo(() => {
    if (selectedPaths.length === 0 || typeof window === 'undefined') return null

    let minSX = Infinity, minSY = Infinity, maxSX = -Infinity, maxSY = -Infinity

    selectedPaths.forEach((path: Path) => {
      const vertices: { x: number, y: number }[] = []

      if (["rectangle", "image", "icon", "text", "sticky", "triangle", "document", "frame", "circle"].includes(path.type)) {
        const [s] = path.points
        const w = path.width || 180
        const h = path.height || 180
        const objRot = (path.rotation || 0) * (Math.PI / 180)
        const objCenter = { x: s.x + w / 2, y: s.y + h / 2 }

        const corners = [{ x: s.x, y: s.y }, { x: s.x + w, y: s.y }, { x: s.x + w, y: s.y + h }, { x: s.x, y: s.y + h }]

        corners.forEach(c => {
          const dx = c.x - objCenter.x
          const dy = c.y - objCenter.y
          const rx = dx * Math.cos(objRot) - dy * Math.sin(objRot) + objCenter.x
          const ry = dx * Math.sin(objRot) + dy * Math.cos(objRot) + objCenter.y
          vertices.push({ x: rx, y: ry })
        })
      } else {
        path.points.forEach((pt: Point) => vertices.push(pt))
      }

      vertices.forEach(v => {
        const screenPos = projectToScreen(v)

        minSX = Math.min(minSX, screenPos.x); minSY = Math.min(minSY, screenPos.y)
        maxSX = Math.max(maxSX, screenPos.x); maxSY = Math.max(maxSY, screenPos.y)
      })
    })

    const padding = 12
    return {
      x: minSX - padding,
      y: minSY - padding,
      width: maxSX - minSX + padding * 2,
      height: maxSY - minSY + padding * 2,
      centerX: (minSX + maxSX) / 2,
      centerY: (minSY + maxSY) / 2
    }
  }, [selectedPaths, projectToScreen])

  // --- INTERACTION HANDLERS ---

  const handleRotateStart = (e: React.PointerEvent) => {
    e.stopPropagation(); e.preventDefault(); setIsRotating(true)
    if (!screenBounds) return

    const target = e.currentTarget as HTMLElement
    try { if (e.pointerId !== undefined) target.setPointerCapture(e.pointerId) } catch (err) { }

    let minWX = Infinity, minWY = Infinity, maxWX = -Infinity, maxWY = -Infinity
    selectedPaths.forEach((p: Path) => {
      p.points.forEach((pt: Point) => {
        minWX = Math.min(minWX, pt.x); minWY = Math.min(minWY, pt.y);
        maxWX = Math.max(maxWX, pt.x); maxWY = Math.max(maxWY, pt.y);
      })
      if (p.width) {
        minWX = Math.min(minWX, p.points[0].x); maxWX = Math.max(maxWX, p.points[0].x + p.width)
        minWY = Math.min(minWY, p.points[0].y); maxWY = Math.max(maxWY, p.points[0].y + (p.height || 0))
      }
    })
    const pivot = { x: (minWX + maxWX) / 2, y: (minWY + maxWY) / 2 }

    const startMouseAngle = Math.atan2(e.clientY - screenBounds.centerY, e.clientX - screenBounds.centerX)
    const initialItems = selectedPaths.map((p: Path) => ({
      id: p.id,
      rotation: p.rotation || 0,
      points: [...p.points],
    }))

    const onMove = (m: PointerEvent) => {
      const currentMouseAngle = Math.atan2(m.clientY - screenBounds.centerY, m.clientX - screenBounds.centerX)
      let angleDeltaDeg = (currentMouseAngle - startMouseAngle) * (180 / Math.PI)

      if (m.shiftKey) angleDeltaDeg = Math.round(angleDeltaDeg / 45) * 45

      const radDelta = angleDeltaDeg * (Math.PI / 180)
      const cos = Math.cos(radDelta)
      const sin = Math.sin(radDelta)

      initialItems.forEach((item: { id: string, rotation: number, points: Point[] }) => {
        const newObjRotation = (item.rotation + angleDeltaDeg) % 360
        const newPoints = item.points.map((pt: Point) => {
          const dx = pt.x - pivot.x
          const dy = pt.y - pivot.y
          return {
            x: pivot.x + (dx * cos - dy * sin),
            y: pivot.y + (dx * sin + dy * cos)
          }
        })
        updatePath(item.id, { rotation: newObjRotation, points: newPoints })
      })
    }
    const onUp = () => {
      setIsRotating(false)
      window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp)
    }
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp)
  }

  const handleMoveStart = (e: React.PointerEvent) => {
    // Only move if we aren't clicking a handle (they stop propagation, but double check)
    const target = e.target as HTMLElement
    if (target.closest('.pro-handle')) return

    e.stopPropagation(); setIsMoving(true)
    const startX = e.clientX, startY = e.clientY
    const initialPaths = selectedPaths.map((p: Path) => ({ id: p.id, originalPoints: [...p.points] }))

    const onMove = (m: PointerEvent) => {
      const rawDx = (m.clientX - startX) / scale
      const rawDy = (m.clientY - startY) / scale
      const rad = -canvasRotation * (Math.PI / 180)
      const totalDx = rawDx * Math.cos(rad) - rawDy * Math.sin(rad)
      const totalDy = rawDx * Math.sin(rad) + rawDy * Math.cos(rad)

      initialPaths.forEach((item: { id: string, originalPoints: Point[] }) => {
        const newPoints = item.originalPoints.map((pt: Point) => ({ x: pt.x + totalDx, y: pt.y + totalDy }))
        updatePath(item.id, { points: newPoints })
      })
    }
    const onUp = () => {
      setIsMoving(false)
      window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp)
    }
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp)
  }

  const handleResizeStart = (e: React.PointerEvent) => {
    e.stopPropagation(); e.preventDefault(); setIsResizing(true)
    const target = e.currentTarget as HTMLElement
    try { if (e.pointerId !== undefined) target.setPointerCapture(e.pointerId) } catch (err) { }

    const startX = e.clientX, startY = e.clientY
    const initialData = selectedPaths.map((p: Path) => ({
      id: p.id, w: p.width || 180, h: p.height || 180, fontSize: p.fontSize || 24,
      rotation: p.rotation || 0, scaleX: p.scaleX || 1, scaleY: p.scaleY || 1,
      originalPoints: [...p.points]
    }))

    const onMove = (m: PointerEvent) => {
      const rawDx = (m.clientX - startX) / scale
      const rawDy = (m.clientY - startY) / scale

      initialData.forEach((item: any) => {
        const path = paths.find((p: Path) => p.id === item.id)
        if (!path) return

        const totalRot = canvasRotation + item.rotation
        const rad = -totalRot * (Math.PI / 180)
        let localDx = rawDx * Math.cos(rad) - rawDy * Math.sin(rad)
        let localDy = rawDx * Math.sin(rad) + rawDy * Math.cos(rad)

        if (item.scaleX < 0) localDx = -localDx
        if (item.scaleY < 0) localDy = -localDy

        if (["icon", "image", "sticky", "text", "document", "rectangle", "circle", "triangle", "frame"].includes(path.type)) {
          const newW = Math.max(20, (item.w || 180) + localDx)
          const newH = Math.max(20, (item.h || 180) + localDy)
          const updates: any = { width: newW, height: newH }
          if (path.type === "text") {
            const ratio = newH / Math.max(1, item.h || 180)
            updates.fontSize = Math.max(8, item.fontSize * ratio)
          }
          updatePath(item.id, updates)
        } else {
          const sx = Math.max(0.1, (item.w + localDx) / item.w), sy = Math.max(0.1, (item.h + localDy) / item.h)
          const origin = item.originalPoints[0]
          updatePath(item.id, { points: item.originalPoints.map((pt: Point) => ({ x: origin.x + (pt.x - origin.x) * sx, y: origin.y + (pt.y - origin.y) * sy })) })
        }
      })
    }
    const onUp = () => {
      setIsResizing(false)
      window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp)
    }
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp)
  }

  if (!screenBounds || selectedPaths.length === 0) return null

  return (
    <div
      data-ui="true"
      className={cn(
        "fixed z-[1500] pointer-events-auto pro-panel",
        (isMoving || isResizing || isRotating) ? "ring-2 ring-indigo-500 shadow-2xl" : "ring-1 ring-indigo-500/30 shadow-xl"
      )}
      style={{
        left: screenBounds.x,
        top: screenBounds.y,
        width: screenBounds.width,
        height: screenBounds.height,
        backgroundColor: (isMoving || isResizing) ? "rgba(129, 140, 248, 0.08)" : "transparent",
      }}
      onPointerDown={handleMoveStart}
      onDoubleClick={() => {
        if (isEditable) setEditingId(selectedIds[0])
      }}
    >
      <div className="absolute inset-0 border border-indigo-500/40 border-dashed rounded-lg pointer-events-none" />

      {/* DRAG HUB - Top Left */}
      <div className="absolute -top-4 -left-4 w-10 h-10 rounded-full pro-panel pro-handle shadow-xl border border-indigo-500/20 flex items-center justify-center cursor-grab active:cursor-grabbing hover:scale-110 transition-transform bg-background z-[10]">
        <Move size={16} className="text-indigo-500" />
      </div>

      {/* ROTATION HANDLE - Top Right */}
      <div
        className="absolute -top-4 -right-4 w-10 h-10 rounded-full pro-panel pro-handle shadow-xl border border-indigo-500/20 flex items-center justify-center cursor-grab active:cursor-grabbing hover:scale-110 transition-transform bg-background z-[10]"
        onPointerDown={handleRotateStart}
        title="Drag to Rotate"
      >
        <RotateCw size={16} className="text-indigo-500" />
      </div>

      {/* RESIZE HANDLE - Bottom Right */}
      <div
        onPointerDown={handleResizeStart}
        className="absolute -bottom-5 -right-5 w-12 h-12 flex items-center justify-center cursor-nwse-resize pro-handle z-[10]"
      >
        <div className="w-10 h-10 rounded-full pro-panel shadow-xl border border-indigo-500/20 flex items-center justify-center bg-background hover:scale-110 hover:border-indigo-500 transition-transform">
          <Maximize2 size={16} className="text-indigo-500" />
        </div>
      </div>

      {/* MIRROR HANDLE - Bottom Left */}
      <button
        className="absolute -bottom-4 -left-4 w-10 h-10 rounded-full pro-panel pro-handle shadow-xl border border-indigo-500/20 flex items-center justify-center bg-background hover:scale-110 transition-transform z-[10]"
        onClick={(e) => {
          e.stopPropagation();
          let dir = e.shiftKey ? "vertical" : "horizontal"
          const objRot = selectedPaths[0]?.rotation || 0
          const totalRot = ((canvasRotation + objRot) % 180 + 180) % 180
          if (totalRot > 45 && totalRot < 135) dir = dir === "horizontal" ? "vertical" : "horizontal"
          flipSelected(dir as any)
        }}
        title="Click to Flip Horizontal (Shift+Click for Vertical)"
      >
        <FlipHorizontal size={16} className="text-indigo-500" />
      </button>

      {/* FLOATING TOOLBAR */}
      <div className="absolute -top-16 left-1/2 -translate-x-1/2 flex items-center gap-1.5 pro-panel p-1.5 shadow-2xl animate-in slide-in-from-bottom-2 duration-300 pointer-events-auto" onPointerDown={e => e.stopPropagation()}>
        {isEditable && (
          <button onClick={() => setEditingId(selectedIds[0])} className="w-8 h-8 rounded-lg flex items-center justify-center text-indigo-500 bg-indigo-500/10 hover:bg-indigo-500/20 transition-all">
            <Edit2 size={16} />
          </button>
        )}
        <div className="flex items-center gap-1 border-r border-border pr-1.5 mr-1.5"><div className="scale-[0.7] -mx-2"><ColorWheel /></div></div>
        {/* Corner Radius Control - Only for rectangles */}
        {selectedPaths.length === 1 && selectedPaths[0].type === "rectangle" && (
          <div className="flex items-center gap-2 border-r border-border pr-2 mr-1.5">
            <span className="text-[9px] font-bold text-foreground/40 uppercase">R</span>
            <input
              type="range"
              min="0"
              max={Math.min((selectedPaths[0].width || 100) / 2, (selectedPaths[0].height || 100) / 2)}
              value={selectedPaths[0].cornerRadius || 0}
              onChange={(e) => updatePath(selectedPaths[0].id, { cornerRadius: parseInt(e.target.value) })}
              className="w-16 h-1 accent-indigo-500 cursor-pointer"
              title={`Corner Radius: ${selectedPaths[0].cornerRadius || 0}px`}
            />
            <span className="text-[10px] font-mono text-foreground/60 w-6">{selectedPaths[0].cornerRadius || 0}</span>
          </div>
        )}
        {(isMulti || isGroup) && (
          <div className="flex items-center gap-1 border-r border-border pr-1.5 mr-1.5">
            {isGroup ? (
              <button onClick={(e) => { e.stopPropagation(); ungroupSelected() }} className="w-8 h-8 rounded-lg flex items-center justify-center text-foreground/60 hover:text-foreground hover:bg-foreground/5 transition-all" title="Ungroup"><Ungroup size={16} /></button>
            ) : (
              <button onClick={(e) => { e.stopPropagation(); groupSelected() }} className="w-8 h-8 rounded-lg flex items-center justify-center text-indigo-500 bg-indigo-500/10 hover:bg-indigo-500/20 transition-all" title="Group Selection"><Group size={16} /></button>
            )}
          </div>
        )}
        <div className="flex items-center gap-1">
          <button onClick={() => selectedIds.forEach((id: string) => reorderPath(id, "back"))} className="w-8 h-8 rounded-lg flex items-center justify-center text-foreground/40 hover:text-foreground transition-all"><ArrowDown size={16} /></button>
          <button onClick={() => selectedIds.forEach((id: string) => reorderPath(id, "front"))} className="w-8 h-8 rounded-lg flex items-center justify-center text-foreground/40 hover:text-foreground transition-all"><ArrowUp size={16} /></button>
          <div className="w-px h-6 bg-border mx-1" />
          <button onClick={() => selectedIds.forEach((id: string) => duplicatePath(id))} className="w-8 h-8 rounded-lg flex items-center justify-center text-foreground/40 hover:text-indigo-500 transition-all"><Copy size={16} /></button>
          <button onClick={() => { deletePaths(selectedIds); setSelectedIds([]) }} className="w-10 h-10 rounded-lg flex items-center justify-center text-foreground/30 hover:text-red-500 transition-all"><Trash2 size={18} /></button>
          <div className="w-px h-6 bg-border mx-1" />
          <button onClick={() => setSelectedIds([])} className="w-8 h-8 rounded-lg flex items-center justify-center text-foreground/40 hover:text-foreground transition-all"><X size={16} /></button>
        </div>
      </div>
    </div>
  )
}