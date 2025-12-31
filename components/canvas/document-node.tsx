"use client"

import React, { useState, useEffect, useRef } from "react"
import { Document, Page, pdfjs } from "react-pdf"
import * as mammoth from "mammoth"
import { useCanvasStore, documentBinaryCache } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"
import { FileText, Loader2, AlertCircle, ZoomIn, ZoomOut, LayoutGrid, List as ListIcon, Maximize } from "lucide-react"

// Import react-pdf styles
import "react-pdf/dist/Page/TextLayer.css"
import "react-pdf/dist/Page/AnnotationLayer.css"

// Setup PDF worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`

interface DocumentNodeProps {
  path: any
  layerOpacity: number
}

export function DocumentNode({ path, layerOpacity }: DocumentNodeProps) {
  const {
    selectedIds, setSelectedIds, tool, setTool, hoveredId, setHoveredId,
    updatePath, addAttachedPath, color, strokeWidth,
    previousTool, setPreviousTool
  } = useCanvasStore()
  const [numPages, setNumPages] = useState<number>(0)
  const [docxContent, setDocxContent] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadProgress, setLoadProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [currentLocalPath, setCurrentLocalPath] = useState<any>(null)
  const [docScale, setDocScale] = useState(1)
  const [viewMode, setViewMode] = useState<"list" | "grid">("list")
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const pptxContainerRef = useRef<HTMLDivElement>(null)

  const isSelected = selectedIds.includes(path.id)
  const isHovered = hoveredId === path.id
  const [point] = path.points
  const width = path.width || 600
  const height = path.height || 800
  const rotation = path.rotation || 0

  const isDrawingTool = ["pen", "pencil", "marker"].includes(tool)
  const isConnectorTool = tool === "arrow" || tool === "line"

  useEffect(() => {
    const loadContent = async () => {
      setLoading(true)
      setError(null)
      try {
        let buffer = path.originalId ? documentBinaryCache.get(path.originalId) : null

        if (!buffer && path.fileSrc) {
          try {
            const res = await fetch(path.fileSrc)
            buffer = await res.arrayBuffer()
            if (path.originalId) documentBinaryCache.set(path.originalId, buffer)
          } catch (e) {
            // Auto-recovery failed, will show error state
          }
        }

        if (!buffer) throw new Error("File data expired. Please re-import.")

        if (path.fileType?.includes("officedocument.wordprocessingml.document") || path.fileType?.includes("msword")) {
          const result = await mammoth.convertToHtml({ arrayBuffer: buffer })
          setDocxContent(result.value)
        } else if (path.fileType?.includes("presentationml")) {
          const pptxPreview = await import("pptx-preview")
          if (pptxContainerRef.current) {
            pptxContainerRef.current.innerHTML = '<div class="flex items-center justify-center p-20 text-slate-400 animate-pulse">Parsing Presentation Data...</div>'
            const bufferCopy = buffer.slice(0)
            setTimeout(async () => {
              if (pptxContainerRef.current) {
                try {
                  pptxContainerRef.current.innerHTML = ''
                  const previewer = pptxPreview.init(pptxContainerRef.current, { mode: 'list', width: width - 40 })
                  await previewer.preview(bufferCopy)
                  const fixThemes = () => {
                    const slides = pptxContainerRef.current?.querySelectorAll('.pptx-preview-slide-wrapper, section')
                    slides?.forEach((s: any) => {
                      s.style.backgroundColor = 'white'
                      s.style.color = 'black'
                      s.style.marginBottom = '24px'
                      s.style.boxShadow = '0 10px 30px -10px rgba(0,0,0,0.3)'
                    })
                  }
                  fixThemes()
                  setTimeout(fixThemes, 500)
                } catch (e: any) { setError(`PPTX Error: ${e.message}`) }
              }
            }, 200)
          }
        }
      } catch (err: any) {
        // Error is displayed via UI state
        setError(err.message || "Failed to load document preview")
      } finally { setLoading(false) }
    }
    loadContent()
  }, [path.fileSrc, path.fileType, path.originalId, width])

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages)
    setLoading(false)
  }

  const getLocalCoords = (e: React.MouseEvent | React.TouchEvent) => {
    if (!contentRef.current) return { x: 0, y: 0 }
    const rect = contentRef.current.getBoundingClientRect()
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY
    return {
      x: (clientX - rect.left) + contentRef.current.scrollLeft,
      y: (clientY - rect.top) + contentRef.current.scrollTop
    }
  }

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    // Multi-touch guard
    if ("touches" in e && e.touches.length > 1) return

    if (isDrawingTool && isHovered) {
      e.stopPropagation()
      const coords = getLocalCoords(e)
      setCurrentLocalPath({
        id: Math.random().toString(36).substring(7),
        type: "path",
        points: [coords],
        color,
        strokeWidth: strokeWidth || 2,
        opacity: 1
      })
    }
  }

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    // Multi-touch guard: If 2 or more touches, ignore drawing to allow scrolling
    if ("touches" in e && e.touches.length > 1) {
      // If currently drawing, cancel it
      if (currentLocalPath) setCurrentLocalPath(null)
      return
    }

    if (currentLocalPath) {
      e.stopPropagation()
      const coords = getLocalCoords(e)
      setCurrentLocalPath((prev: any) => ({
        ...prev,
        points: [...prev.points, coords]
      }))
    }
  }

  const handleMouseUp = (e: React.MouseEvent | React.TouchEvent) => {
    if (currentLocalPath) {
      e.stopPropagation()
      addAttachedPath(path.id, currentLocalPath)
      setCurrentLocalPath(null)
    }
  }

  return (
    <foreignObject
      x={point.x}
      y={point.y}
      width={width}
      height={height}
      style={{
        transform: `rotate(${rotation}deg)`,
        transformOrigin: `${point.x}px ${point.y}px`,
        pointerEvents: "auto",
        overflow: "visible",
        zIndex: isSelected ? 100 : 1
      }}
    >
      <div
        ref={containerRef}
        className={cn(
          "relative flex flex-col bg-card rounded-xl shadow-2xl border-2 overflow-hidden transition-all duration-300",
          isSelected ? "border-primary ring-4 ring-primary/20" : isHovered ? "border-primary/50" : "border-border/50"
        )}
        style={{
          width: "100%",
          height: "100%",
          opacity: layerOpacity,
          cursor: isDrawingTool ? "crosshair" : "default"
        }}
        onMouseEnter={() => setHoveredId(path.id)}
        onMouseLeave={() => setHoveredId(null)}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchMove={handleMouseMove}
        onTouchEnd={handleMouseUp}
      >
        {/* Header Bar - The Drag Handle */}
        <div className="flex items-center justify-between px-4 py-2 bg-muted/80 backdrop-blur-md border-b shrink-0 cursor-grab active:cursor-grabbing group/header">
          <div className="flex items-center gap-2 truncate flex-1">
            <FileText className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold truncate max-w-[200px]" title={path.fileName}>{path.fileName || "Document"}</span>
          </div>

          {/* Document Controls */}
          <div className="flex items-center gap-1 opacity-0 group-hover/header:opacity-100 transition-opacity" onPointerDown={e => e.stopPropagation()}>
            {path.fileType?.includes("pdf") && (
              <>
                <div className="flex items-center bg-background/50 rounded-md border text-[10px] mr-2">
                  <button onClick={() => setDocScale(s => Math.max(0.5, s - 0.1))} className="p-1 hover:bg-background hover:text-primary transition-colors"><ZoomOut size={12} /></button>
                  <span className="w-8 text-center font-mono">{Math.round(docScale * 100)}%</span>
                  <button onClick={() => setDocScale(s => Math.min(3, s + 0.1))} className="p-1 hover:bg-background hover:text-primary transition-colors"><ZoomIn size={12} /></button>
                </div>

                <button
                  onClick={() => setViewMode(v => v === "list" ? "grid" : "list")}
                  className={cn("p-1.5 rounded-md hover:bg-background transition-colors", viewMode === "grid" ? "text-primary bg-background/50" : "text-muted-foreground")}
                  title={viewMode === "list" ? "Switch to Grid View" : "Switch to List View"}
                >
                  {viewMode === "list" ? <LayoutGrid size={14} /> : <ListIcon size={14} />}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Content Area - Instant Interaction */}
        <div
          ref={contentRef}
          data-ui="true"
          className={cn(
            "relative flex-1 overflow-auto bg-[#fafafa] p-4 scrollbar-thin cursor-text pointer-events-auto select-text",
            viewMode === "grid" ? "flex flex-row flex-wrap content-start items-start justify-center gap-4" : "flex flex-col"
          )}
        >
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-card/60 backdrop-blur-sm gap-4 z-10 transition-all">
              <div className="relative w-16 h-16 flex items-center justify-center">
                <Loader2 className="w-full h-full animate-spin text-primary/20" />
                <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-primary">
                  {loadProgress > 0 ? `${Math.round(loadProgress)}%` : ""}
                </div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-[10px] font-bold text-primary animate-pulse uppercase tracking-widest">Loading Document</span>
                <div className="w-32 h-1 bg-primary/10 rounded-full overflow-hidden">
                  <div className="h-full bg-primary transition-all duration-300" style={{ width: `${loadProgress}%` }} />
                </div>
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center gap-4 bg-red-50/50">
              <AlertCircle className="w-12 h-12 text-red-500 opacity-50" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-red-900">Preview Unavailable</p>
                <p className="text-[10px] text-red-700/70 leading-relaxed uppercase tracking-tight">{error}</p>
              </div>
            </div>
          )}

          {/* Local SVG Drawing Layer */}
          <div className="absolute inset-0 pointer-events-none" style={{ minHeight: "100%", width: "100%", zIndex: 5 }}>
            <svg className="absolute inset-0 w-full h-full overflow-visible">
              {path.attachedPaths?.map((lp: any) => (
                <path
                  key={lp.id}
                  d={lp.points.reduce((acc: string, pt: any, i: number) => i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`, "")}
                  stroke={lp.color} strokeWidth={lp.strokeWidth} fill="none" strokeLinecap="round" strokeLinejoin="round"
                />
              ))}
              {currentLocalPath && (
                <path
                  d={currentLocalPath.points.reduce((acc: string, pt: any, i: number) => i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`, "")}
                  stroke={currentLocalPath.color} strokeWidth={currentLocalPath.strokeWidth} fill="none" strokeLinecap="round" strokeLinejoin="round"
                />
              )}
            </svg>
          </div>

          {path.fileType?.includes("pdf") ? (
            <div className={cn("min-h-full relative transition-all duration-300", viewMode === "list" ? "flex flex-col items-center gap-4" : "contents")}>
              <Document
                file={path.fileSrc}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadProgress={({ loaded, total }) => setLoadProgress((loaded / total) * 100)}
                loading={<div className="h-96" />}
                className={cn(viewMode === "grid" && "contents")}
              >
                {Array.from(new Array(numPages), (el, index) => (
                  <div
                    key={`page_${index + 1}`}
                    className={cn(
                      "bg-white transition-all duration-300 hover:shadow-xl relative group/page",
                      viewMode === "list" ? "shadow-md mb-4" : "shadow-sm hover:z-10 rounded-lg overflow-hidden"
                    )}
                  >
                    <Page
                      pageNumber={index + 1}
                      width={viewMode === "list" ? (width - 48) * docScale : 150 * docScale}
                      renderAnnotationLayer={false}
                      renderTextLayer={viewMode === "list"} // Disable text layer in grid for performance
                      className="transition-transform"
                    />
                    {viewMode === "grid" && (
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[9px] font-bold py-1 text-center opacity-0 group-hover/page:opacity-100 transition-opacity">
                        Page {index + 1}
                      </div>
                    )}
                  </div>
                ))}
              </Document>
            </div>
          ) : path.fileType?.includes("presentationml") ? (
            <div className="flex-1 min-h-full pb-12">
              <div ref={pptxContainerRef} className="office-viewer-pptx w-full h-auto overflow-visible" />
            </div>
          ) : docxContent ? (
            <div className="prose prose-sm max-w-none text-black selection:bg-primary/30 relative" dangerouslySetInnerHTML={{ __html: docxContent }} />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-4">
              <FileText className="w-12 h-12 opacity-20" />
              <p className="text-sm italic">No Preview</p>
            </div>
          )}
        </div>
      </div>
    </foreignObject>
  )
}