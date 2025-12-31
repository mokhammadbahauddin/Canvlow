// @ts-nocheck
import { StateCreator } from "zustand"
import { CanvasState, Tool, BrushStyle, EraserStyle, Path, Point } from "../types"
import { generateId, pushHistory, documentBinaryCache, getDocFromDB } from "../utils"
import { toast } from "sonner"

export interface InteractionSlice {
    tool: Tool
    previousTool: Tool | null
    color: string
    fillColor: string | null
    activeColorType: "stroke" | "fill"
    strokeWidth: number
    opacity: number
    eraserStyle: EraserStyle
    brushStyle: BrushStyle
    availableStrokeWidths: number[]

    isDrawing: boolean
    isPanning: boolean
    isPresenting: boolean

    currentPath: Path | null
    selectedIds: string[]
    hoveredId: string | null
    editingId: string | null
    focusedId: string | null
    lastAction: { type: string; id: string } | null

    // Actions
    setTool: (tool: Tool) => void
    setPreviousTool: (tool: Tool | null) => void
    setColor: (color: string) => void
    setFillColor: (color: string | null) => void
    setActiveColorType: (type: "stroke" | "fill") => void
    swapColors: () => void

    setStrokeWidth: (width: number) => void
    setOpacity: (opacity: number) => void
    setEraserStyle: (style: EraserStyle) => void
    setBrushStyle: (style: BrushStyle) => void

    setIsDrawing: (drawing: boolean) => void
    setIsPanning: (isPanning: boolean) => void
    setIsPresenting: (isPresenting: boolean) => void

    setHoveredId: (id: string | null) => void
    setEditingId: (id: string | null) => void
    setFocusedId: (id: string | null) => void
    setSelectedIds: (ids: string[]) => void
    setLastAction: (type: string, id: string) => void

    // Logic
    addShape: (type: "rectangle" | "circle" | "triangle" | "line" | "arrow" | "frame", start: Point, end: Point) => void
    addSticky: (point: Point, text: string) => void
    addText: (point: Point, text: string) => void
    addImage: (point: Point, src: string, width: number, height: number) => void
    addDocument: (point: Point, src: string, name: string, type: string, id?: string, originalId?: string) => void
    addIcon: (point: Point, iconName: string) => void

    slicePaths: (toDelete: string[], newPaths: Path[], toSelect: string[]) => void
    groupSelected: () => void
    ungroupSelected: () => void
    flipSelected: (direction: "horizontal" | "vertical") => void

    exportSVG: () => string
    exportPNG: () => Promise<void>
    exportMultiPagePDF: () => Promise<void>
}

