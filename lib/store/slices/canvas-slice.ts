// @ts-nocheck
import { StateCreator } from "zustand"
import { CanvasState } from "../types" // Use shared types
import { Path, Layer, Point } from "../types"
import { generateId, pushHistory } from "../utils"

export interface CanvasSlice {
    scale: number
    canvasRotation: number
    panX: number
    panY: number
    paths: Path[]
    layers: Layer[]
    activeLayerId: string
    history: Path[][]
    historyIndex: number
    gridSize: number
    gridType: "dots" | "graph"
    showGrid: boolean
    snapToGrid: boolean

    // Actions
    setScale: (scale: number) => void
    setCanvasRotation: (rotation: number) => void
    setPan: (x: number, y: number) => void
    setPanAndScale: (scale: number, pan: { x: number, y: number }) => void

    startPath: (point: Point) => void
    addPoint: (point: Point) => void
    endPath: () => void

    updatePath: (id: string, updates: Partial<Path>) => void
    deletePath: (id: string) => void
    deletePaths: (ids: string[]) => void

    undo: () => void
    redo: () => void

    movePath: (id: string, dx: number, dy: number) => void
    movePaths: (ids: string[], dx: number, dy: number) => void
    scalePaths: (ids: string[], scaleX: number, scaleY: number, origin: Point) => void
    resizePath: (id: string, newWidth: number, newHeight: number, newOrigin?: Point) => void
    reorderPath: (id: string, action: "front" | "back") => void
    duplicatePath: (id: string) => void
    addAttachedPath: (parentId: string, path: Path) => void

    toggleGrid: () => void
    setGridType: (type: "dots" | "graph") => void
    toggleSnap: () => void

    addLayer: () => void
    deleteLayer: (id: string) => void
    setActiveLayerId: (id: string) => void
    setLayerOpacity: (id: string, opacity: number) => void
    toggleLayerVisibility: (id: string) => void
    toggleLayerLock: (id: string) => void

    clearCanvas: () => void
}

