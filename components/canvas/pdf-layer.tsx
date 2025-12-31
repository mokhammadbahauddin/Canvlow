"use client"

import { useState, useEffect } from "react"
import { pdfjs, Document, Page } from "react-pdf"
import "react-pdf/dist/Page/TextLayer.css"
import "react-pdf/dist/Page/AnnotationLayer.css"
import { documentBinaryCache, useCanvasStore } from "@/lib/store/canvas-store"

// Set up worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`

interface PDFLayerProps {
  documentId: string | null
  pageNumber: number
}

export default function PDFLayer({ documentId, pageNumber }: PDFLayerProps) {
  const [file, setFile] = useState<string | null>(null)

  useEffect(() => {
    let url: string | null = null
    const loadFile = async () => {
      if (documentId) {
        let data = documentBinaryCache.get(documentId)

        if (!data) {
          const { getDocFromDB } = await import("@/lib/store/canvas-store")
          const dbData = await getDocFromDB(documentId)
          data = dbData || undefined
          if (data) documentBinaryCache.set(documentId, data)
        }

        if (data) {
          const blob = new Blob([data], { type: 'application/pdf' })
          url = URL.createObjectURL(blob)
          setFile(url)
        }
      }
    }
    loadFile()
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [documentId])

  if (!file) return null

  return (
    <div className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0 bg-white shadow-[0_0_100px_rgba(0,0,0,0.2)] min-w-[1000px] min-h-[1414px] flex items-center justify-center">
      <Document
        file={file}
        onLoadSuccess={({ numPages }) => {
          // Set total pages if not already set
          if (useCanvasStore.getState().totalPages === 0) {
            useCanvasStore.setState({ totalPages: numPages })
          }
        }}
        onLoadError={() => { }} // Errors handled at document import level
        loading={<div className="w-[1000px] h-[1414px] bg-white flex flex-col items-center justify-center gap-4 border-2 border-dashed border-border"><div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin" /><span className="text-sm font-black uppercase tracking-widest opacity-20">Initializing Document...</span></div>}
      >
        <Page
          pageNumber={pageNumber}
          width={1000}
          renderTextLayer={false}
          renderAnnotationLayer={false}
          className="shadow-2xl"
          onRenderSuccess={() => { }} // Page rendered successfully
        />
      </Document>
    </div>
  )
}
