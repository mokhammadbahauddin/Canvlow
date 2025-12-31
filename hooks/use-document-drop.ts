"use client"

import { useCallback } from "react"
import { useCanvasStore, documentBinaryCache } from "@/lib/store/canvas-store"

interface UseDocumentDropProps {
  getCanvasCoords: (x: number, y: number) => { x: number; y: number }
}

export function useDocumentDrop({ getCanvasCoords }: UseDocumentDropProps) {
  const addDocument = useCanvasStore((state) => state.addDocument)
  const updatePath = useCanvasStore((state) => state.updatePath)

  const onDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const files = Array.from(e.dataTransfer.files)
    const coords = getCanvasCoords(e.clientX, e.clientY)

    for (const file of files) {
      const isPDF = file.type === "application/pdf"
      const isDOCX = file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      const isPPTX = file.type === "application/vnd.openxmlformats-officedocument.presentationml.presentation"

      if (isPDF || isDOCX || isPPTX) {
        const reader = new FileReader()
        reader.onload = (event) => {
          const buffer = event.target?.result as ArrayBuffer
          const fileId = `binary-${Math.random().toString(36).substring(7)}`
          
          documentBinaryCache.set(fileId, buffer)
          const previewUrl = URL.createObjectURL(new Blob([buffer], { type: file.type }))
          
          addDocument(coords, previewUrl, file.name, file.type, undefined, fileId)
        }
        reader.readAsArrayBuffer(file)
      }
    }
  }, [getCanvasCoords, addDocument, updatePath])

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = "copy"
  }, [])

  return { onDrop, onDragOver }
}
