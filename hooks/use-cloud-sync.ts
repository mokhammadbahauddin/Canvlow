"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@clerk/nextjs"
import { useCanvasStore, Project } from "@/lib/store/canvas-store"
import { createAuthenticatedClient } from "@/lib/supabase"
import { toast } from "sonner"

export function useCloudSync() {
    const { isSignedIn, getToken, userId } = useAuth()
    const { setSyncStatus, projects, dashboardPrefs } = useCanvasStore()
    const [hasSynced, setHasSynced] = useState(false)

    // Sync Projects List on Mount / Auth Change
    useEffect(() => {
        if (!isSignedIn || !userId || hasSynced) return

        const syncProjects = async () => {
            const token = await getToken()
            if (!token) return

            setSyncStatus("saving") // Show loading state (resuing 'saving' for now or add 'loading')

            try {
                const supabase = createAuthenticatedClient(token)

                // Fetch Projects Metadata
                const { data: cloudProjects, error } = await supabase
                    .from('projects')
                    .select('*')
                    .order('updated_at', { ascending: false })

                if (error) throw error

                if (cloudProjects) {
                    // Update Store
                    // Strategy: Merge. Cloud is source of truth for existence. Update local properties.
                    // If local has project not in cloud: it's a new local project (keep it).
                    // If cloud has project not in local: add it (as 'cloud-only' placeholder? No, we need to be able to open it).
                    // Since we split data into 'canvas_data', we can't fully load them yet.
                    // We need to modify 'projects' store to allow "lazy" projects (where paths=[] until opened).

                    const store = useCanvasStore.getState()
                    const existingMap = new Map(store.projects.map((p: Project) => [p.id, p]))

                    const mergedProjects = [...store.projects]

                    cloudProjects.forEach((cp: any) => {
                        const local = existingMap.get(cp.id)
                        if (local) {
                            // Update metadata if cloud is newer?
                            // For now, let's just assume cloud metadata is valid.
                            // But we don't want to wipe local paths if we haven't loaded them.
                            // Actually, local might have unsaved changes?
                            // MVP: Update title/status from cloud.
                            const idx = mergedProjects.findIndex((p: Project) => p.id === cp.id)
                            if (idx >= 0) {
                                mergedProjects[idx] = {
                                    ...mergedProjects[idx],
                                    title: cp.title,
                                    folderId: cp.folder_id,
                                    status: cp.status,
                                    lastModified: new Date(cp.updated_at).getTime()
                                    // thumbnail: cp.thumbnail_url // Not in store type yet
                                }
                            }
                        } else {
                            // New from Cloud
                            mergedProjects.push({
                                id: cp.id,
                                title: cp.title,
                                folderId: cp.folder_id,
                                status: cp.status || 'active',
                                lastModified: new Date(cp.updated_at).getTime(),
                                lastOpened: 0,
                                paths: [], // Empty initially - will load on open via loadFromCloud
                                layers: [],
                                isCloudPlaceholder: true, // We might need to add this flag to store types?
                                // Or we just rely on loadFromCloud checking if paths is empty? 
                                // But a new project is also empty.
                                // We'll rely on loadFromCloud being called on open.
                            } as any)
                        }
                    })

                    useCanvasStore.setState({ projects: mergedProjects })
                }
                setSyncStatus("synced")
                setHasSynced(true)
            } catch (e: any) {
                // Extract actual error message from Supabase errors
                const errorMessage = e?.message || e?.error?.message || e?.code || "Unknown error"
                console.error("Sync Error:", errorMessage, e)
                setSyncStatus("error")
                toast.error(`Failed to sync projects: ${errorMessage}`)
            }
        }

        syncProjects()
    }, [isSignedIn, getToken, userId, hasSynced, setSyncStatus])

    return null
}
