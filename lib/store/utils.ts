
import { Path, CanvasState } from "./types"

export const generateId = () => Math.random().toString(36).substring(2, 9)
export const MAX_HISTORY = 50

export const documentBinaryCache = new Map<string, ArrayBuffer>()

// --- DATA INTEGRITY ENGINE (IndexedDB) ---
const DB_NAME = 'InfiniteIdeasDocDB'
const BLOB_STORE = 'blob_store'
const STATE_STORE = 'state_store'

const openDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
        // Only access window/indexedDB if defined (SSR check)
        if (typeof window === 'undefined') return

        const request = indexedDB.open(DB_NAME, 2)
        request.onupgradeneeded = () => {
            const db = request.result
            if (!db.objectStoreNames.contains(BLOB_STORE)) db.createObjectStore(BLOB_STORE)
            if (!db.objectStoreNames.contains(STATE_STORE)) db.createObjectStore(STATE_STORE)
        }
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
    })
}

export const saveDocToDB = async (id: string, data: ArrayBuffer) => {
    const db = await openDB()
    if (!db) return
    const tx = db.transaction(BLOB_STORE, 'readwrite')
    tx.objectStore(BLOB_STORE).put(data, id)
}

export const getDocFromDB = async (id: string): Promise<ArrayBuffer | null> => {
    const db = await openDB()
    if (!db) return null
    const tx = db.transaction(BLOB_STORE, 'readonly')
    return new Promise((resolve) => {
        const req = tx.objectStore(BLOB_STORE).get(id)
        req.onsuccess = () => resolve(req.result || null)
        req.onerror = () => resolve(null)
    })
}

// Unified Persistence Storage for Zustand
export const idbStorage = {
    getItem: async (name: string): Promise<string | null> => {
        try {
            const db = await openDB()
            if (!db) return null
            const tx = db.transaction(STATE_STORE, 'readonly')
            return new Promise((resolve) => {
                const req = tx.objectStore(STATE_STORE).get(name)
                req.onsuccess = () => resolve(req.result ? new TextDecoder().decode(req.result) : null)
                req.onerror = () => resolve(null)
            })
        } catch (e) { return null }
    },
    setItem: async (name: string, value: string): Promise<void> => {
        try {
            const db = await openDB()
            if (!db) return
            const tx = db.transaction(STATE_STORE, 'readwrite')
            tx.objectStore(STATE_STORE).put(new TextEncoder().encode(value), name)
        } catch (e) { }
    },
    removeItem: async (name: string): Promise<void> => {
        try {
            const db = await openDB()
            if (!db) return
            const tx = db.transaction(STATE_STORE, 'readwrite')
            tx.objectStore(STATE_STORE).delete(name)
        } catch (e) { }
    }
}

export const pushHistory = (state: CanvasState | any, newPaths: Path[]) => {
    const newHistory = state.history.slice(0, state.historyIndex + 1)
    newHistory.push(newPaths)
    if (newHistory.length > MAX_HISTORY) newHistory.shift()
    return {
        paths: newPaths,
        history: newHistory,
        historyIndex: newHistory.length - 1,
    }
}

export const renderPathsToCanvas = (context: CanvasRenderingContext2D, paths: Path[], width: number, height: number) => {
    context.save()
    paths.forEach(p => {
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
