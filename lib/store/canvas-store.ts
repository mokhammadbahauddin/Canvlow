import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
// Note: CanvasState is defined locally below, not imported from types
import { createCanvasSlice, CanvasSlice } from "./slices/canvas-slice"
import { createInteractionSlice, InteractionSlice } from "./slices/interaction-slice"
import { createProjectSlice, ProjectSlice } from "./slices/project-slice"
import { createUISlice, UISlice } from "./slices/ui-slice"
import { idbStorage } from "./utils"

// Re-export common types and utilities for consumers
export * from "./types"
export * from "./utils"

// State Interface merger
export interface CanvasState extends CanvasSlice, InteractionSlice, ProjectSlice, UISlice { }

export const useCanvasStore = create<CanvasState>()(
  persist(
    (set, get, api) => ({
      ...createCanvasSlice(set, get, api),
      ...createInteractionSlice(set, get, api),
      ...createProjectSlice(set, get, api),
      ...createUISlice(set, get, api),
    }),
    {
      name: "canvas-storage",
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({
        folders: s.folders,
        uiTheme: s.uiTheme,
        activeProjectId: s.activeProjectId,
        dashboardPrefs: s.dashboardPrefs,
        projects: s.projects.map(p => ({
          ...p,
          paths: (p.paths || []).map(path => (path.type === "image" ? { ...path, src: "" } : path.type === "document" ? { ...path, fileSrc: "", attachedPaths: [] } : path))
        }))
      }),
    }
  )
)

// Expose store for testing (Testsprite/Playwright)
if (typeof window !== 'undefined' && (process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_TEST_MODE === 'true')) {
  (window as any).store = useCanvasStore
}