export const createInteractionSlice: StateCreator<CanvasState, [], [], InteractionSlice> = (set, get) => ({
    tool: "pen",
    previousTool: null,
    color: "currentColor",
    fillColor: null,
    activeColorType: "stroke",
    strokeWidth: 2,
    opacity: 1,
    eraserStyle: "stroke",
    brushStyle: "solid",
    availableStrokeWidths: [1, 2, 4, 8, 12, 16, 24],
    isDrawing: false,
    isPanning: false,
    isPresenting: false,
    currentPath: null,
    selectedIds: [],
    hoveredId: null,
    editingId: null,
    focusedId: null,
    lastAction: null,

    setTool: (tool: Tool) => {
        let color = get().color
        let strokeWidth = get().strokeWidth
        let opacity = get().opacity
        if (["pen", "pencil", "marker", "rectangle", "circle", "triangle", "line", "text", "arrow", "sticky", "frame", "pentool"].includes(tool)) {
            switch (tool) {
                case "pen": color = "currentColor"; strokeWidth = 2; opacity = 1; break
                case "pencil": color = "currentColor"; strokeWidth = 1; opacity = 0.6; break
                case "marker": color = "#818cf8"; strokeWidth = 12; opacity = 0.4; break
                case "pentool": color = "#818cf8"; strokeWidth = 2; opacity = 1; break
                case "fill": color = "#818cf8"; strokeWidth = 0; opacity = 0.5; break
                case "sticky": color = "#fef08a"; strokeWidth = 0; opacity = 1; break
                case "frame": color = "rgba(255,255,255,0.03)"; strokeWidth = 2; opacity = 1; break
                default: strokeWidth = 2; opacity = 1; break
            }
        }
        set({ tool, color, strokeWidth, opacity, selectedIds: [] })
    },

    setPreviousTool: (tool) => set({ previousTool: tool }),
    setColor: (color) => {
        const state = get()
        if (state.activeColorType === "stroke") {
            set({ color })
            if (state.selectedIds.length > 0) {
                set({ paths: state.paths.map(p => state.selectedIds.includes(p.id) ? { ...p, color } : p) })
            }
        } else {
            set({ fillColor: color })
            if (state.selectedIds.length > 0) {
                set({ paths: state.paths.map(p => state.selectedIds.includes(p.id) ? { ...p, fill: color } : p) })
            }
        }
    },
    setFillColor: (fillColor) => set({ fillColor }),
    setActiveColorType: (type) => set({ activeColorType: type }),
    swapColors: () => set(s => ({ color: s.fillColor || "#ffffff", fillColor: s.color })),

    setStrokeWidth: (strokeWidth) => set({ strokeWidth }),
    setOpacity: (opacity) => set({ opacity }),
    setEraserStyle: (eraserStyle) => set({ eraserStyle }),
    setBrushStyle: (brushStyle) => set({ brushStyle }),

    setIsDrawing: (isDrawing) => set({ isDrawing }),
    setIsPanning: (isPanning) => set({ isPanning }),
    setIsPresenting: (isPresenting) => set({ isPresenting }),

    setHoveredId: (hoveredId) => set({ hoveredId }),
    setEditingId: (editingId) => set({ editingId }),
    setFocusedId: (focusedId) => set({ focusedId }),
    setSelectedIds: (selectedIds) => {
        const state = get()
        const expandedIds = new Set<string>()
        selectedIds.forEach(id => {
            const path = state.paths.find(p => p.id === id)
            if (path && path.groupId) state.paths.filter(p => p.groupId === path.groupId).forEach(sibling => expandedIds.add(sibling.id))
            else expandedIds.add(id)
        })
        set({ selectedIds: Array.from(expandedIds) })
    },
    setLastAction: (type, id) => set({ lastAction: { type, id } }),

    addShape: (type, start, end) => {
        const state = get()
        const id = generateId()

        // Get Shift state for constrained proportions
        const isShiftPressed = (typeof window !== 'undefined') ?
            (window.event as any)?.shiftKey || false : false

        let width = Math.abs(end.x - start.x)
        let height = Math.abs(end.y - start.y)
        let finalEnd = end

        // Apply Shift-constrain
        if (isShiftPressed) {
            if (type === "rectangle" || type === "frame") {
                // Square: use larger dimension
                const size = Math.max(width, height)
                finalEnd = {
                    x: start.x + (end.x > start.x ? size : -size),
                    y: start.y + (end.y > start.y ? size : -size)
                }
                width = size
                height = size
            } else if (type === "circle") {
                // Perfect circle: use average
                const avg = (width + height) / 2
                width = avg
                height = avg
            }
        }

        const newPath: Path = {
            id, type, points: [start, finalEnd],
            color: state.color,
            fill: state.fillColor || undefined,
            strokeWidth: state.strokeWidth,
            opacity: state.opacity,
            width,
            height,
            rotation: -state.canvasRotation,
            cornerRadius: (type === "rectangle" || type === "frame") ? 0 : undefined
        }
        let targetLayerId = state.activeLayerId
        if (!state.layers.find(l => l.id === targetLayerId)) targetLayerId = state.layers[0]?.id || "layer-1"
        const layers = state.layers.map(l => l.id === targetLayerId ? { ...l, paths: [...l.paths, id] } : l)
        set({ ...pushHistory(state, [...state.paths, newPath]), layers, activeLayerId: targetLayerId, tool: "select", selectedIds: [id] })
    },
    addSticky: (p, text) => {
        const state = get()
        const id = generateId()
        const newPath: Path = {
            id, type: "sticky", points: [p],
            color: state.color === "currentColor" ? "#fef08a" : state.color,
            strokeWidth: 0, opacity: 1, text, width: 180, height: 180,
            rotation: -state.canvasRotation
        }
        let targetLayerId = state.activeLayerId
        if (!state.layers.find(l => l.id === targetLayerId)) targetLayerId = state.layers[0]?.id || "layer-1"
        const layers = state.layers.map(l => l.id === targetLayerId ? { ...l, paths: [...l.paths, newPath.id] } : l)
        set({ ...pushHistory(state, [...state.paths, newPath]), layers, activeLayerId: targetLayerId, editingId: id, tool: "select", selectedIds: [id] })
    },
    addText: (p, text) => {
        const state = get()
        const id = generateId()
        const newPath: Path = {
            id, type: "text", points: [p], color: state.color, strokeWidth: 0, opacity: state.opacity, text, fontSize: 24,
            rotation: -state.canvasRotation
        }
        let targetLayerId = state.activeLayerId
        if (!state.layers.find(l => l.id === targetLayerId)) targetLayerId = state.layers[0]?.id || "layer-1"
        const layers = state.layers.map(l => l.id === targetLayerId ? { ...l, paths: [...l.paths, newPath.id] } : l)
        set({ ...pushHistory(state, [...state.paths, newPath]), layers, activeLayerId: targetLayerId, editingId: id, tool: "select", selectedIds: [id] })
    },
    addImage: (p, src, width, height) => {
        const state = get()
        const id = generateId()
        const newPath: Path = { id, type: "image", points: [p], src, width, height, color: "transparent", strokeWidth: 0, opacity: 1, rotation: -state.canvasRotation }
        let targetLayerId = state.activeLayerId
        if (!state.layers.find(l => l.id === targetLayerId)) targetLayerId = state.layers[0]?.id || "layer-1"
        const layers = state.layers.map(l => l.id === targetLayerId ? { ...l, paths: [...l.paths, id] } : l)
        set({ ...pushHistory(state, [...state.paths, newPath]), layers, activeLayerId: targetLayerId, tool: "select", selectedIds: [id] })
    },
    addDocument: (p, src, name, type, id, originalId) => {
        const state = get()
        const newId = id || generateId()
        const newPath: Path = { id: newId, type: "document", points: [p], fileSrc: src, fileName: name, fileType: type, originalId: originalId, width: 600, height: 800, color: "transparent", strokeWidth: 0, opacity: 1, rotation: -state.canvasRotation }
        let targetLayerId = state.activeLayerId
        if (!state.layers.find(l => l.id === targetLayerId)) targetLayerId = state.layers[0]?.id || "layer-1"
        const layers = state.layers.map(l => l.id === targetLayerId ? { ...l, paths: [...l.paths, newId] } : l)
        set({ ...pushHistory(state, [...state.paths, newPath]), layers, activeLayerId: targetLayerId, tool: "select", selectedIds: [newId] })
    },
    addIcon: (p, iconName) => {
        const state = get()
        const id = generateId()
        const newPath: Path = { id, type: "icon", points: [p], iconName, color: state.color === "currentColor" ? "var(--foreground)" : state.color, strokeWidth: 2, opacity: 1, width: 64, height: 64 }
        let targetLayerId = state.activeLayerId
        if (!state.layers.find(l => l.id === targetLayerId)) targetLayerId = state.layers[0]?.id || "layer-1"
        const layers = state.layers.map(l => l.id === targetLayerId ? { ...l, paths: [...l.paths, id] } : l)
        set({ ...pushHistory(state, [...state.paths, newPath]), layers, activeLayerId: targetLayerId, tool: "select", selectedIds: [id] })
    },

    slicePaths: (toDelete, newPaths, toSelect) => {
        const state = get()
        const updatedPaths = state.paths.filter(p => !toDelete.includes(p.id)).concat(newPaths)
        const updatedLayers = state.layers.map(layer => {
            const filteredPaths = layer.paths.filter(id => !toDelete.includes(id))
            const addedPaths = newPaths.filter(p => {
                const originalId = toDelete.find(oldId => p.id.startsWith(oldId.slice(0, 4)))
                return originalId && layer.paths.includes(originalId)
            }).map(p => p.id)
            const finalAdded = addedPaths.length > 0 ? addedPaths : (layer.id === state.activeLayerId ? newPaths.map(p => p.id) : [])
            return { ...layer, paths: [...filteredPaths, ...finalAdded] }
        })
        set({ ...pushHistory(state, updatedPaths), layers: updatedLayers, selectedIds: toSelect, tool: "select" })
    },
    groupSelected: () => {
        const state = get()
        if (state.selectedIds.length < 2) return
        const groupId = generateId()
        set({ ...pushHistory(state, state.paths.map(p => state.selectedIds.includes(p.id) ? { ...p, groupId } : p)) })
    },
    ungroupSelected: () => {
        const state = get()
        const idsToSelect = [...state.selectedIds]
        const newPaths = state.paths.map(p => state.selectedIds.includes(p.id) ? { ...p, groupId: undefined } : p)
        set({ ...pushHistory(state, newPaths), selectedIds: idsToSelect })
    },
    flipSelected: (direction) => {
        const state = get()
        const ids = state.selectedIds
        if (ids.length === 0) return
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
        const targetPaths = state.paths.filter(p => ids.includes(p.id))
        targetPaths.forEach(p => {
            const w = p.width || 0, h = p.height || 0
            p.points.forEach(pt => { minX = Math.min(minX, pt.x); minY = Math.min(minY, pt.y); maxX = Math.max(maxX, pt.x + w); maxY = Math.max(maxY, pt.y + h) })
        })
        const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2
        set({
            ...pushHistory(state, state.paths.map(p => {
                if (!ids.includes(p.id)) return p
                const isSingle = ids.length === 1
                if (direction === "horizontal") {
                    if (["text", "sticky", "image", "icon"].includes(p.type)) return { ...p, points: isSingle ? p.points : p.points.map(pt => ({ ...pt, x: cx + (cx - pt.x) - (p.width || 0) })), scaleX: (p.scaleX || 1) * -1 }
                    return { ...p, points: p.points.map(pt => ({ ...pt, x: 2 * cx - pt.x })) }
                } else {
                    if (["text", "sticky", "image", "icon"].includes(p.type)) return { ...p, points: isSingle ? p.points : p.points.map(pt => ({ ...pt, y: cy + (cy - pt.y) - (p.height || 0) })), scaleY: (p.scaleY || 1) * -1 }
                    return { ...p, points: p.points.map(pt => ({ ...pt, y: 2 * cy - pt.y })) }
                }
            }))
        })
    },

    exportSVG: () => {
        const svg = document.getElementById("drawing-svg")
        return svg ? new XMLSerializer().serializeToString(svg) : ""
    },
    exportPNG: async () => {
        try {
            const state = get()
            if (state.paths.length === 0) {
                console.warn("Export failed: No paths on canvas.")
                return
            }

            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
            state.paths.forEach(p => {
                const w = p.width || 0
                const h = p.height || 0
                p.points.forEach(pt => {
                    minX = Math.min(minX, pt.x);
                    minY = Math.min(minY, pt.y);
                    maxX = Math.max(maxX, pt.x + w);
                    maxY = Math.max(maxY, pt.y + h)
                })
            })

            const padding = 100
            const width = Math.max(1, maxX - minX + padding * 2)
            const height = Math.max(1, maxY - minY + padding * 2)

            const canvas = document.createElement("canvas")
            const ctx = canvas.getContext("2d")
            if (!ctx) throw new Error("Could not get canvas context")

            canvas.width = width
            canvas.height = height

            // Background
            ctx.fillStyle = "#0c0c0e"
            ctx.fillRect(0, 0, width, height)

            ctx.translate(-minX + padding, -minY + padding)

            state.paths.forEach(p => {
                ctx.save()
                ctx.strokeStyle = p.color === "currentColor" ? "#3b82f6" : p.color
                ctx.lineWidth = p.strokeWidth
                ctx.globalAlpha = p.opacity
                ctx.lineCap = "round"
                ctx.lineJoin = "round"

                const fillColor = p.fill || (p.closed ? `${p.color}33` : "transparent")

                if (p.type === "path" || p.type === "bezier" || p.type === "line" || p.type === "arrow") {
                    ctx.beginPath()
                    p.points.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y))
                    if (p.closed) {
                        ctx.closePath()
                        ctx.fillStyle = fillColor
                        ctx.fill()
                    }
                    ctx.stroke()
                } else if (p.type === "rectangle" || p.type === "frame" || p.type === "sticky") {
                    const [s] = p.points
                    const w = p.width || 100, h = p.height || 100
                    ctx.fillStyle = p.type === "sticky" ? p.color : (p.type === "frame" ? "#1e1e20" : fillColor)
                    ctx.fillRect(s.x, s.y, w, h)
                    if (p.type !== "sticky") {
                        ctx.strokeRect(s.x, s.y, w, h)
                    }
                } else if (p.type === "circle") {
                    const [start, end] = p.points
                    const cx = (start.x + end.x) / 2
                    const cy = (start.y + end.y) / 2
                    const rx = Math.abs(end.x - start.x) / 2
                    const ry = Math.abs(end.y - start.y) / 2
                    ctx.beginPath()
                    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
                    ctx.fillStyle = fillColor
                    ctx.fill()
                    ctx.stroke()
                }
                ctx.restore()
            })

            const dataUrl = canvas.toDataURL("image/png")
            const a = document.createElement("a")
            a.href = dataUrl
            a.download = `canvas-export-${Date.now()}.png`
            a.click()
            console.log("PNG Export triggered successfully.")
        } catch (error) {
            console.error("PNG Export failed:", error)
        }
    },
    exportMultiPagePDF: async () => {
        const state = get()
        if (!state.isDocumentMode || !state.documentId) {
            toast.error("Multi-page export is only available in Document Mode")
            return
        }

        try {
            const { jsPDF } = await import("jspdf")
            const { pdfjs } = await import("react-pdf")
            // @ts-ignore
            pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`

            const buffer = documentBinaryCache.get(state.documentId)
            if (!buffer) {
                const data = await getDocFromDB(state.documentId)
                if (data) documentBinaryCache.set(state.documentId, data)
                else {
                    toast.error("Document data not found. Please re-import.")
                    return
                }
            }

            const freshBuffer = documentBinaryCache.get(state.documentId)!
            toast.info("Preparing high-fidelity export...")
            const loadingTask = pdfjs.getDocument({ data: freshBuffer })
            const pdfDoc = await loadingTask.promise

            const allPagePaths = { ...state.pagePaths, [state.currentPage]: state.paths }

            const firstPage = await pdfDoc.getPage(1)
            const firstViewport = firstPage.getViewport({ scale: 1 })
            const orientation = firstViewport.width > firstViewport.height ? "l" : "p"
            const pdf = new jsPDF(orientation, "px", [firstViewport.width, firstViewport.height])

            for (let i = 1; i <= pdfDoc.numPages; i++) {
                if (i > 1) {
                    const page = await pdfDoc.getPage(i)
                    const vp = page.getViewport({ scale: 1 })
                    pdf.addPage([vp.width, vp.height], vp.width > vp.height ? "l" : "p")
                }

                const page = await pdfDoc.getPage(i)
                const viewport = page.getViewport({ scale: 2 })
                const canvas = document.createElement("canvas")
                const context = canvas.getContext("2d")
                if (!context) continue

                canvas.width = viewport.width
                canvas.height = viewport.height

                await page.render({
                    canvasContext: context,
                    viewport: viewport,
                    canvas: canvas,
                }).promise

                const drawings = allPagePaths[i] || []
                if (drawings.length > 0) {
                    context.save()
                    context.scale(2, 2)

                    const pdfWidth = viewport.width / 2
                    const pdfHeight = viewport.height / 2
                    const renderWidth = 1000
                    const worldScale = pdfWidth / renderWidth

                    context.scale(worldScale, worldScale)
                    context.translate(renderWidth / 2, (renderWidth * (pdfHeight / pdfWidth)) / 2)

                    drawings.forEach(p => {
                        context.save()
                        context.strokeStyle = p.color === "currentColor" ? "#3b82f6" : p.color
                        context.lineWidth = p.strokeWidth
                        context.globalAlpha = p.opacity
                        context.lineCap = "round"
                        context.lineJoin = "round"

                        const fillColor = p.fill || (p.closed ? `${p.color}33` : "transparent")

                        if (p.type === "path" || p.type === "bezier" || p.type === "line" || p.type === "arrow") {
                            context.beginPath()
                            p.points.forEach((pt, idx) => idx === 0 ? context.moveTo(pt.x, pt.y) : context.lineTo(pt.x, pt.y))
                            if (p.closed) {
                                context.closePath()
                                context.fillStyle = fillColor
                                context.fill()
                            }
                            context.stroke()
                        } else if (p.type === "rectangle" || p.type === "frame" || p.type === "sticky") {
                            const [s] = p.points
                            const w = p.width || 100, h = p.height || 100
                            context.fillStyle = p.type === "sticky" ? p.color : (p.type === "frame" ? "#1e1e20" : fillColor)
                            context.fillRect(s.x, s.y, w, h)
                            if (p.type !== "sticky") context.strokeRect(s.x, s.y, w, h)
                        } else if (p.type === "circle") {
                            const [start, end] = p.points
                            const cx = (start.x + end.x) / 2, cy = (start.y + end.y) / 2
                            const rx = Math.abs(end.x - start.x) / 2, ry = Math.abs(end.y - start.y) / 2
                            context.beginPath()
                            context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
                            context.fillStyle = fillColor
                            context.fill()
                            context.stroke()
                        }
                        context.restore()
                    })
                    context.restore()
                }

                const imgData = canvas.toDataURL("image/jpeg", 0.9)
                pdf.setPage(i)
                pdf.addImage(imgData, "JPEG", 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight())
            }

            pdf.save(`${state.documentName || 'annotated'}.pdf`)
            toast.success("PDF Export Complete")
        } catch (error) {
            console.error("PDF Export failed:", error)
            toast.error("Export failed. See console for details.")
        }
    }
})
