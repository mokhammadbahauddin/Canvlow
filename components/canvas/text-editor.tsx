"use client"

import { useCanvasStore } from "@/lib/store/canvas-store"
import { useEffect, useRef, useState } from "react"

export function TextEditor() {
  const { editingId, paths, updatePath, setEditingId, panX, panY, scale } = useCanvasStore()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [value, setValue] = useState("")

  const editingPath = paths.find((p) => p.id === editingId)

  useEffect(() => {
    if (editingPath) {
      setValue(editingPath.text || "")
      setTimeout(() => {
        textareaRef.current?.focus()
        textareaRef.current?.select()
      }, 50)
    }
  }, [editingId, editingPath])

  if (!editingId || !editingPath) return null

  const [point] = editingPath.points
  const x = point.x * scale + panX
  const y = point.y * scale + panY
  const width = (editingPath.width || 200) * scale
  const height = (editingPath.height || 100) * scale

  const handleBlur = () => {
    updatePath(editingId, { text: value })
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
      className="fixed z-[200] pointer-events-none"
      style={{
        left: x,
        top: y,
        width: width,
        height: height,
      }}
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="w-full h-full bg-white/10 backdrop-blur-md text-zinc-900 font-medium text-center border-2 border-blue-500 rounded-lg resize-none outline-none p-4 pointer-events-auto"
        style={{
          fontSize: `${(editingPath.fontSize || 14) * scale}px`,
          color: editingPath.type === "sticky" ? "#18181b" : "#e4e4e7",
          backgroundColor: editingPath.type === "sticky" ? editingPath.color : "transparent",
        }}
      />
    </div>
  )
}
