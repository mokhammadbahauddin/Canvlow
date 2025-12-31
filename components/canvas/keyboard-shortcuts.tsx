"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { Keyboard, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { useTheme } from "next-themes"

export function KeyboardShortcuts() {
  const { panelPositions, setPanelPosition } = useCanvasStore()
  const { theme, setTheme } = useTheme()
  const [show, setShow] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  // Local state for instant smooth dragging
  const [localBtnPos, setLocalBtnPos] = useState({ x: 44, y: 800 })
  const popupPos = panelPositions["shortcuts"] || { x: 160, y: -220 }
  const [isDraggingPopup, setIsDraggingPopup] = useState(false)

  useEffect(() => {
    if (panelPositions["shortcuts-btn"]) {
      setLocalBtnPos(panelPositions["shortcuts-btn"])
    } else {
      setLocalBtnPos({ x: 44, y: window.innerHeight - 44 })
    }
  }, [panelPositions])

  const handleDragStart = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-action="true"]')) return

    setIsDragging(true)
    const startX = e.clientX - localBtnPos.x
    const startY = e.clientY - localBtnPos.y

    const onMove = (m: MouseEvent) => {
      setLocalBtnPos({ x: m.clientX - startX, y: m.clientY - startY })
    }
    const onUp = (m: MouseEvent) => {
      setIsDragging(false)
      setPanelPosition("shortcuts-btn", m.clientX - startX, m.clientY - startY)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  // Calculate the best initial Y offset based on button position
  const getInitialOffsets = () => {
    if (typeof window === 'undefined') return { x: 0, y: 0 }
    
    const margin = 20
    const panelW = 320
    const panelH = 400
    
    let offX = 0
    let offY = 0

    // Vertical Offset
    if (localBtnPos.y > window.innerHeight / 2) {
      offY = -220 // Spawn above
    } else {
      offY = 220 // Spawn below
    }

    // Horizontal Safety: If too close to left/right
    if (localBtnPos.x < panelW / 2 + margin) {
      offX = (panelW / 2 + margin) - localBtnPos.x
    } else if (localBtnPos.x > window.innerWidth - panelW / 2 - margin) {
      offX = (window.innerWidth - panelW / 2 - margin) - localBtnPos.x
    }

    // Vertical Safety: Ensure not clipping top/bottom
    const absY = localBtnPos.y + offY
    if (absY < panelH / 2 + margin) {
      offY = (panelH / 2 + margin) - localBtnPos.y
    } else if (absY > window.innerHeight - panelH / 2 - margin) {
      offY = (window.innerHeight - panelH / 2 - margin) - localBtnPos.y
    }

    return { x: offX, y: offY }
  }

  const handleDragPopup = (e: React.MouseEvent) => {
    e.stopPropagation()
    const target = e.target as HTMLElement
    if (target.closest('button')) return
    
    setIsDraggingPopup(true)
    const startX = e.clientX - popupPos.x
    const startY = e.clientY - popupPos.y

    const onMove = (m: MouseEvent) => {
      setPanelPosition("shortcuts", m.clientX - startX, m.clientY - startY)
    }
    const onUp = () => {
      setIsDraggingPopup(false)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "/") {
        e.preventDefault()
        if (!show && !panelPositions["shortcuts"]) {
          const offsets = getInitialOffsets()
          setPanelPosition("shortcuts", offsets.x, offsets.y)
        }
        setShow(!show)
      }

      if (e.altKey && e.key.toLowerCase() === "d") {
        e.preventDefault()
        setTheme(theme === "dark" ? "light" : "dark")
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [show, panelPositions, localBtnPos, theme, setTheme])

  const initialOffsets = useMemo(() => getInitialOffsets(), [localBtnPos, show])

  const handleToggle = () => {
    if (!show && !panelPositions["shortcuts"]) {
      setPanelPosition("shortcuts", 160, -220)
    }
    setShow(!show)
  }

  return (
    <>
      <div 
        className={cn(
          "fixed z-[100] select-none touch-none flex items-center justify-center transition-all duration-300",
          !isDragging && "duration-700 cubic-bezier(0.19, 1, 0.22, 1)",
          isDragging ? "cursor-grabbing scale-110 rotate-3" : "cursor-grab hover:scale-105"
        )}
        style={{ left: localBtnPos.x, top: localBtnPos.y, transform: "translate(-50%, -50%)" }}
        onMouseDown={handleDragStart}
        data-ui="true"
      >
        <div className={cn(
          "p-2 rounded-full bg-background/40 backdrop-blur-xl border border-white/10 shadow-2xl transition-all relative group",
          isDragging ? "shadow-indigo-500/20 ring-2 ring-indigo-500/50" : "hover:border-indigo-500/30"
        )}>
          {/* DRAG HALO - Circles Only */}
          <div className="absolute inset-0 rounded-full border-2 border-dashed border-indigo-500/0 group-hover:border-indigo-500/20 transition-all pointer-events-none" />
          
          <div data-action="true">
            <button
              onClick={handleToggle}
              className={cn(
                "w-10 h-10 rounded-full pro-panel shadow-2xl flex items-center justify-center btn-pro transition-all",
                show ? "tool-active-glow" : "text-foreground/50 hover:text-foreground"
              )}
              title="Shortcuts (Cmd+/)"
            >
              <Keyboard size={18} />
            </button>
          </div>
        </div>

        {show && (
          <div 
            onMouseDown={handleDragPopup}
            data-is-popup="true"
            className={cn(
              "absolute z-[1200] pro-panel p-6 w-80 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] border border-border bg-background/95 animate-in zoom-in-95 duration-200",
              !isDraggingPopup && "transition-all duration-500",
              isDraggingPopup ? "cursor-grabbing scale-95 opacity-90" : "cursor-grab"
            )}
            style={{
              left: popupPos.x,
              top: popupPos.y,
              transform: 'translate(-50%, -50%)'
            }}
          >
            <div className="flex items-center justify-between mb-6 pb-2 border-b border-border pointer-events-none">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-foreground/20 uppercase tracking-[0.3em]">Studio Reference</span>
                <span className="text-xs font-bold text-foreground uppercase tracking-widest">Keymap</span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setShow(false) }}
                className="w-8 h-8 rounded-full hover:bg-foreground/5 flex items-center justify-center text-foreground/40 hover:text-foreground transition-colors pointer-events-auto"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 pointer-events-none">
              {[
                { label: "Undo", kbd: "Cmd+Z" },
                { label: "Redo", kbd: "Cmd+Shift+Z" },
                { label: "Pan Canvas", kbd: "Space (Hold)" },
                { label: "Zoom", kbd: "Ctrl + Scroll" },
                { label: "Theme", kbd: "Alt+D" },
                { label: "Search", kbd: "Cmd+K" },
                { label: "Deselect", kbd: "Esc" },
                { label: "Delete", kbd: "Del" },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-foreground/40 uppercase tracking-wider">{item.label}</span>
                  <kbd className="px-2 py-1 text-[10px] font-mono font-bold text-indigo-500 bg-foreground/5 border border-border rounded-md shadow-inner">
                    {item.kbd}
                  </kbd>
                </div>
              ))}
            </div>
            
            <div className="mt-6 w-full h-1 bg-foreground/5 rounded-full opacity-40" />
          </div>
        )}
      </div>
      {show && <div className="fixed inset-0 z-[90] bg-background/5 backdrop-blur-[1px]" onClick={() => setShow(false)} />}
    </>
  )
}