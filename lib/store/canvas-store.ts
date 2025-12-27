import { create } from "zustand"
import { persist } from "zustand/middleware"

export type Tool = "select" | "pen" | "pencil" | "marker" | "eraser" | "hand" | "rectangle" | "circle" | "line" | "text" | "arrow" | "sticky" | "frame"

export interface Point {
  x: number
  y: number
}

export interface Path {
  id: string
  type: "path" | "rectangle" | "circle" | "line" | "text" | "arrow" | "sticky" | "frame"
  points: Point[]
  color: string
  strokeWidth: number
  opacity: number
  width?: number
  height?: number
  text?: string
  fontSize?: number
  fill?: string
}

interface Layer {
  id: string
  name: string
  visible: boolean
  locked: boolean
  paths: string[]
}

interface CanvasState {
  scale: number
  panX: number
  panY: number
  tool: Tool
  color: string
  strokeWidth: number
  opacity: number
  isDrawing: boolean
  isPanning: boolean
  currentPath: Path | null
  paths: Path[]
  selectedId: string | null
  history: Path[][]
  historyIndex: number
  availableStrokeWidths: number[]
  gridSize: number
  showGrid: boolean
  snapToGrid: boolean
  layers: Layer[]
  activeLayerId: string
  hoveredId: string | null
  editingId: string | null
  lastAction: { type: string; id: string } | null

  // Actions
  setScale: (scale: number) => void
  setPan: (x: number, y: number) => void
  setTool: (tool: Tool) => void
  setColor: (color: string) => void
  setIsDrawing: (drawing: boolean) => void
  setIsPanning: (isPanning: boolean) => void
  setStrokeWidth: (width: number) => void
  setOpacity: (opacity: number) => void
  toggleGrid: () => void
  toggleSnap: () => void
  startPath: (point: Point) => void
  addPoint: (point: Point) => void
  endPath: () => void
  deletePath: (id: string) => void
  deletePaths: (ids: string[]) => void
  addShape: (type: "rectangle" | "circle" | "line" | "arrow" | "frame", start: Point, end: Point) => void
  addSticky: (point: Point, text: string) => void
  addText: (point: Point, text: string) => void
  updatePath: (id: string, updates: Partial<Path>) => void
  setHoveredId: (id: string | null) => void
  setEditingId: (id: string | null) => void
  exportSVG: () => string
  exportPNG: () => Promise<void>
  setSelectedId: (id: string | null) => void
  clearCanvas: () => void
  undo: () => void
  redo: () => void
  movePath: (id: string, dx: number, dy: number) => void
  reorderPath: (id: string, action: "front" | "back") => void
  resizePath: (id: string, newWidth: number, newHeight: number, newOrigin?: Point) => void
  addLayer: () => void
  deleteLayer: (id: string) => void
  setActiveLayerId: (id: string) => void
  toggleLayerVisibility: (id: string) => void
  toggleLayerLock: (id: string) => void
}

const generateId = () => Math.random().toString(36).substring(2, 9)
const MAX_HISTORY = 50

const pushHistory = (state: CanvasState, newPaths: Path[]) => {
  const newHistory = state.history.slice(0, state.historyIndex + 1)
  newHistory.push(newPaths)
  if (newHistory.length > MAX_HISTORY) newHistory.shift()
  return {
    paths: newPaths,
    history: newHistory,
    historyIndex: newHistory.length - 1,
  }
}

