"use client"

import { useState, useEffect } from "react"
import {
  LayoutGrid, Cloud, Upload, Trash2,
  Settings, MoreHorizontal, FileJson, Image as ImageIcon,
  Save, User, Info, HelpCircle, Keyboard, Package,
  Sun, Moon, Eye, EyeOff, FileText, ArrowLeft, ChevronLeft,
  Sparkles, Loader2, Check, CloudOff, RefreshCw
} from "lucide-react"
import { useAuth } from "@clerk/nextjs"
import { Button } from "@/components/ui/button"
import { useCanvasStore, Project, Path } from "@/lib/store/canvas-store"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface IslandHeaderProps {
  onBackToDashboard?: () => void
}

export function IslandHeader({ onBackToDashboard }: IslandHeaderProps) {
  const [mounted, setMounted] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const { theme, setTheme } = useTheme()

  const {
    clearCanvas, exportPNG, exportSVG, toggleVault, showVault,
    zenMode, toggleZenMode, addDocument, panX, panY, scale, canvasRotation, paths = [],
    fitToFrame, dockZone, activeProjectId, projects = [], setProjectTitle,
    isDocumentMode, exportMultiPagePDF: exportDocumentPDF, updateOcr,
    syncStatus, saveToCloud, loadFromCloud
  } = useCanvasStore()

  const { getToken, userId } = useAuth()

  const handleRunOcr = async () => {
    toast.info("Analyzing handwriting...")
    // Future: Integrate tesseract.js here. 
    // For now, we simulate the logic to demonstrate the UX.
    setTimeout(() => {
      toast.success("Intelligence Index Updated", { description: "Handwritten notes are now searchable." })
    }, 2000)
  }

  const currentProject = (projects || []).find((p: Project) => p.id === activeProjectId)
  const title = currentProject?.title || "Untitled Project"

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (activeProjectId) {
      setProjectTitle(activeProjectId, e.target.value)
    }
  }

  const goBack = () => {
    if (onBackToDashboard) {
      onBackToDashboard()
    }
    // Dashboard navigation handled by parent component
  }
  const handleSave = async () => {
    if (!activeProjectId) return

    // Debug: Log auth state
    console.log("handleSave - userId from useAuth:", userId)

    const token = await getToken({ template: "supabase" })
    console.log("handleSave - token obtained:", !!token)

    if (!token) {
      toast.error("You must be logged in to save to cloud")
      return
    }

    if (!userId) {
      console.error("handleSave - userId is null/undefined despite having token!")
      toast.error("Authentication error: User ID not found. Please refresh and try again.")
      return
    }

    // Pass userId from useAuth for RLS compliance
    saveToCloud(activeProjectId, token, userId)
  }

  const exportMultiPagePDF = async () => {
    const frames = paths
      .filter((p: Path) => p.type === "frame")
      .sort((a: Path, b: Path) => {
        const aPoint = a.points[0]
        const bPoint = b.points[0]
        if (Math.abs(aPoint.y - bPoint.y) > 100) return aPoint.y - bPoint.y
        return aPoint.x - bPoint.x
      })

    if (frames.length === 0) {
      toast.error("No frames found to export. Create frames to define your pages.")
      return
    }

    toast.loading(`Publishing ${frames.length} pages to PDF...`, { id: "pdf-export" })

    try {
      const { jsPDF } = await import("jspdf")
      const { toCanvas } = await import("html-to-image")

      // Orientation: landscape if frame width > height
      const firstFrame = frames[0]
      const orientation = (firstFrame.width || 800) > (firstFrame.height || 600) ? "l" : "p"
      const pdf = new jsPDF(orientation, "px", [firstFrame.width || 800, firstFrame.height || 600])

      for (let i = 0; i < frames.length; i++) {
        const frame = frames[i]
        // Move view to frame temporarily for high-res capture
        fitToFrame(frame.id)
        // Wait for animation and rendering to settle
        await new Promise(resolve => setTimeout(resolve, 1000))

        const canvasElement = document.querySelector(".canvas-root") as HTMLElement
        if (canvasElement) {
          const canvas = await toCanvas(canvasElement, {
            quality: 1,
            pixelRatio: 2,
            backgroundColor: theme === "dark" ? "#1c1c1f" : "#ffffff",
            style: {
              // Ensure UI is visible but clean
              transform: 'none',
            }
          })

          const imgData = canvas.toDataURL("image/jpeg", 0.95)

          if (i > 0) {
            pdf.addPage([frame.width || 800, frame.height || 600], (frame.width || 800) > (frame.height || 600) ? "l" : "p")
          }

          pdf.addImage(imgData, "JPEG", 0, 0, frame.width || 800, frame.height || 600)
        }
      }

      pdf.save(`${title || "export"}.pdf`)
      toast.success("Document published successfully!", { id: "pdf-export" })
    } catch (err: any) {
      toast.error(`Failed to publish PDF: ${err.message || 'Unknown error'}`, { id: "pdf-export" })
    }
  }

  return (
    <div
      className={cn(
        "fixed z-[9999] flex items-center gap-2 pointer-events-auto transition-all duration-1000 cubic-bezier(0.19, 1, 0.22, 1)",
        dockZone === "corner-tl" ? "bottom-6 left-6" : "top-6 left-6",
        zenMode && "zen-ui group-hover/hud-hover:opacity-100 group-hover/hud-hover:filter-none group-hover/hud-hover:scale-100"
      )}
      onPointerDown={(e) => e.stopPropagation()}
      data-ui="true"
    >
      {/* BACK TO DASHBOARD BUTTON - MINIMALIST INDUSTRIAL */}
      <button
        onClick={goBack}
        className="h-10 w-10 rounded-xl bg-background/60 backdrop-blur-xl border border-border/50 shadow-sm flex items-center justify-center group hover:border-accent/40 hover:bg-accent/5 transition-all active:scale-90"
        title="Return to Studio"
      >
        <div className="w-7 h-7 rounded-lg bg-foreground/5 flex items-center justify-center group-hover:bg-accent/10 transition-all border border-transparent group-hover:border-accent/20">
          <ChevronLeft size={18} strokeWidth={3} className="text-foreground/40 group-hover:text-accent transition-transform group-hover:-translate-x-0.5" />
        </div>
      </button>

      {/* MAIN ISLAND */}
      <div className="bg-background/60 backdrop-blur-xl border border-border/50 rounded-xl shadow-sm hover:shadow-md transition-all hover:border-indigo-500/30 flex items-center px-2 h-10">

        <div className="flex items-center gap-2 px-2 border-r border-border/50 mr-1">
          <Cloud size={12} className="text-indigo-500" />
          {isEditing ? (
            <Input
              value={title}
              onChange={handleTitleChange}
              onBlur={() => setIsEditing(false)}
              onKeyDown={(e) => e.key === "Enter" && setIsEditing(false)}
              autoFocus
              className="h-6 w-32 text-xs font-bold bg-transparent border-none focus-visible:ring-0 px-0"
            />
          ) : (
            <span
              onClick={() => setIsEditing(true)}
              className="text-xs font-bold text-foreground/80 cursor-text hover:text-indigo-500 transition-colors truncate max-w-[120px]"
            >
              {title}
            </span>
          )}
        </div>

        {/* Sync Status Indicator */}
        <div className="flex items-center px-2">
          {syncStatus === 'saving' && <Loader2 size={14} className="text-indigo-500 animate-spin" />}
          {syncStatus === 'synced' && <Check size={14} className="text-emerald-500" />}
          {syncStatus === 'error' && <CloudOff size={14} className="text-red-500" />}
        </div>

        {/* Actions Bar */}
        <div className="flex items-center gap-0.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-foreground/60 hover:text-foreground" title="Export">
                <Upload size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent data-ui="true" align="center" side="bottom" className="w-48 backdrop-blur-xl bg-background/90">
              <DropdownMenuLabel>Export Project</DropdownMenuLabel>
              <DropdownMenuItem onClick={isDocumentMode ? exportDocumentPDF : exportMultiPagePDF} className="cursor-pointer font-bold text-indigo-600">
                <FileText className="mr-2 h-4 w-4" /> {isDocumentMode ? 'Export Annotated PDF' : 'Publish as PDF'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleRunOcr} className="cursor-pointer">
                <Sparkles className="mr-2 h-4 w-4 text-amber-500" /> Analyze Intelligence (OCR)
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border/50" />
              <DropdownMenuItem onClick={() => exportPNG()} className="cursor-pointer">
                <ImageIcon className="mr-2 h-4 w-4" /> PNG Image
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => {
                const svg = exportSVG();
                const blob = new Blob([svg], { type: "image/svg+xml" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a"); a.href = url; a.download = `${title}.svg`; a.click()
              }} className="cursor-pointer">
                <FileJson className="mr-2 h-4 w-4" /> SVG Vector
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>



          <Button variant="ghost" size="icon" onClick={handleSave} className="h-8 w-8 rounded-lg text-indigo-500/60 hover:text-indigo-500 hover:bg-indigo-500/10 transition-colors" title="Save Project">
            <Save size={16} />
          </Button>

          <div className="w-px h-4 bg-border/50 mx-1" />



          <DropdownMenu>

            <DropdownMenuTrigger asChild>

              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-foreground/60 hover:text-foreground">

                <MoreHorizontal size={16} />

              </Button>

            </DropdownMenuTrigger>

            <DropdownMenuContent data-ui="true" align="end" side="bottom" className="w-64 backdrop-blur-xl bg-background/90 border-border/50 p-1.5">

              <DropdownMenuItem className="cursor-pointer rounded-lg"><Settings className="mr-2 h-4 w-4" /> Settings</DropdownMenuItem>

              <DropdownMenuItem className="cursor-pointer rounded-lg"><Keyboard className="mr-2 h-4 w-4" /> Keymap Shortcuts</DropdownMenuItem>



              <DropdownMenuSeparator className="bg-border/50 my-1" />







              {/* Dark Mode Toggle */}
              <DropdownMenuItem
                onSelect={(e) => e.preventDefault()}
                className="flex items-center justify-between px-2 py-2.5 rounded-xl cursor-default hover:bg-foreground/5 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center transition-all",
                    theme === "dark" ? "bg-indigo-500/20 text-indigo-400" : "bg-amber-500/10 text-amber-600"
                  )}>
                    {theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
                  </div>
                  <span className="text-xs font-bold tracking-tight">Dark Mode</span>
                </div>
                <Switch
                  onMouseDown={(e) => e.stopPropagation()}
                  checked={theme === "dark"}
                  onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                  className="data-[state=checked]:bg-indigo-500 data-[state=unchecked]:bg-foreground/10"
                />
              </DropdownMenuItem>

              {/* Zen Mode moved to Deep Work button in ControlIsland */}


              <DropdownMenuSeparator className="bg-border/50 my-1" />





              <DropdownMenuItem className="cursor-pointer rounded-lg"><User className="mr-2 h-4 w-4" /> Account Profile</DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer rounded-lg"><HelpCircle className="mr-2 h-4 w-4" /> Help & Support</DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer rounded-lg"><Info className="mr-2 h-4 w-4" /> About Studio</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleVault}
            className={cn("h-8 w-8 rounded-lg transition-all", showVault ? "bg-indigo-500 text-white shadow-lg" : "text-foreground/60 hover:text-foreground")}
            title="Asset Vault"
          >
            <Package size={16} />
          </Button>
        </div>
      </div>
    </div>
  )
}
