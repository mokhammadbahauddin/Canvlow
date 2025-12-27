"use client"

import { useEffect } from "react"
import { toast } from "sonner"
import { useCanvasStore } from "@/lib/store/canvas-store"

export function ActionNotifier() {
  const lastAction = useCanvasStore(state => state.lastAction)

  useEffect(() => {
    if (lastAction?.type === "undo") {
      toast("Undone")
    } else if (lastAction?.type === "redo") {
      toast("Redone")
    }
  }, [lastAction])

  return null
}