export const useCanvasStore = create<CanvasState>()(
  persist(
    (set, get) => ({
      scale: 1,
      panX: -100,
      panY: -50,
      tool: "pen",
      color: "#f1f1f1",
      strokeWidth: 2,
      opacity: 1,
      isDrawing: false,
      isPanning: false,
      currentPath: null,
      paths: [],
      selectedId: null,
      availableStrokeWidths: [1, 2, 4, 8, 12, 16, 24],
      gridSize: 20,
      showGrid: true,
      snapToGrid: false,
      layers: [{ id: "layer-1", name: "Layer 1", visible: true, locked: false, paths: [] }],
      activeLayerId: "layer-1",
      history: [[]],
      historyIndex: 0,
      hoveredId: null,
      editingId: null,
      lastAction: null,

      setScale: (scale) => set({ scale }),
      setPan: (x, y) => set({ panX: x, panY: y }),

      setTool: (tool) => {
        let color = get().color
        let strokeWidth = get().strokeWidth
        let opacity = get().opacity
        if (["pen", "pencil", "marker", "rectangle", "circle", "line", "text", "arrow", "sticky", "frame"].includes(tool)) {
          switch (tool) {
            case "pen": color = "#f1f1f1"; strokeWidth = 2; opacity = 1; break
            case "pencil": color = "#a1a1aa"; strokeWidth = 1; opacity = 1; break
            case "marker": color = "#2d5da1"; strokeWidth = 12; opacity = 0.4; break
            case "sticky": color = "#fef08a"; strokeWidth = 0; opacity = 1; break
            case "frame": color = "rgba(255,255,255,0.03)"; strokeWidth = 2; opacity = 1; break
            default: strokeWidth = 2; opacity = 1; break
          }
        }
        set({ tool, color, strokeWidth, opacity, selectedId: null })
      },

      setColor: (color) => set({ color }),
      setIsDrawing: (isDrawing) => set({ isDrawing }),
      setIsPanning: (isPanning) => set({ isPanning }),
      setStrokeWidth: (strokeWidth) => set({ strokeWidth }),
      setOpacity: (opacity) => set({ opacity }),
      toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
      toggleSnap: () => set((state) => ({ snapToGrid: !state.snapToGrid })),

      startPath: (point) => {
        const state = get()
        set({ currentPath: { id: generateId(), type: "path", points: [point], color: state.color, strokeWidth: state.strokeWidth, opacity: state.opacity } })
      },

      addPoint: (point) => {
        const state = get()
        if (!state.currentPath) return
        const last = state.currentPath.points[state.currentPath.points.length - 1]
        if (last && last.x === point.x && last.y === point.y) return
        set({ currentPath: { ...state.currentPath, points: [...state.currentPath.points, point] } })
      },

      endPath: () => {
        const state = get()
        if (!state.currentPath) return
        if (state.currentPath.points.length < 2 && state.currentPath.type === "path") { set({ currentPath: null }); return }
        const newPaths = [...state.paths, state.currentPath]
        const layers = state.layers.map(l => l.id === state.activeLayerId ? { ...l, paths: [...l.paths, state.currentPath!.id] } : l)
        set({ ...pushHistory(state, newPaths), currentPath: null, layers })
      },

      deletePath: (id) => {
        const state = get()
        const newPaths = state.paths.filter(p => p.id !== id)
        const layers = state.layers.map(l => ({ ...l, paths: l.paths.filter(pid => pid !== id) }))
        set({ ...pushHistory(state, newPaths), selectedId: state.selectedId === id ? null : state.selectedId, layers })
      },

      deletePaths: (ids) => {
        const state = get()
        const newPaths = state.paths.filter(p => !ids.includes(p.id))
        const layers = state.layers.map(l => ({ ...l, paths: l.paths.filter(pid => !ids.includes(pid)) }))
        set({ ...pushHistory(state, newPaths), selectedId: ids.includes(state.selectedId || "") ? null : state.selectedId, layers })
      },

      movePath: (id, dx, dy) => {
        const state = get()
        set({ paths: state.paths.map(p => p.id === id ? { ...p, points: p.points.map(pt => ({ x: pt.x + dx, y: pt.y + dy })) } : p) })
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

      resizePath: (id, w, h, origin) => {
        const state = get()
        set({ paths: state.paths.map(p => p.id === id ? { ...p, width: Math.max(20, w), height: Math.max(20, h), points: origin ? [origin, ...p.points.slice(1)] : p.points } : p) })
      },

      addShape: (type, start, end) => {
        const state = get()
        const newPath: Path = { id: generateId(), type, points: [start, end], color: state.color, strokeWidth: state.strokeWidth, opacity: state.opacity, width: Math.abs(end.x - start.x), height: Math.abs(end.y - start.y) }
        const layers = state.layers.map(l => l.id === state.activeLayerId ? { ...l, paths: [...l.paths, newPath.id] } : l)
        set({ ...pushHistory(state, [...state.paths, newPath]), layers })
      },

      addSticky: (p, text) => {
        const state = get()
        const newPath: Path = { id: generateId(), type: "sticky", points: [p], color: state.color === "#f1f1f1" ? "#fef08a" : state.color, strokeWidth: 0, opacity: 1, text, width: 180, height: 180 }
        const layers = state.layers.map(l => l.id === state.activeLayerId ? { ...l, paths: [...l.paths, newPath.id] } : l)
        set({ ...pushHistory(state, [...state.paths, newPath]), layers })
      },

      addText: (p, text) => {
        const state = get()
        const newPath: Path = { id: generateId(), type: "text", points: [p], color: state.color, strokeWidth: 0, opacity: state.opacity, text, fontSize: 24 }
        const layers = state.layers.map(l => l.id === state.activeLayerId ? { ...l, paths: [...l.paths, newPath.id] } : l)
        set({ ...pushHistory(state, [...state.paths, newPath]), layers })
      },

      updatePath: (id, updates) => set(s => pushHistory(s, s.paths.map(p => p.id === id ? { ...p, ...updates } : p))),
      setHoveredId: (id) => set({ hoveredId: id }),
      setEditingId: (id) => set({ editingId: id }),

      exportSVG: () => {
        const svg = document.getElementById("drawing-svg")
        return svg ? new XMLSerializer().serializeToString(svg) : ""
      },

      exportPNG: async () => {
        const state = get()
        if (state.paths.length === 0) return
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
        state.paths.forEach(p => p.points.forEach(pt => {
          minX = Math.min(minX, pt.x); minY = Math.min(minY, pt.y)
          maxX = Math.max(maxX, pt.x); maxY = Math.max(maxY, pt.y)
        }))
        const padding = 50, width = maxX - minX + padding * 2, height = maxY - minY + padding * 2
        const canvas = document.createElement("canvas")
        const ctx = canvas.getContext("2d")
        if (!ctx) return
        canvas.width = width; canvas.height = height; ctx.fillStyle = "#0c0c0e"; ctx.fillRect(0, 0, width, height)
        ctx.translate(-minX + padding, -minY + padding)
        state.paths.forEach(p => {
          ctx.strokeStyle = p.color; ctx.lineWidth = p.strokeWidth; ctx.globalAlpha = p.opacity; ctx.lineCap = "round"; ctx.lineJoin = "round"
          if (p.type === "path") {
            ctx.beginPath(); p.points.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)); ctx.stroke()
          } else if (p.type === "rectangle" || p.type === "frame" || p.type === "sticky") {
            if (p.type !== "path") { ctx.fillStyle = p.color; ctx.fillRect(p.points[0].x, p.points[0].y, p.width || 100, p.height || 100) }
            ctx.strokeRect(p.points[0].x, p.points[0].y, p.width || 100, p.height || 100)
          }
        })
        const a = document.createElement("a"); a.href = canvas.toDataURL("image/png"); a.download = `canvas-${Date.now()}.png`; a.click()
      },

      setSelectedId: (id) => set({ selectedId: id }),
      clearCanvas: () => set(s => ({ paths: [], selectedId: null, history: [[]], historyIndex: 0, layers: s.layers.map(l => ({ ...l, paths: [] })) })),
      undo: () => { const s = get(); if (s.historyIndex > 0) set({ paths: s.history[s.historyIndex - 1], historyIndex: s.historyIndex - 1, selectedId: null }) },
      redo: () => { const s = get(); if (s.historyIndex < s.history.length - 1) set({ paths: s.history[s.historyIndex + 1], historyIndex: s.historyIndex + 1, selectedId: null }) },

      addLayer: () => set(s => ({ layers: [...s.layers, { id: generateId(), name: `Layer ${s.layers.length + 1}`, visible: true, locked: false, paths: [] }] })),
      deleteLayer: (id) => set(s => s.layers.length === 1 ? s : { layers: s.layers.filter(l => l.id !== id), activeLayerId: s.activeLayerId === id ? s.layers[0].id : s.activeLayerId }),
      setActiveLayerId: (id) => set({ activeLayerId: id }),
      toggleLayerVisibility: (id) => set(s => ({ layers: s.layers.map(l => l.id === id ? { ...l, visible: !l.visible } : l) })),
      toggleLayerLock: (id) => set(s => ({ layers: s.layers.map(l => l.id === id ? { ...l, locked: !l.locked } : l) })),
    }),
    {
      name: "canvas-storage",
      partialize: (s) => ({ paths: s.paths, layers: s.layers, scale: s.scale, panX: s.panX, panY: s.panY }),
    },
  ),
)