// @ts-nocheck
import { StateCreator } from "zustand"
import { CanvasState, ProjectStatus, Path, Layer } from "../types"
import { createAuthenticatedClient } from "@/lib/supabase"
import { toast } from "sonner"
import { getWindowWidth, getWindowHeight } from "@/lib/ssr-safe"
import { generateId } from "../utils"

// SECURITY: Throttling for cloud saves to prevent abuse
const saveThrottleMap = new Map<string, number>()
const SAVE_THROTTLE_MS = 5000 // Minimum 5 seconds between saves

// SECURITY: Maximum data size limits
const MAX_PATHS = 10000
const MAX_POINTS_PER_PATH = 5000
const MAX_TITLE_LENGTH = 200

export interface ProjectSlice {
    activeProjectId: string | null
    projects: {
        id: string
        title: string
        lastModified: number
        lastOpened?: number
        pinned?: boolean
        deleted?: boolean
        folderId: string | null
        status: ProjectStatus
        paths: Path[]
        layers: Layer[]
        documentId?: string | null
        documentType?: 'pdf' | 'docx' | 'pptx' | null
        documentName?: string | null
        totalPages?: number
        pagePaths?: Record<number, Path[]>
        isSplitView?: boolean
        splitRatio?: number
    }[]
    folders: { id: string; name: string; lastModified: number; deleted?: boolean; parentId: string | null }[]

    dashboardTab: string
    dashboardFolderId: string | null
    dashboardPrefs: {
        sortBy: 'modified' | 'opened' | 'name' | 'nodes' | 'status'
        sortDirection: 'asc' | 'desc'
        filterTypes: ('all' | 'pinned' | 'large' | 'small' | 'active' | 'pending' | 'archived')[]
        viewMode: 'grid' | 'list' | 'kanban'
    }

    // Cloud Sync
    syncStatus: "idle" | "saving" | "synced" | "error"
    lastSavedAt: number | null

    // Document Mode
    isDocumentMode: boolean
    documentId: string | null
    documentType: 'pdf' | 'docx' | 'pptx' | null
    documentName: string | null
    currentPage: number
    totalPages: number
    pagePaths: Record<number, Path[]>

    // Split View & OCR
    isSplitView: boolean
    splitRatio: number
    ocrIndex: Record<string, string>

    // Actions
    setActiveProjectId: (id: string | null) => void
    setProjectTitle: (id: string, title: string) => void
    setProjectStatus: (id: string, status: ProjectStatus) => void
    moveProjectToFolder: (projectId: string, folderId: string | null) => void
    toggleProjectPin: (id: string) => void
    addProject: (title: string, folderId?: string | null, templateId?: string, documentData?: any) => string
    deleteProject: (id: string) => void
    restoreProject: (id: string) => void
    purgeProject: (id: string) => void

    addFolder: (name: string, parentId?: string | null) => string
    deleteFolder: (id: string) => void
    restoreFolder: (id: string) => void
    purgeFolder: (id: string) => void
    renameFolder: (id: string, name: string) => void
    moveFolder: (folderId: string, parentId: string | null) => void

    setDashboardPreferences: (prefs: Partial<ProjectSlice['dashboardPrefs']>) => void
    setDashboardContext: (tab: string, folderId: string | null) => void

    setDocumentMode: (active: boolean) => void
    setDocument: (id: string, totalPages: number, type: 'pdf' | 'docx' | 'pptx', name: string) => void
    setPage: (page: number) => void
    nextPage: () => void
    prevPage: () => void
    focusDocument: () => void

    toggleSplitView: () => void
    setSplitRatio: (ratio: number) => void
    updateOcr: (pathId: string, text: string) => void

    saveToCloud: (projectId: string, token: string, userId?: string) => Promise<void>
    loadFromCloud: (projectId: string, token: string) => Promise<void>
    setSyncStatus: (status: "idle" | "saving" | "synced" | "error") => void
}