export const createCanvasSlice: StateCreator<CanvasState, [], [], CanvasSlice> = (set, get) => ({
    scale: 1,
    canvasRotation: 0,
    panX: -100,
    panY: -50,
    paths: [],
    layers: [{ id: "layer-1", name: "Layer 1", visible: true, locked: false, opacity: 1, paths: [] }],
    activeLayerId: "layer-1",
    history: [[]],
    historyIndex: 0,
    gridSize: 20,
    gridType: "dots",
    showGrid: true,
    snapToGrid: false,

    setScale: (scale) => set({ scale, lastAction: { type: "zoom", id: "scale" } }),
    setCanvasRotation: (canvasRotation) => set({ canvasRotation }),
    setPan: (x, y) => set({ panX: x, panY: y, lastAction: { type: "pan", id: "pan" } }),
    setPanAndScale: (scale, { x: panX, y: panY }) => set({ scale, panX, panY, lastAction: { type: "navigation", id: "nav" } }),

    startPath: (point) => {
        const state = get()
        set({ currentPath: { id: generateId(), type: "path", points: [point], color: state.color, strokeWidth: state.strokeWidth, opacity: state.opacity } })
    },
    addPoint: (point) => {
        const state = get()
        if (!state.currentPath) return
        set({ currentPath: { ...state.currentPath, points: [...state.currentPath.points, point] } })
    },
    endPath: () => {
        const state = get()
        if (!state.currentPath) return
        if (state.currentPath.points.length < 2 && state.currentPath.type === "path") { set({ currentPath: null }); return }
        const newPaths = [...state.paths, state.currentPath]
        let targetLayerId = state.activeLayerId
        if (!state.layers.find(l => l.id === targetLayerId)) targetLayerId = state.layers[0]?.id || "layer-1"
        const layers = state.layers.map(l => l.id === targetLayerId ? { ...l, paths: [...l.paths, state.currentPath!.id] } : l)
        set({ paths: newPaths, currentPath: null, layers, activeLayerId: targetLayerId })
        get().checkpoint("Draw")
    },

    updatePath: (id, updates) => {
        set(s => ({ paths: s.paths.map(p => p.id === id ? { ...p, ...updates } : p) }))
        get().checkpoint("Edit")
    },

    deletePath: (id) => {
        const state = get()
        const newPaths = state.paths.filter(p => p.id !== id)
        const layers = state.layers.map(l => ({ ...l, paths: l.paths.filter(pid => pid !== id) }))
        set({ paths: newPaths, selectedIds: state.selectedIds.filter(sid => sid !== id), layers })
        get().checkpoint("Delete")
    },
    deletePaths: (ids) => {
        const state = get()
        const newPaths = state.paths.filter(p => !ids.includes(p.id))
        const layers = state.layers.map(l => ({ ...l, paths: l.paths.filter(pid => !ids.includes(pid)) }))
        set({ paths: newPaths, selectedIds: state.selectedIds.filter(sid => !ids.includes(sid)), layers })
        get().checkpoint("Delete")
    },

    // Undo/redo moved to history-slice.ts

    movePath: (id, dx, dy) => {
        const state = get()
        set({ paths: state.paths.map(p => p.id === id ? { ...p, points: p.points.map(pt => ({ x: pt.x + dx, y: pt.y + dy })) } : p) })
        get().checkpoint("Move")
    },
    movePaths: (ids, dx, dy) => {
        const state = get()
        set({ paths: state.paths.map(p => ids.includes(p.id) ? { ...p, points: p.points.map(pt => ({ x: pt.x + dx, y: pt.y + dy })) } : p) })
    },

    scalePaths: (ids, sx, sy, origin) => {
        const state = get()
        set({
            paths: state.paths.map(p => {
                if (!ids.includes(p.id)) return p
                return {
                    ...p,
                    points: p.points.map(pt => ({
                        x: origin.x + (pt.x - origin.x) * sx,
                        y: origin.y + (pt.y - origin.y) * sy
                    })),
                    width: p.width ? p.width * sx : p.width,
                    height: p.height ? p.height * sy : p.height,
                }
            })
        })
    },

    resizePath: (id, w, h, origin) => {
        const state = get()
        set({ paths: state.paths.map(p => p.id === id ? { ...p, width: Math.max(20, w), height: Math.max(20, h), points: origin ? [origin, ...p.points.slice(1)] : p.points } : p) })
    },

    reorderPath: (id, action) => {
        const state = get()
        const idx = state.paths.findIndex(p => p.id === id)
        if (idx === -1) return
        const newPaths = [...state.paths]
        const [path] = newPaths.splice(idx, 1)
        action === "front" ? newPaths.push(path) : newPaths.unshift(path)
        set({ ...pushHistory(state, newPaths) })
    },

    toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
    setGridType: (gridType) => set({ gridType }),
    toggleSnap: () => set((state) => ({ snapToGrid: !state.snapToGrid })),

    addLayer: () => set(s => ({ layers: [...s.layers, { id: generateId(), name: `Layer ${s.layers.length + 1}`, visible: true, locked: false, opacity: 1, paths: [] }] })),
    deleteLayer: (id) => set(s => {
        if (s.layers.length === 1) return s
        const renamed = s.layers.filter(l => l.id !== id).map((l, i) => ({ ...l, name: `Layer ${i + 1}` }))
        return { layers: renamed, activeLayerId: s.activeLayerId === id ? renamed[0].id : s.activeLayerId }
    }),
    setActiveLayerId: (id) => set({ activeLayerId: id }),
    setLayerOpacity: (id, opacity) => set(s => ({ layers: s.layers.map(l => l.id === id ? { ...l, opacity } : l) })),
    toggleLayerVisibility: (id) => set(s => ({ layers: s.layers.map(l => l.id === id ? { ...l, visible: !l.visible } : l), lastAction: { type: "layer-visibility", id } })),
    toggleLayerLock: (id) => set(s => ({ layers: s.layers.map(l => l.id === id ? { ...l, locked: !l.locked } : l) })),

    clearCanvas: () => set(s => ({ paths: [], selectedIds: [], history: [[]], historyIndex: 0, layers: s.layers.map(l => ({ ...l, paths: [] })) })),

    duplicatePath: (id) => {
        const state = get()
        const path = state.paths.find(p => p.id === id)
        if (!path) return
        const newId = generateId()
        const offset = 20
        const newPath = { ...path, id: newId, points: path.points.map(pt => ({ x: pt.x + offset, y: pt.y + offset })) }
        const layers = state.layers.map(l => l.paths.includes(id) ? { ...l, paths: [...l.paths, newId] } : l)
        set({ ...pushHistory(state, [...state.paths, newPath]), selectedIds: [newId], layers })
    },
    addAttachedPath: (parentId, path) => set(s => ({ paths: s.paths.map(p => p.id === parentId ? { ...p, attachedPaths: [...(p.attachedPaths || []), path] } : p) })),
})
