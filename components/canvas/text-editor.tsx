"use client"

import { useCanvasStore, Path } from "@/lib/store/canvas-store"
import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

export function TextEditor() {
  const { editingId, paths, updatePath, setEditingId, panX, panY, scale } = useCanvasStore()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [value, setValue] = useState("")

  const editingPath = paths.find((p: Path) => p.id === editingId)

  useEffect(() => {
    if (editingPath) {
      const isNew = editingPath.text === "Type something..." || editingPath.text === "New Note"
      setValue(isNew ? "" : (editingPath.text || ""))

      // Focus faster
      const timer = setTimeout(() => {
        textareaRef.current?.focus()
        if (!isNew) textareaRef.current?.select()
      }, 10)
      return () => clearTimeout(timer)
    }
  }, [editingId, editingPath])

  if (!editingId || !editingPath) return null

  const [point] = editingPath.points
  const isSticky = editingPath.type === "sticky"

  // Precise placement logic
  const x = point.x * scale + panX
  const y = point.y * scale + panY
  const width = (editingPath.width || 200) * scale
  const height = (editingPath.height || 100) * scale

  const handleBlur = () => {
    // If empty, revert to default or delete? Let's keep it but update text.
    updatePath(editingId, { text: value.trim() === "" ? (isSticky ? "New Note" : "Text") : value })
    setEditingId(null)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleBlur()
    }
    if (e.key === "Escape") {
      setEditingId(null)
    }
  }

  return (
    <div
      className="fixed z-[2000] pointer-events-none"
      style={{
        left: x,
        top: y,
        width: isSticky ? width : 'auto',
        minWidth: isSticky ? width : 200 * scale,
        height: height,
      }}
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={isSticky ? "Write note..." : "Type text..."}
        className={cn(
          "w-full h-full backdrop-blur-md font-bold text-center border-2 border-indigo-500 rounded-lg resize-none outline-none p-4 pointer-events-auto shadow-2xl transition-all",
          isSticky ? "shadow-indigo-500/20" : "bg-transparent border-dashed"
        )}
        style={{
          fontSize: `${(editingPath.fontSize || (isSticky ? 14 : 24)) * scale}px`,
          color: isSticky ? "#18181b" : (editingPath.color === "currentColor" ? "white" : editingPath.color),
          backgroundColor: isSticky ? editingPath.color : "rgba(255,255,255,0.05)",
        }}
      />
    </div>
  )
}