export const createProjectSlice: StateCreator<CanvasState, [], [], ProjectSlice> = (set, get) => ({
    activeProjectId: "default",
    projects: [{
        id: "default",
        title: "Untitled Project",
        lastModified: Date.now(),
        lastOpened: Date.now(),
        folderId: null,
        status: "active",
        paths: [],
        layers: [{ id: "layer-1", name: "Layer 1", visible: true, locked: false, opacity: 1, paths: [] }]
    }],
    folders: [],
    dashboardTab: "home",
    dashboardFolderId: null,
    dashboardPrefs: { sortBy: 'opened', sortDirection: 'desc', filterTypes: ['all'], viewMode: 'grid' },
    syncStatus: "idle",
    lastSavedAt: null,

    isDocumentMode: false,
    documentId: null,
    documentType: null,
    documentName: null,
    currentPage: 1,
    totalPages: 0,
    pagePaths: {},
    isSplitView: false,
    splitRatio: 0.5,
    ocrIndex: {},

    setActiveProjectId: (id) => {
        const state = get()
        // 1. Save current project state back to projects array
        const updatedProjects = state.projects.map(p =>
            p.id === state.activeProjectId
                ? {
                    ...p,
                    paths: state.paths,
                    layers: state.layers,
                    lastModified: Date.now(),
                    documentId: state.documentId,
                    documentType: state.documentType,
                    documentName: state.documentName,
                    totalPages: state.totalPages,
                    pagePaths: { ...state.pagePaths, [state.currentPage]: state.paths },
                    isSplitView: state.isSplitView,
                    splitRatio: state.splitRatio
                }
                : p
        )

        // 2. Load next project
        const nextProject = updatedProjects.find(p => p.id === id)
        if (nextProject) {
            const finalProjects = updatedProjects.map(p => p.id === id ? { ...p, lastOpened: Date.now() } : p)
            set({
                projects: finalProjects,
                activeProjectId: id,
                paths: nextProject.paths,
                layers: nextProject.layers,
                history: [nextProject.paths],
                historyIndex: 0,
                selectedIds: [],
                // Load Document State
                isDocumentMode: !!nextProject.documentId,
                documentId: nextProject.documentId || null,
                documentType: nextProject.documentType || null,
                documentName: nextProject.documentName || null,
                totalPages: nextProject.totalPages || 0,
                currentPage: 1,
                pagePaths: nextProject.pagePaths || {},
                isSplitView: nextProject.isSplitView || false || false,
                splitRatio: nextProject.splitRatio || 0.5,
            })

            // Auto-focus logic
            if (nextProject.documentId) {
                set({
                    scale: 0.8,
                    panX: getWindowWidth() / (nextProject.isSplitView ? 4 : 2),
                    panY: getWindowHeight() / 2,
                    canvasRotation: 0
                })
            }
        } else {
            set({ activeProjectId: id }) // Minimal switch for new/unknown
        }
    },

    setProjectTitle: (id, title) => set(s => ({ projects: s.projects.map(p => p.id === id ? { ...p, title, lastModified: Date.now() } : p) })),
    setProjectStatus: (id, status) => set(s => ({ projects: s.projects.map(p => p.id === id ? { ...p, status, lastModified: Date.now() } : p) })),
    moveProjectToFolder: (projectId, folderId) => set(s => ({ projects: s.projects.map(p => p.id === projectId ? { ...p, folderId, lastModified: Date.now() } : p) })),
    toggleProjectPin: (id) => set(s => ({ projects: s.projects.map(p => p.id === id ? { ...p, pinned: !p.pinned } : p) })),

    addProject: (title, folderId = null, templateId = "blank", documentData) => {
        const id = generateId()
        let initialPaths: Path[] = []

        if (templateId === 'lecture') {
            initialPaths = [
                { id: generateId(), type: "line", points: [{ x: 300, y: 50 }, { x: 300, y: 900 }], color: "#94a3b8", strokeWidth: 2, opacity: 0.5 },
                { id: generateId(), type: "line", points: [{ x: 50, y: 750 }, { x: 1200, y: 750 }], color: "#94a3b8", strokeWidth: 2, opacity: 0.5 },
                { id: generateId(), type: "text", points: [{ x: 80, y: 80 }], color: "#3b82f6", strokeWidth: 0, opacity: 1, text: "CUES / KEYWORDS", fontSize: 18 },
                { id: generateId(), type: "text", points: [{ x: 350, y: 80 }], color: "#3b82f6", strokeWidth: 0, opacity: 1, text: "LECTURE NOTES", fontSize: 18 },
                { id: generateId(), type: "text", points: [{ x: 80, y: 780 }], color: "#3b82f6", strokeWidth: 0, opacity: 1, text: "SUMMARY", fontSize: 18 }
            ]
        } else if (templateId === 'essay') {
            const cx = 600, cy = 400
            initialPaths = [
                { id: generateId(), type: "circle", points: [{ x: cx - 80, y: cy - 50 }, { x: cx + 80, y: cy + 50 }], color: "#ec4899", fill: "#ec489910", strokeWidth: 3, opacity: 1, width: 160, height: 100 },
                { id: generateId(), type: "text", points: [{ x: cx - 40, y: cy - 10 }], color: "#ec4899", text: "THESIS", fontSize: 24, strokeWidth: 0, opacity: 1 },
                { id: generateId(), type: "arrow", points: [{ x: cx + 80, y: cy }, { x: cx + 250, y: cy - 150 }], color: "#ec4899", strokeWidth: 2, opacity: 0.4 },
                { id: generateId(), type: "sticky", points: [{ x: cx + 250, y: cy - 250 }], color: "#fef08a", text: "Point 1: Evidence", strokeWidth: 0, opacity: 1, width: 180, height: 180 },
                { id: generateId(), type: "arrow", points: [{ x: cx + 80, y: cy }, { x: cx + 250, y: cy + 150 }], color: "#ec4899", strokeWidth: 2, opacity: 0.4 },
                { id: generateId(), type: "sticky", points: [{ x: cx + 250, y: cy + 50 }], color: "#fef08a", text: "Point 2: Evidence", strokeWidth: 0, opacity: 1, width: 180, height: 180 }
            ]
        } else if (templateId === 'exam') {
            initialPaths = [
                { id: generateId(), type: "frame", points: [{ x: 50, y: 50 }, { x: 400, y: 800 }], color: "#3b82f6", strokeWidth: 2, opacity: 1, width: 350, height: 750, frameTitle: "TO REVIEW" },
                { id: generateId(), type: "frame", points: [{ x: 450, y: 50 }, { x: 800, y: 800 }], color: "#f59e0b", strokeWidth: 2, opacity: 1, width: 350, height: 750, frameTitle: "ACTIVE RECALL" },
                { id: generateId(), type: "frame", points: [{ x: 850, y: 50 }, { x: 1200, y: 800 }], color: "#10b981", strokeWidth: 2, opacity: 1, width: 350, height: 750, frameTitle: "MASTERED" }
            ]
        }

        const newProject = {
            id, title,
            lastModified: Date.now(),
            lastOpened: Date.now(),
            folderId: folderId || null,
            status: "active" as const,
            paths: initialPaths,
            layers: [{ id: "layer-1", name: "Layer 1", visible: true, locked: false, opacity: 1, paths: initialPaths.map(p => p.id) }],
            documentId: documentData?.id || null,
            documentType: documentData?.type || null,
            documentName: documentData?.name || null,
            totalPages: 0,
            pagePaths: {},
            isSplitView: false,
            splitRatio: 0.5
        }

        const state = get()
        // Update current active project logic duplicated from setActiveProjectId but for saving current state
        const updatedProjects = state.projects.map(p =>
            p.id === state.activeProjectId
                ? {
                    ...p,
                    paths: state.paths,
                    layers: state.layers,
                    lastModified: Date.now(),
                    documentId: state.documentId,
                    // ... other fields
                } : p
        )

        set({
            projects: [...updatedProjects, newProject],
            activeProjectId: id,
            paths: initialPaths,
            layers: newProject.layers,
            history: [initialPaths],
            historyIndex: 0,
            isDocumentMode: !!documentData,
            documentId: documentData?.id || null,
            documentType: documentData?.type || null,
            documentName: documentData?.name || null,
            totalPages: 0,
            currentPage: 1,
            pagePaths: {},
            isSplitView: false,
            splitRatio: 0.5,
            ...(documentData ? {
                scale: 0.8,
                panX: getWindowWidth() / 2,
                panY: getWindowHeight() / 2,
                canvasRotation: 0
            } : {})
        })
        return id
    },

    deleteProject: (id) => set(s => ({
        projects: s.projects.map(p => p.id === id ? { ...p, deleted: true, pinned: false } : p),
        activeProjectId: s.activeProjectId === id ? (s.projects.find(p => p.id !== id && !p.deleted)?.id || null) : s.activeProjectId
    })),
    restoreProject: (id) => set(s => ({ projects: s.projects.map(p => p.id === id ? { ...p, deleted: false } : p) })),
    purgeProject: (id) => set(s => ({
        projects: s.projects.filter(p => p.id !== id),
        activeProjectId: s.activeProjectId === id ? (s.projects.find(p => p.id !== id && !p.deleted)?.id || null) : s.activeProjectId
    })),

    addFolder: (name, parentId = null) => {
        const id = generateId()
        set(s => ({ folders: [...s.folders, { id, name, lastModified: Date.now(), deleted: false, parentId }] }))
        return id
    },
    deleteFolder: (id) => set(s => ({ folders: s.folders.map(f => f.id === id ? { ...f, deleted: true, lastModified: Date.now() } : f) })),
    restoreFolder: (id) => set(s => ({ folders: s.folders.map(f => f.id === id ? { ...f, deleted: false, lastModified: Date.now() } : f) })),
    purgeFolder: (id) => set(s => ({
        folders: s.folders.filter(f => f.id !== id),
        projects: s.projects.map(p => p.folderId === id ? { ...p, folderId: null } : p)
    })),
    renameFolder: (id, name) => set(s => ({ folders: s.folders.map(f => f.id === id ? { ...f, name, lastModified: Date.now() } : f) })),
    moveFolder: (folderId, parentId) => set(s => ({ folders: s.folders.map(f => f.id === folderId ? { ...f, parentId, lastModified: Date.now() } : f) })),

    setDashboardPreferences: (prefs) => set(s => ({ dashboardPrefs: { ...s.dashboardPrefs, ...prefs } })),
    setDashboardContext: (tab, folderId) => set({ dashboardTab: tab, dashboardFolderId: folderId }),

    setDocumentMode: (active) => set({ isDocumentMode: active }),
    setDocument: (id, totalPages, type, name) => set({
        documentId: id, documentType: type, documentName: name, totalPages, currentPage: 1, pagePaths: {}, paths: [], history: [[]], historyIndex: 0
    }),
    setPage: (page) => {
        const state = get()
        if (page < 1 || (state.totalPages > 0 && page > state.totalPages)) return

        const updatedPagePaths = { ...state.pagePaths, [state.currentPage]: state.paths }
        const newPaths = updatedPagePaths[page] || []

        set({
            currentPage: page,
            pagePaths: updatedPagePaths,
            paths: newPaths,
            history: [newPaths],
            historyIndex: 0,
            selectedIds: []
        })
    },
    nextPage: () => get().setPage(get().currentPage + 1),
    prevPage: () => get().setPage(get().currentPage - 1),
    focusDocument: () => {
        const state = get()
        set({
            scale: 0.8,
            panX: getWindowWidth() / (state.isSplitView ? 4 : 2),
            panY: getWindowHeight() / 2,
            canvasRotation: 0
        })
    },

    toggleSplitView: () => set(s => ({ isSplitView: !s.isSplitView })),
    setSplitRatio: (ratio) => set({ splitRatio: ratio }),
    updateOcr: (pathId, text) => set(s => ({ ocrIndex: { ...s.ocrIndex, [pathId]: text } })),

    saveToCloud: async (projectId, token, userId) => {
        const state = get()
        const project = state.projects.find((p: any) => p.id === projectId)
        if (!project) {
            console.warn("saveToCloud: Project not found:", projectId)
            return
        }

        // SECURITY: Throttle save requests
        const lastSave = saveThrottleMap.get(projectId)
        const now = Date.now()
        if (lastSave && now - lastSave < SAVE_THROTTLE_MS) {
            console.log("saveToCloud: Throttled, try again in", SAVE_THROTTLE_MS - (now - lastSave), "ms")
            return
        }
        saveThrottleMap.set(projectId, now)

        // SECURITY: Validate data size limits
        if (project.paths && project.paths.length > MAX_PATHS) {
            toast.error(`Too many paths (${project.paths.length}). Maximum is ${MAX_PATHS}.`)
            return
        }

        // Validate and sanitize paths
        const sanitizedPaths = (project.paths || []).slice(0, MAX_PATHS).map((path: Path) => ({
            ...path,
            points: (path.points || []).slice(0, MAX_POINTS_PER_PATH)
        }))

        set({ syncStatus: "saving" })
        try {
            const supabase = createAuthenticatedClient(token)

            // DEBUG: Log the userId being sent
            console.log("Cloud Sync - userId being sent:", userId)
            console.log("Cloud Sync - project.id:", project.id)

            // Include user_id for RLS policy compliance
            const { error: metaError, data: metaData } = await supabase.from('projects').upsert({
                id: project.id,
                user_id: userId || '', // Required for RLS
                title: (project.title || 'Untitled').slice(0, MAX_TITLE_LENGTH),
                folder_id: project.folderId,
                status: project.status,
                updated_at: new Date().toISOString()
            }, { onConflict: 'id' })

            if (metaError) {
                console.error("Cloud Sync - Projects upsert error:", metaError.message, metaError.code, metaError.details)
                console.error("Cloud Sync - userId sent was:", userId)
                throw metaError
            }

            const canvasData = {
                paths: sanitizedPaths,
                layers: (project.layers || []).slice(0, 100), // Limit layers
                documentId: project.documentId,
                pagePaths: project.pagePaths,
            }

            const { error: dataError } = await supabase.from('canvas_data').upsert({
                project_id: project.id,
                data: canvasData,
                updated_at: new Date().toISOString()
            }, { onConflict: 'project_id' })

            if (dataError) {
                console.error("Cloud Sync - Canvas data upsert error:", dataError.message, dataError.code, dataError.details)
                throw dataError
            }

            set({ syncStatus: "synced", lastSavedAt: Date.now() })
            get().setProjectStatus(projectId, "active")
        } catch (e: any) {
            console.error("Cloud Sync Error:", e?.message || e?.code || JSON.stringify(e) || "Unknown error")
            set({ syncStatus: "error" })
            toast.error(`Cloud sync failed: ${e?.message || "Unknown error"}`)
        }
    },

    loadFromCloud: async (projectId, token) => {
        const state = get()
        set({ syncStatus: "saving" })
        try {
            const supabase = createAuthenticatedClient(token)
            const { data: projectData, error: projError } = await supabase.from('projects').select('*').eq('id', projectId).single()
            if (projError) throw projError

            const { data: canvasDataVal, error: dataError } = await supabase.from('canvas_data').select('*').eq('project_id', projectId).single()
            if (dataError) throw dataError

            const data = canvasDataVal?.data || {}
            const loadedProject = {
                id: projectData.id,
                title: projectData.title,
                folderId: projectData.folder_id,
                status: projectData.status,
                lastModified: new Date(projectData.updated_at).getTime(),
                lastOpened: Date.now(),
                paths: data.paths || [],
                layers: data.layers || [],
                documentId: data.documentId || null,
                pagePaths: data.pagePaths || {},
                isSplitView: data.isSplitView || false,
                splitRatio: data.splitRatio || 0.5
            }

            const existingIdx = state.projects.findIndex(p => p.id === projectId)
            let newProjects = [...state.projects]
            if (existingIdx >= 0) newProjects[existingIdx] = { ...newProjects[existingIdx], ...loadedProject }
            else newProjects.push(loadedProject as any)

            set({ projects: newProjects })

            if (state.activeProjectId === projectId) {
                set({
                    paths: loadedProject.paths,
                    layers: loadedProject.layers as any,
                    isDocumentMode: !!loadedProject.documentId,
                    documentId: loadedProject.documentId,
                    pagePaths: loadedProject.pagePaths,
                    syncStatus: "synced"
                })
            } else {
                set({ syncStatus: "synced" })
            }
        } catch (e: any) {
            // Extract actual error details from Supabase errors
            const errorMsg = e?.message || e?.error?.message || e?.code || e?.hint || JSON.stringify(e) || "Unknown error"
            console.error("Cloud Load Error:", errorMsg, e)
            set({ syncStatus: "error" })
            toast.error(`Failed to load project: ${errorMsg}`)
        }
    },
    setSyncStatus: (status) => set({ syncStatus: status }),
})
