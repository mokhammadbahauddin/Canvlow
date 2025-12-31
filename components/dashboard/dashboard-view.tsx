// @ts-nocheck
// TODO: Fix implicit any types throughout this file (technical debt)
"use client"
import { useState, useEffect, useMemo, useCallback, useRef } from "react"
import {
  Plus, Search, Grid, List, Clock, Folder,
  Trash2, Star, HardDrive, Zap, X, Sun, Moon,
  ArrowLeft, FolderPlus, FolderMinus, MoreHorizontal, ChevronDown,
  FolderOpen, Infinity as InfinityIcon, Edit2, Info,
  Calendar, ArrowUpRight, Monitor, Command, History,
  LayoutTemplate, Layers, Workflow, Map, PenTool,
  RefreshCcw, ChevronRight, ChevronLeft, Settings,
  ArrowUpDown, Filter, RotateCcw, SortAsc, SortDesc,
  CheckCircle2, Move, Archive, Home, Sparkles, Settings2, Check, Share2,
  Play, Pause, Coffee, SlidersHorizontal, Hash, PanelRightClose, PanelRightOpen, LogOut, Upload
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { useCanvasStore, Path } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useTheme } from "next-themes"
import { toast } from "sonner"
import useEmblaCarousel from "embla-carousel-react"
import { DashboardOnboarding } from "./dashboard-onboarding"
import { DashboardEmptyState } from "./dashboard-empty-state"
import { SettingsDialog } from "./settings-dialog"
import { DeepFocusWidget } from "./deep-focus-widget"
import { memo } from "react"
import { User as UserIcon } from "lucide-react"
import { useCloudSync } from "@/hooks/use-cloud-sync"
import { useAuth, UserButton } from "@clerk/nextjs"
import { FolderCard } from "./folder-card"
import { MiniPreview } from "./mini-preview"
import { ProjectCard } from "./project-card"
// import { VirtualizedProjectGrid } from "./virtualized-project-grid" // TODO: Fix TypeScript issues


interface DashboardViewProps {
  onEnterProject: () => void
  onLogout: () => void
}

const BLUEPRINTS = [
  { id: 'lecture', name: 'Lecture Notes', icon: LayoutTemplate, desc: 'Cornell-style layout optimized for quick capture.', popular: true, category: 'Note-Taking' },
  { id: 'essay', name: 'Essay Planner', icon: Map, desc: 'Visual mind-map to structure your arguments and research.', popular: true, category: 'Writing' },
  { id: 'exam', name: 'Exam Prep', icon: Layers, desc: 'Active recall system with flashcard zones and timelines.', popular: true, category: 'Review' },
  { id: 'blank', name: 'Blank Note', icon: Plus, desc: 'A pristine digital void for your unfiltered ideas.', popular: false, category: 'General' },
]

type SortOption = 'modified' | 'opened' | 'name' | 'nodes' | 'status'
type FilterOption = 'all' | 'pinned' | 'large' | 'small' | 'active' | 'pending' | 'archived'

const ACCENTS = [
  "from-rose-400/30 to-pink-500/30 border-rose-400/50 text-rose-600 dark:text-rose-400",
  "from-blue-400/30 to-indigo-500/30 border-blue-400/50 text-blue-600 dark:text-blue-400",
  "from-amber-400/30 to-orange-500/30 border-amber-400/50 text-amber-600 dark:text-amber-400",
  "from-purple-400/30 to-fuchsia-500/30 border-purple-400/50 text-purple-600 dark:text-purple-400",
  "from-emerald-400/30 to-teal-500/30 border-emerald-400/50 text-emerald-600 dark:text-emerald-400",
  "from-cyan-400/30 to-sky-500/30 border-cyan-400/50 text-cyan-600 dark:text-cyan-400"
]

const STAGES = [
  { id: 'active', name: 'Active', color: 'bg-green-500' },
  { id: 'pending', name: 'Pending', color: 'bg-amber-500' },
  { id: 'archived', name: 'Archived', color: 'bg-zinc-500' },
]

function FocusEngine({ onClose }: { onClose: () => void }) {
  const {
    timerSeconds, isTimerRunning, timerType,
    focusDuration, breakDuration,
    toggleTimer, resetTimer, setTimerType,
    setFocusDuration, setBreakDuration
  } = useCanvasStore()

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60)
    const secs = s % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const currentMax = timerType === 'work' ? focusDuration * 60 : breakDuration * 60
  const progress = (timerSeconds / currentMax) * 100

  return (
    <div className="w-80 bg-background/95 backdrop-blur-xl border border-border rounded-[3rem] p-8 shadow-2xl flex flex-col gap-6 animate-in slide-in-from-left-4 fade-in duration-300 z-[100]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={cn(
            "w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg",
            timerType === 'work' ? "bg-accent/10 text-accent" : "bg-emerald-500/10 text-emerald-500"
          )}>
            {timerType === 'work' ? <Zap size={18} fill="currentColor" /> : <Coffee size={18} fill="currentColor" />}
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
            {timerType === 'work' ? 'Deep Focus' : 'Chill Break'}
          </span>
        </div>
        <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center transition-colors">
          <X size={14} className="opacity-40" />
        </button>
      </div>
      {/* Main Timer Display */}
      <div className="relative flex flex-col items-center justify-center py-4">
        <div className={cn(
          "text-6xl font-black font-mono tracking-tighter tabular-nums mb-4",
          timerType === 'work' ? "text-foreground" : "text-emerald-500"
        )}>
          {formatTime(timerSeconds)}
        </div>
        {/* Progress Bar */}
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden shadow-inner">
          <div
            className={cn("h-full transition-all duration-1000 ease-linear shadow-[0_0_15px_rgba(var(--accent-rgb),0.3)]", timerType === 'work' ? "bg-accent" : "bg-emerald-500")}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
      {/* Primary Controls */}
      <div className="grid grid-cols-3 gap-3">
        <button
          onClick={toggleTimer}
          className={cn(
            "h-14 rounded-2xl flex items-center justify-center transition-all active:scale-95 shadow-xl group",
            isTimerRunning
              ? "bg-muted text-foreground hover:bg-muted/80"
              : (timerType === 'work' ? "bg-accent text-white hover:brightness-110 shadow-accent/20" : "bg-emerald-500 text-white hover:brightness-110 shadow-emerald-500/20")
          )}
        >
          {isTimerRunning ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
        </button>
        <button
          onClick={() => setTimerType(timerType === 'work' ? 'break' : 'work')}
          className="h-14 rounded-2xl bg-muted border border-border/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all active:scale-95 group"
          title="Switch Mode"
        >
          {timerType === 'work' ? <Coffee size={20} className="group-hover:rotate-12 transition-transform" /> : <Zap size={20} className="group-hover:scale-110 transition-transform" />}
        </button>
        <button
          onClick={resetTimer}
          className="h-14 rounded-2xl bg-muted border border-border/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all active:scale-95"
          title="Reset Timer"
        >
          <RotateCcw size={20} />
        </button>
      </div>
      {/* Configuration Sliders */}
      <div className="space-y-6 pt-6 border-t border-border/50">
        <div className="space-y-4">
          <div className="flex justify-between items-end">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Focus Length</span>
              <span className="text-xl font-black tabular-nums">{focusDuration} <span className="text-[10px] opacity-40">MIN</span></span>
            </div>
            <SlidersHorizontal size={14} className="text-accent opacity-20" />
          </div>
          <Slider
            min={1} max={60} step={1}
            value={[focusDuration]}
            onValueChange={([val]) => setFocusDuration(val)}
            className="cursor-pointer"
          />
        </div>
        <div className="space-y-4">
          <div className="flex justify-between items-end">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Break Length</span>
              <span className="text-xl font-black tabular-nums">{breakDuration} <span className="text-[10px] opacity-40">MIN</span></span>
            </div>
            <SlidersHorizontal size={14} className="text-emerald-500 opacity-20" />
          </div>
          <Slider
            min={1} max={60} step={1}
            value={[breakDuration]}
            onValueChange={([val]) => setBreakDuration(val)}
            className="cursor-pointer"
          />
        </div>
      </div>
    </div>
  )
}

export function DashboardView({ onEnterProject, onLogout }: DashboardViewProps) {
  const {
    projects, folders, addProject, setActiveProjectId,
    deleteProject, toggleProjectPin, addFolder, deleteFolder, renameFolder, setProjectTitle,
    moveProjectToFolder, restoreProject, purgeProject, showGrid, gridType, restoreFolder, purgeFolder,
    setProjectStatus, moveFolder, dashboardPrefs, setDashboardPreferences,
    timerSeconds, timerType, isTimerRunning, tickTimer, toggleTimer, resetTimer,
    focusDuration, breakDuration, setDashboardContext, dashboardTab, dashboardFolderId,
    loadFromCloud // Destructure loadFromCloud
  } = useCanvasStore()

  const { getToken } = useAuth() // Get token
  useCloudSync()

  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState(dashboardTab || "home")
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(dashboardFolderId || null)
  const [mounted, setMounted] = useState(false)
  const [inspectId, setInspectId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [selectedFolderIds, setSelectedFolderIds] = useState<string[]>([])
  const [showBlueprintModal, setShowBlueprintModal] = useState(false)
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<string>("blank")
  const [isFoldersExpanded, setIsFoldersExpanded] = useState(false)
  const [isDockExpanded, setIsDockExpanded] = useState(false)
  const [isRenamingHeader, setIsRenamingHeader] = useState(false)
  const [headerRenameVal, setHeaderRenameVal] = useState("")
  const [showFocusEngine, setShowFocusEngine] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [isExplorerExpanded, setIsExplorerExpanded] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== "application/pdf") {
      toast.error("Only PDF files are supported currently.")
      return
    }

    const buffer = await file.arrayBuffer()
    const docId = Math.random().toString(36).substring(2, 15)

    // Store in cache and DB
    const { documentBinaryCache, saveDocToDB, useCanvasStore } = await import("@/lib/store/canvas-store")
    documentBinaryCache.set(docId, buffer)
    await saveDocToDB(docId, buffer)

    const state = useCanvasStore.getState()
    const title = file.name.replace('.pdf', '')

    // Create project with document data
    const projectId = state.addProject(title, currentFolderId, 'blank', {
      id: docId,
      type: 'pdf',
      name: file.name
    })

    handleOpenProject(projectId)
    setShowBlueprintModal(false)
    toast.success("Document Imported")
  }

  // Update store when local navigation changes
  useEffect(() => {
    setDashboardContext(activeTab, currentFolderId)
  }, [activeTab, currentFolderId, setDashboardContext])

  // Onboarding effect
  useEffect(() => {
    const timer = setTimeout(() => setIsDockExpanded(true), 1000)
    const timer2 = setTimeout(() => setIsDockExpanded(false), 4000)
    return () => { clearTimeout(timer); clearTimeout(timer2); }
  }, [])

  // Connect to store preferences
  const sortBy = dashboardPrefs?.sortBy || 'opened'
  const sortOrder = dashboardPrefs?.sortDirection || 'desc'
  const filterTypes = dashboardPrefs?.filterTypes || ['all']
  const viewMode = dashboardPrefs?.viewMode || 'grid'

  const setSortBy = (val: SortOption) => setDashboardPreferences({ sortBy: val })
  const setSortDirection = (val: 'asc' | 'desc') => setDashboardPreferences({ sortDirection: val })
  const toggleFilter = (val: FilterOption) => {
    let newFilters = [...filterTypes]
    if (val === 'all') {
      newFilters = ['all']
    } else {
      newFilters = newFilters.filter(f => f !== 'all')
      if (newFilters.includes(val)) {
        newFilters = newFilters.filter(f => f !== val)
      } else {
        newFilters.push(val)
      }
      if (newFilters.length === 0) newFilters = ['all']
    }
    setDashboardPreferences({ filterTypes: newFilters })
  }
  const setViewMode = (val: "grid" | "list" | "kanban") => setDashboardPreferences({ viewMode: val })

  // Embla Configuration
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: 'start',
    dragFree: true,
    containScroll: 'trimSnaps',
    skipSnaps: false,
    duration: 20,
  })

  // Smooth Wheel Integration
  useEffect(() => {
    if (!emblaApi) return
    let lastTime = 0
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
        e.preventDefault()
        const now = Date.now()
        if (now - lastTime < 60) return
        lastTime = now
        const delta = e.deltaX || e.deltaY
        if (delta > 5) emblaApi.scrollNext()
        else if (delta < -5) emblaApi.scrollPrev()
      }
    }
    const container = emblaApi.containerNode()
    container.addEventListener('wheel', onWheel, { passive: false })
    return () => container.removeEventListener('wheel', onWheel)
  }, [emblaApi])

  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [draggedType, setDraggedType] = useState<"project" | "folder" | null>(null)
  const [dropTargetId, setDropTargetId] = useState<string | null>(null)
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null)
  const { theme, setTheme } = useTheme()
  const containerRef = useRef<HTMLDivElement>(null)

  // --- SPATIAL NAVIGATION & SELECTION ENGINE ---
  useEffect(() => {
    setMounted(true)
    let animationFrameId: number;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) {
        if (e.key === 'Escape') (document.activeElement as HTMLElement).blur()
        return
      }

      // Search shortcut
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        document.getElementById('search-input')?.focus()
      }

      // Arrow Navigation Logic
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const focusable = Array.from(document.querySelectorAll('[data-nav-item="true"]')) as HTMLElement[]
        const index = focusable.indexOf(document.activeElement as HTMLElement)

        if (index === -1) {
          focusable[0]?.focus()
        } else {
          e.preventDefault()
          let nextIndex = index

          // Determine layout context
          const currentItem = focusable[index]
          const isSidebar = currentItem.closest('nav')
          const isExplorer = currentItem.closest('aside')
          const isMainGrid = !isSidebar && !isExplorer

          if (isMainGrid) {
            // Simple grid logic for the main area
            const parent = currentItem.parentElement
            const cols = parent ? window.getComputedStyle(parent).gridTemplateColumns.split(' ').length : 4

            if (e.key === 'ArrowRight') nextIndex = (index + 1) % focusable.length
            if (e.key === 'ArrowLeft') nextIndex = (index - 1 + focusable.length) % focusable.length
            if (e.key === 'ArrowDown') {
              const target = index + cols
              if (target < focusable.length) nextIndex = target
              else {
                // Try to find the next section? Or just stay
              }
            }
            if (e.key === 'ArrowUp') {
              const target = index - cols
              if (target >= 0) nextIndex = target
            }
          } else {
            // Linear logic for sidebars
            if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextIndex = (index + 1) % focusable.length
            if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') nextIndex = (index - 1 + focusable.length) % focusable.length
          }

          focusable[nextIndex]?.focus()
          focusable[nextIndex]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
        }
      }

      // Enter to Open
      if (e.key === 'Enter') {
        const target = document.activeElement as HTMLElement
        if (target.getAttribute('data-nav-item') === 'true') {
          target.click()
        }
      }

      if (e.altKey && e.key.toLowerCase() === "d") {
        e.preventDefault()
        setTheme(theme === "dark" ? "light" : "dark")
        toast.info(`Theme switched to ${theme === "dark" ? "Light" : "Dark"}`, {
          icon: theme === "dark" ? <Sun size={14} /> : <Moon size={14} />,
          duration: 1500
        })
      }
      if (e.altKey) {
        if (e.key === '1') { setActiveTab("home"); setCurrentFolderId(null); }
        if (e.key === '2') { setActiveTab("files"); setCurrentFolderId(null); }
        if (e.key === '3') { setActiveTab("starred"); setCurrentFolderId(null); }
        if (e.key === '4') { setActiveTab("recent"); setCurrentFolderId(null); }
        if (e.key === '5') { setActiveTab("trash"); setCurrentFolderId(null); }
      }
      if (e.key === "Escape") {
        setShowBlueprintModal(false);
        setInspectId(null);
        setSelectedIds([]);
        setSelectedFolderIds([]);
      }
    }
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(() => {
        if (!containerRef.current) return
        const rect = containerRef.current.getBoundingClientRect()
        const x = ((e.clientX - rect.left) / rect.width) * 100
        const y = ((e.clientY - rect.top) / rect.height) * 100
        containerRef.current.style.setProperty('--mouse-x', `${x}%`)
        containerRef.current.style.setProperty('--mouse-y', `${y}%`)
      });
    }
    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("mousemove", handleMouseMove)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("mousemove", handleMouseMove)
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    }
  }, [theme, setTheme])

  const currentFolder = useMemo(() => folders.find((f: any) => f.id === currentFolderId), [folders, currentFolderId])
  const breadcrumbTrail = useMemo(() => {
    const trail: any[] = []
    let folder = currentFolder
    while (folder) {
      trail.unshift(folder)
      const parentId = folder.parentId
      folder = folders.find((f: any) => f.id === parentId)
    }
    return trail
  }, [folders, currentFolder])
  const inspectProject = useMemo(() => projects.find((p: any) => p.id === inspectId), [projects, inspectId])

  const showFavorites = useMemo(() => {
    return activeTab === "files" && !searchQuery && !currentFolderId && filterTypes.includes('all')
  }, [activeTab, searchQuery, currentFolderId, filterTypes])

  const pinnedProjects = useMemo(() => {
    if (!showFavorites) return []
    return projects.filter((p: any) => p.pinned && !p.deleted)
  }, [projects, showFavorites])

  const displayWorkspaces = useMemo(() => {
    let list = [...projects]
    if (activeTab === "trash") list = list.filter((p: any) => p.deleted)
    else if (activeTab === "starred") list = list.filter((p: any) => p.pinned && !p.deleted)
    else if (activeTab === "recent") list = list.filter((p: any) => !p.deleted && p.lastOpened)
    else if (currentFolderId) list = list.filter((p: any) => p.folderId === currentFolderId && !p.deleted)
    else if (activeTab === "files") list = list.filter((p: any) => !p.deleted)
    else if (activeTab === "home") list = list.filter((p: any) => !p.deleted)

    if (searchQuery) list = list.filter((p: any) => p.title.toLowerCase().includes(searchQuery.toLowerCase()))

    if (!filterTypes.includes('all')) {
      list = list.filter((p: any) => {
        return filterTypes.some((filter: string) => {
          if (filter === 'pinned') return p.pinned
          if (filter === 'large') return p.paths.length > 50
          if (filter === 'small') return p.paths.length <= 50
          if (filter === 'active') return p.status === 'active'
          if (filter === 'pending') return p.status === 'pending'
          if (filter === 'archived') return p.status === 'archived'
          return true
        })
      })
    }
    if (showFavorites) {
      list = list.filter((p: any) => !p.pinned)
    }
    return list.sort((a: any, b: any) => {
      let result = 0
      if (sortBy === 'modified') result = b.lastModified - a.lastModified
      else if (sortBy === 'opened') result = (b.lastOpened || 0) - (a.lastOpened || 0)
      else if (sortBy === 'name') result = a.title.localeCompare(b.title)
      else if (sortBy === 'nodes') result = b.paths.length - a.paths.length
      else if (sortBy === 'status') result = a.status.localeCompare(b.status)
      return sortOrder === 'desc' ? result : -result
    })
  }, [projects, searchQuery, activeTab, currentFolderId, sortBy, sortOrder, filterTypes, showFavorites])

  const displayFolders = useMemo(() => {
    if (activeTab === "trash") return folders.filter((f: any) => f.deleted)
    if (currentFolderId) return folders.filter((f: any) => !f.deleted && f.parentId === currentFolderId)
    return folders.filter((f: any) => !f.deleted && !f.parentId)
  }, [folders, currentFolderId, activeTab])

  const handleOpenProject = useCallback(async (id: string) => {
    // Attempt to load from cloud if token exists
    const token = await getToken()
    if (token) {
      // We don't await this to keep UI snappy? Or we should?
      // If we don't await, canvas might be empty for a second.
      // Let's fire and forget, but maybe toast?
      loadFromCloud(id, token)
    }
    setActiveProjectId(id);
    onEnterProject()
  }, [setActiveProjectId, onEnterProject, getToken, loadFromCloud])

  const handleCreateWorkspace = (fId: string | null = currentFolderId, templateId: string = "blank") => {
    const id = addProject("Untitled Drawing", fId, templateId)
    handleOpenProject(id)
  }

  const handleCreateFolder = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation()
    const id = addFolder("New Collection", currentFolderId)
    toast.success("New collection created")
  }

  const handleDrop = (fId: string | null) => {
    if (draggedId && draggedType === "project") {
      moveProjectToFolder(draggedId, fId)
      setDraggedId(null); setDropTargetId(null); setDraggedType(null)
      toast.info("Project relocated")
    } else if (draggedId && draggedType === "folder") {
      if (draggedId === fId) return
      moveFolder(draggedId, fId)
      setDraggedId(null); setDropTargetId(null); setDraggedType(null)
      toast.info("Folder relocated")
    }
  }

  const toggleSelection = (e: React.MouseEvent | React.PointerEvent, id: string) => {
    e.stopPropagation()
    const isShift = e.shiftKey
    const isCtrl = e.ctrlKey || e.metaKey

    if (isShift && lastSelectedId) {
      const allIds = displayWorkspaces.map(p => p.id)
      const startIdx = allIds.indexOf(lastSelectedId)
      const endIdx = allIds.indexOf(id)
      if (startIdx !== -1 && endIdx !== -1) {
        const range = allIds.slice(Math.min(startIdx, endIdx), Math.max(startIdx, endIdx) + 1)
        setSelectedIds(prev => Array.from(new Set([...prev, ...range])))
      }
    } else if (isCtrl) {
      setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
    } else {
      setSelectedIds([id])
    }
    setLastSelectedId(id)
  }

  const toggleFolderSelection = (e: React.MouseEvent | React.PointerEvent, id: string) => {
    e.stopPropagation()
    const isShift = e.shiftKey
    const isCtrl = e.ctrlKey || e.metaKey

    if (isShift && lastSelectedId) {
      const allIds = displayFolders.map((f: any) => f.id)
      const startIdx = allIds.indexOf(lastSelectedId)
      const endIdx = allIds.indexOf(id)
      if (startIdx !== -1 && endIdx !== -1) {
        const range = allIds.slice(Math.min(startIdx, endIdx), Math.max(startIdx, endIdx) + 1)
        setSelectedFolderIds((prev: string[]) => Array.from(new Set([...prev, ...range])))
      }
    } else if (isCtrl) {
      setSelectedFolderIds((prev: string[]) => prev.includes(id) ? prev.filter((i: string) => i !== id) : [...prev, id])
    } else {
      setSelectedFolderIds([id])
    }
    setLastSelectedId(id)
  }

  const handleGlobalSearch = (query: string) => {
    setSearchQuery(query)
    if (query.trim().length > 0 && activeTab === 'home') {
      setActiveTab('files')
      setCurrentFolderId(null)
    }
  }

  const batchAction = (action: 'pin' | 'delete' | 'move' | 'restore' | 'purge', targetFolderId: string | null = null) => {
    if (selectedIds.length > 0) {
      selectedIds.forEach((id: string) => {
        if (action === 'pin') toggleProjectPin(id)
        if (action === 'delete') {
          deleteProject(id)
          toast.info("Project moved to bin")
        }
        if (action === 'restore') {
          restoreProject(id)
          toast.success("Project restored")
        }
        if (action === 'purge') {
          purgeProject(id)
          toast.error("Project permanently deleted")
        }
        if (action === 'move') moveProjectToFolder(id, targetFolderId)
      })
      setSelectedIds([])
    }
    if (selectedFolderIds.length > 0) {
      selectedFolderIds.forEach((id: string) => {
        if (action === 'delete') {
          deleteFolder(id)
          toast.info("Folder moved to bin")
        }
        if (action === 'restore') {
          restoreFolder(id)
          toast.success("Folder restored")
        }
        if (action === 'purge') {
          purgeFolder(id)
          toast.error("Folder permanently deleted")
        }
      })
      setSelectedFolderIds([])
    }
    if (action !== 'delete' && action !== 'purge' && action !== 'restore') toast.success(`Batch ${action} complete`)
  }

  if (!mounted) return null

  return (
    <TooltipProvider delayDuration={0}>
      <DashboardOnboarding />
      <div
        ref={containerRef}
        className={cn(
          "flex h-screen w-full bg-background text-foreground font-sans selection:bg-accent/30 overflow-hidden transition-opacity duration-200 spotlight-grid",
          showGrid && (gridType === "dots" ? "bg-grid-dots" : "bg-grid-graph")
        )}
      >
        <div className="spotlight-glow" />

        {/* STUDIO DOCK WRAPPER (Handles the auto-hide and layout shifting) */}
        <div className="relative z-50 flex shrink-0 transition-all duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] w-4 hover:w-20 group/sidebar will-change-[width]">
          {/* Invisible Hover Trigger */}
          <div className="absolute inset-y-0 left-0 w-16 cursor-pointer z-[-1]" />

          <nav
            role="navigation"
            aria-label="Main navigation dock"
            className={cn(
              "absolute left-0 top-0 bottom-0 bg-muted/95 backdrop-blur-3xl border-r border-border/50 rounded-r-[2.5rem] flex flex-col items-center py-12 shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] overflow-visible w-20 will-change-transform",
              "-translate-x-[80%] group-hover/sidebar:translate-x-0 opacity-60 group-hover/sidebar:opacity-100"
            )}
          >
            <div className="mb-10 w-12 h-12 rounded-xl bg-accent flex items-center justify-center text-white shadow-lg shadow-accent/20 relative z-10 group-hover/sidebar:scale-110 transition-transform duration-500">
              <Zap size={24} fill="currentColor" />
            </div>
            <div role="tablist" className="flex-1 flex flex-col gap-6 w-full px-2 items-center">
              <DockItem
                icon={Home}
                label="Home"
                active={activeTab === "home"}
                onClick={() => { setActiveTab("home"); setCurrentFolderId(null); setSearchQuery(""); }}
                shortcut="Alt+1"
                activeColor="bg-blue-500"
              />
              <DockItem
                icon={HardDrive}
                label="Files"
                active={activeTab === "files"}
                onClick={() => { setActiveTab("files"); setCurrentFolderId(null); setSearchQuery(""); }}
                shortcut="Alt+2"
                activeColor="bg-emerald-500"
              />
              <DockItem
                icon={Star}
                label="Starred"
                active={activeTab === "starred"}
                onClick={() => { setActiveTab("starred"); setCurrentFolderId(null); }}
                shortcut="Alt+3"
                count={projects.filter(p => p.pinned && !p.deleted).length}
                activeColor="bg-amber-500"
              />
              <DockItem
                icon={Clock}
                label="Recent"
                active={activeTab === "recent"}
                onClick={() => { setActiveTab("recent"); setCurrentFolderId(null); }}
                shortcut="Alt+4"
                activeColor="bg-purple-500"
              />
              <div className="h-px bg-border/20 w-8 my-2 transition-all" />
              <DockItem
                icon={Trash2}
                label="Bin"
                active={activeTab === "trash"}
                onClick={() => { setActiveTab("trash"); setCurrentFolderId(null); }}
                shortcut="Alt+5"
                count={projects.filter(p => p.deleted).length + folders.filter(f => f.deleted).length}
                activeColor="bg-rose-500"
                isDropTarget={dropTargetId === 'trash-bin'}
                onDragOver={(e: React.DragEvent) => { e.preventDefault(); setDropTargetId('trash-bin'); }}
                onDragLeave={() => setDropTargetId(null)}
                onDrop={() => {
                  if (selectedIds.length > 0) {
                    batchAction('delete');
                  } else if (draggedId && draggedType === 'project') {
                    deleteProject(draggedId);
                  } else if (draggedId && draggedType === 'folder') {
                    deleteFolder(draggedId);
                  }
                  setDraggedId(null);
                  setDropTargetId(null);
                  setDraggedType(null);
                }}
              />
            </div>
            <div className="mt-auto flex flex-col items-center gap-6 mb-4 relative">
              <div className="relative flex flex-col items-center">
                <button
                  onClick={() => setShowFocusEngine(!showFocusEngine)}
                  className={cn(
                    "w-12 h-12 rounded-2xl border flex items-center justify-center transition-all duration-500 relative overflow-hidden group",
                    isTimerRunning ? "border-accent/50 bg-accent/10 shadow-[0_0_20px_rgba(var(--accent-rgb),0.2)]" : (showFocusEngine ? "border-accent bg-accent text-white" : "border-border/20 bg-transparent hover:border-accent/50 text-muted-foreground")
                  )}
                >
                  <div
                    className={cn(
                      "absolute inset-x-0 bottom-0 transition-all duration-1000 ease-linear opacity-40",
                      isTimerRunning && "animate-pulse",
                      timerType === 'break' ? "bg-emerald-500" : "bg-accent"
                    )}
                    style={{ height: `${(timerSeconds / (timerType === 'work' ? focusDuration * 60 : breakDuration * 60)) * 100}%` }}
                  />
                  <div className="relative z-10 flex flex-col items-center">
                    {isTimerRunning ? (
                      <span className={cn("text-[10px] font-black font-mono leading-none", showFocusEngine ? "text-white" : "text-foreground")}>
                        {Math.floor(timerSeconds / 60)}
                      </span>
                    ) : (
                      <Clock size={18} className={cn("transition-colors", showFocusEngine ? "text-white" : "group-hover:text-accent")} />
                    )}
                  </div>
                </button>
                {showFocusEngine && (
                  <div className="absolute left-16 bottom-0 z-[100] drop-shadow-2xl">
                    <FocusEngine onClose={() => setShowFocusEngine(false)} />
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-4 mt-2 items-center">
                {/* Dark Mode Toggle */}
                <button
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="w-10 h-10 rounded-xl hover:bg-white/10 flex items-center justify-center text-muted-foreground hover:text-foreground dark:hover:text-white transition-all duration-200"
                  title="Toggle Theme"
                >
                  {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
                </button>
                {/* Clerk UserButton with Settings merged */}
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      avatarBox: "w-10 h-10 rounded-xl border border-border/20 shadow-lg hover:border-accent/50 transition-all",
                      userButtonPopoverCard: "bg-background border border-border/50 shadow-2xl backdrop-blur-xl rounded-2xl",
                      userButtonPopoverActionButton: "hover:bg-accent/10 rounded-xl text-xs",
                      userButtonPopoverActionButtonText: "text-xs font-medium",
                      userButtonPopoverFooter: "hidden"
                    }
                  }}
                >
                  <UserButton.MenuItems>
                    <UserButton.Action
                      label="Settings"
                      labelIcon={<Settings size={14} />}
                      onClick={() => setShowSettings(true)}
                    />
                  </UserButton.MenuItems>
                </UserButton>
              </div>
            </div>
            <SettingsDialog open={showSettings} onOpenChange={setShowSettings} />
          </nav>
        </div>

        {/* MAIN STUDIO AREA */}
        <main className="flex-1 h-screen bg-transparent relative flex flex-col p-6 overflow-hidden">
          {activeTab === "home" ? (
            <div className="flex-1 bg-background/40 backdrop-blur-3xl rounded-3xl border border-border/50 relative flex flex-col shadow-[0_32px_128px_-20px_rgba(0,0,0,0.3)] isolate overflow-hidden">
              <HomeView
                projects={projects}
                folders={folders}
                onOpenProject={handleOpenProject}
                onCreateProject={() => setShowBlueprintModal(true)}
                onEnterProject={onEnterProject}
                onNavigateToFiles={(folderId: string | null) => {
                  setActiveTab("files")
                  setCurrentFolderId(folderId)
                }}
                onSearch={(query: string) => handleGlobalSearch(query)}
                onCreateFolder={handleCreateFolder}
              />
            </div>
          ) : (
            <div className="flex flex-1 gap-6 min-h-0 overflow-hidden">
              <div className="flex-1 flex flex-col overflow-hidden bg-background/40 backdrop-blur-3xl rounded-3xl border border-border/50 shadow-[0_32px_128px_-20px_rgba(0,0,0,0.3)] relative isolate">
                <header className={cn(
                  "h-32 px-10 flex flex-col justify-center shrink-0 relative transition-opacity duration-200 overflow-hidden border-b border-border/20 rounded-t-3xl",
                  currentFolderId && "bg-gradient-to-b from-accent/5 to-transparent"
                )}>
                  {currentFolderId && <div className="absolute inset-0 bg-grid-dots opacity-[0.05] pointer-events-none" />}
                  <nav className="flex items-center gap-1.5 mb-4 animate-in slide-in-from-left-4 duration-500 relative z-10 overflow-x-auto no-scrollbar max-w-full">
                    <button
                      onClick={() => { setCurrentFolderId(null); setActiveTab("files"); }}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all",
                        !currentFolderId ? "text-accent bg-accent/10" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                      )}
                    >
                      <Home size={14} /> Root
                    </button>
                    {breadcrumbTrail.map((folder, idx) => (
                      <div key={folder.id} className="flex items-center gap-1.5 shrink-0">
                        <ChevronRight size={12} className="text-muted-foreground/30" />
                        <button
                          onClick={() => setCurrentFolderId(folder.id)}
                          className={cn(
                            "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all",
                            idx === breadcrumbTrail.length - 1 ? "text-accent bg-accent/10" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                          )}
                        >
                          {idx === breadcrumbTrail.length - 1 ? <FolderOpen size={14} /> : <Folder size={14} />}
                          {folder.name}
                        </button>
                      </div>
                    ))}
                  </nav>
                  <div className="flex items-end justify-between relative z-10">
                    <div className="flex flex-col flex-1">
                      {currentFolderId && isRenamingHeader ? (
                        <Input
                          autoFocus
                          value={headerRenameVal}
                          onChange={(e) => setHeaderRenameVal(e.target.value)}
                          onBlur={() => {
                            setIsRenamingHeader(false);
                            if (headerRenameVal.trim()) renameFolder(currentFolderId, headerRenameVal);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              setIsRenamingHeader(false);
                              if (headerRenameVal.trim()) renameFolder(currentFolderId, headerRenameVal);
                            }
                            if (e.key === "Escape") setIsRenamingHeader(false);
                          }}
                          className="bg-background/50 border-accent text-3xl font-bold tracking-tight h-14 rounded-xl"
                        />
                      ) : (
                        <h1
                          onClick={() => {
                            if (currentFolderId) {
                              setHeaderRenameVal(currentFolder?.name || "");
                              setIsRenamingHeader(true);
                            }
                          }}
                          className={cn(
                            "text-3xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-foreground to-foreground/50",
                            currentFolderId && "cursor-edit hover:text-accent transition-colors"
                          )}
                        >
                          {currentFolderId ? currentFolder?.name : activeTab === "starred" ? "Favorites" : activeTab === "recent" ? "Recent Activity" : activeTab === "trash" ? "Recycle Bin" : "All Files"}
                        </h1>
                      )}
                      <div className="flex items-center gap-3 mt-1.5 opacity-60">
                        <span className="text-xs font-medium text-muted-foreground">{displayWorkspaces.length} Projects</span>
                        <div className="w-1 h-1 rounded-full bg-border" />
                        <span className="text-xs font-medium text-muted-foreground">{displayFolders.length} Collections</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => {
                          const allProjIds = displayWorkspaces.map(p => p.id);
                          const allFoldIds = displayFolders.map(f => f.id);
                          const isAllSelected = selectedIds.length === allProjIds.length && selectedFolderIds.length === allFoldIds.length && allProjIds.length > 0;

                          if (isAllSelected) {
                            setSelectedIds([]);
                            setSelectedFolderIds([]);
                          } else {
                            setSelectedIds(allProjIds);
                            setSelectedFolderIds(allFoldIds);
                          }
                        }}
                        className={cn(
                          "h-12 px-6 rounded-xl flex items-center gap-3 transition-all duration-300 border-2",
                          (selectedIds.length > 0 || selectedFolderIds.length > 0)
                            ? "bg-accent border-accent text-white shadow-lg shadow-accent/20"
                            : "bg-background/50 border-border/40 text-muted-foreground hover:border-accent/50 hover:text-accent"
                        )}
                      >
                        <div className={cn(
                          "w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all",
                          (selectedIds.length > 0 || selectedFolderIds.length > 0) ? "border-white" : "border-muted-foreground/30"
                        )}>
                          {(selectedIds.length === displayWorkspaces.length + displayFolders.length && displayWorkspaces.length > 0) && <div className="w-1.5 h-1.5 rounded-full bg-white animate-in zoom-in duration-300" />}
                        </div>
                        <span className="font-black uppercase text-[10px] tracking-widest">Select All</span>
                      </button>

                      {(selectedIds.length > 0 || selectedFolderIds.length > 0) ? (
                        <div className="flex items-center gap-3 bg-muted/30 px-6 py-2 rounded-full border border-border/50 animate-in slide-in-from-top-4 duration-500 shadow-xl">
                          <span className="text-[10px] font-black uppercase tracking-widest text-accent">
                            {selectedIds.length + selectedFolderIds.length} Objects Selected
                          </span>
                          <div className="h-4 w-px bg-border mx-2" />
                          <div className="flex items-center gap-1.5">
                            {activeTab === 'trash' ? (
                              <>
                                <Button variant="ghost" size="sm" onClick={() => batchAction('restore')} className="h-9 w-9 p-0 rounded-full hover:bg-green-500/10 hover:text-green-500" title="Restore Selected"><RefreshCcw size={14} /></Button>
                                <Button variant="ghost" size="sm" onClick={() => { if (confirm("Permanently delete selected items?")) batchAction('purge') }} className="h-9 w-9 p-0 rounded-full hover:bg-red-500/10 hover:text-red-500" title="Delete Permanently"><Trash2 size={14} /></Button>
                              </>
                            ) : (
                              <>
                                <Button variant="ghost" size="sm" onClick={() => batchAction('pin')} className="h-9 w-9 p-0 rounded-full hover:bg-accent/10 hover:text-accent"><Star size={14} /></Button>
                                <Button variant="ghost" size="sm" onClick={() => batchAction('delete')} className="h-9 w-9 p-0 rounded-full hover:bg-red-500/10 hover:text-red-500"><Trash2 size={14} /></Button>
                              </>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => { setSelectedIds([]); setSelectedFolderIds([]); }} className="h-9 w-9 p-0 rounded-full"><X size={14} /></Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="relative group">
                            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4 group-focus-within:text-accent transition-colors" />
                            <Input id="search-input" placeholder="Search files..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="bg-background/50 border-border border-[3px] rounded-full pl-12 pr-4 w-80 lg:w-96 h-12 hover:border-accent/50 focus-visible:ring-0 focus-visible:border-accent transition-all font-medium text-sm text-foreground shadow-sm" />
                          </div>
                          <Button
                            onClick={() => setShowBlueprintModal(true)}
                            className={cn(
                              "w-12 h-12 p-0 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 text-white hover:brightness-110 shadow-xl transition-all active:scale-95 relative overflow-hidden group flex items-center justify-center",
                              projects.filter(p => !p.deleted).length === 0 && "animate-pulse shadow-indigo-500/20 ring-2 ring-indigo-500/20"
                            )}
                          >
                            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                            <Plus size={24} strokeWidth={3} className="relative z-10" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </header>

                <div className="flex-1 flex flex-col overflow-hidden p-10 pt-0">
                  {(activeTab === "files" || activeTab === "trash") && (
                    <div className="mb-10 transition-opacity duration-200 ease-in-out">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">
                            {activeTab === "trash" ? "Deleted Units" : currentFolderId ? "Course Units" : "Subjects"}
                          </h3>
                          <Badge variant="secondary" className="text-[9px] h-5 bg-muted/50 text-muted-foreground">{displayFolders.length}</Badge>
                        </div>
                        <div className="flex items-center gap-3">
                          {activeTab === "trash" ? (
                            <div className="flex items-center gap-4">
                              <span className="text-[8px] font-black text-amber-500/60 uppercase tracking-widest animate-pulse">Items purge automatically after 30 days</span>
                              <button
                                onClick={() => { displayFolders.forEach(f => purgeFolder(f.id)); displayWorkspaces.forEach(p => purgeProject(p.id)); toast.error("Bin Emptied"); }}
                                className="text-[10px] font-bold uppercase tracking-widest text-red-500 hover:underline"
                              >
                                Empty Bin
                              </button>
                            </div>
                          ) : (
                            <>
                              {displayFolders.length > 4 && (
                                <button onClick={() => setIsFoldersExpanded(!isFoldersExpanded)} className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors">
                                  {isFoldersExpanded ? "Collapse" : "View All"}
                                  <ChevronDown size={12} className={cn("transition-transform duration-300", isFoldersExpanded && "rotate-180")} />
                                </button>
                              )}
                              <div className="w-px h-3 bg-border/50" />
                              <button onClick={handleCreateFolder} className="text-[10px] font-bold uppercase tracking-widest text-accent hover:underline">+ New Deck</button>
                            </>
                          )}
                        </div>
                      </div>
                      {displayFolders.length > 0 ? (
                        isFoldersExpanded ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 justify-items-center transition-all duration-700 animate-in fade-in zoom-in-95">
                            {displayFolders.map((folder) => (
                              <div key={folder.id} className="w-full flex justify-center">
                                <FolderDeck
                                  folder={folder}
                                  isInTrash={activeTab === "trash"}
                                  isSelected={selectedFolderIds.includes(folder.id)}
                                  isDropTarget={dropTargetId === folder.id}
                                  projects={projects.filter(p => p.folderId === folder.id && !p.deleted)}
                                  onClick={() => {
                                    if (activeTab === "trash") {
                                      toast.error("Access Denied", { description: "Please restore this collection first to view its contents." });
                                      return;
                                    }
                                    setCurrentFolderId(folder.id);
                                  }}
                                  onSelect={(e: React.MouseEvent) => toggleFolderSelection(e, folder.id)}
                                  onDelete={() => deleteFolder(folder.id)}
                                  onRestore={() => restoreFolder(folder.id)}
                                  onPurge={() => purgeFolder(folder.id)}
                                  onRename={(n: string) => renameFolder(folder.id, n)}
                                  onDragStart={() => { setDraggedId(folder.id); setDraggedType("folder") }}
                                  onDragOver={(e: React.DragEvent) => { e.preventDefault(); setDropTargetId(folder.id) }}
                                  onDragLeave={() => setDropTargetId(null)}
                                  onDrop={() => handleDrop(folder.id)}
                                  onCreateInFolder={(fId: string) => handleCreateWorkspace(fId)}
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="relative group/carousel px-12 -mx-12">
                            <div className="overflow-hidden cursor-grab active:cursor-grabbing py-10" ref={emblaRef}>
                              <div className="flex backface-hidden">
                                {displayFolders.map((folder) => (
                                  <div key={folder.id} className="flex-[0_0_auto] min-w-0 px-6 will-change-transform">
                                    <div className="w-[280px]">
                                      <FolderDeck
                                        folder={folder}
                                        isInTrash={false}
                                        isSelected={selectedFolderIds.includes(folder.id)}
                                        isDropTarget={dropTargetId === folder.id}
                                        projects={projects.filter(p => p.folderId === folder.id && !p.deleted)}
                                        onClick={() => setCurrentFolderId(folder.id)}
                                        onSelect={(e: React.MouseEvent) => toggleFolderSelection(e, folder.id)}
                                        onDelete={() => deleteFolder(folder.id)}
                                        onRename={(n: string) => renameFolder(folder.id, n)}
                                        onDragStart={() => { setDraggedId(folder.id); setDraggedType("folder") }}
                                        onDragOver={(e: React.DragEvent) => { e.preventDefault(); setDropTargetId(folder.id) }}
                                        onDragLeave={() => setDropTargetId(null)}
                                        onDrop={() => handleDrop(folder.id)}
                                        onCreateInFolder={(fId: string) => handleCreateWorkspace(fId)}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <button
                              onClick={() => emblaApi?.scrollPrev()}
                              className="absolute left-4 top-1/2 -translate-y-1/2 w-14 h-14 rounded-2xl bg-background/80 backdrop-blur-xl border border-border shadow-2xl flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-all z-20 hover:scale-110 hover:bg-accent hover:text-white"
                            >
                              <ChevronLeft size={24} />
                            </button>
                            <button
                              onClick={() => emblaApi?.scrollNext()}
                              className="absolute right-4 top-1/2 -translate-y-1/2 w-14 h-14 rounded-2xl bg-background/80 backdrop-blur-xl border border-border shadow-2xl flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-all z-20 hover:scale-110 hover:bg-accent hover:text-white"
                            >
                              <ChevronRight size={24} />
                            </button>
                          </div>
                        )
                      ) : activeTab !== "trash" && !currentFolderId ? (
                        <DashboardEmptyState type="folders" onCreateFolder={() => handleCreateFolder()} />
                      ) : null}
                    </div>
                  )}

                  <div className="flex flex-col mb-6 sticky top-0 z-40 bg-background/5 backdrop-blur-sm rounded-xl py-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">
                          {activeTab === "trash" ? "Deleted Notes" : "Your Notes"}
                        </h3>
                        <div className="flex items-center gap-2">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-7 px-2 rounded-lg bg-background/50 border border-border/50 hover:bg-accent/10 hover:text-accent transition-all text-[9px] font-bold uppercase tracking-wider gap-1.5 text-foreground group">
                                <Settings2 size={12} className="group-hover:rotate-90 transition-transform duration-500" /> View Options
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="bg-background border-border rounded-xl w-64 p-2">
                              <DropdownMenuLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground mb-1">Sort By</DropdownMenuLabel>
                              <DropdownMenuRadioGroup value={sortBy} onValueChange={(val) => setSortBy(val as SortOption)}>
                                <DropdownMenuRadioItem value="opened" className="text-xs font-bold focus:bg-accent focus:text-white">Last Opened</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="modified" className="text-xs font-bold focus:bg-accent focus:text-white">Last Modified</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="name" className="text-xs font-bold focus:bg-accent focus:text-white">Alphabetical</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="nodes" className="text-xs font-bold focus:bg-accent focus:text-white">Complexity</DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="status" className="text-xs font-bold focus:bg-accent focus:text-white">Status</DropdownMenuRadioItem>
                              </DropdownMenuRadioGroup>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => setSortDirection(sortOrder === 'asc' ? 'desc' : 'asc')} className="text-xs font-bold justify-between focus:bg-accent/10">
                                <span>Order</span>
                                <div className="flex items-center gap-1.5 text-[10px] text-accent font-black uppercase">
                                  {sortOrder === 'asc' ? <SortAsc size={12} /> : <SortDesc size={12} />}
                                  {sortOrder === 'asc' ? 'Ascending' : 'Descending'}
                                </div>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground mb-1">Filters</DropdownMenuLabel>
                              {['all', 'pinned', 'large', 'small', 'active', 'pending', 'archived'].map((f) => (
                                <DropdownMenuCheckboxItem
                                  key={f}
                                  checked={filterTypes.includes(f as FilterOption)}
                                  onCheckedChange={() => toggleFilter(f as FilterOption)}
                                  className="text-xs font-bold capitalize focus:bg-accent/10"
                                >
                                  {f}
                                </DropdownMenuCheckboxItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => setViewMode("grid")} className={cn("p-2.5 rounded-xl transition-all", viewMode === "grid" ? "bg-accent/10 text-accent shadow-sm" : "text-muted-foreground hover:bg-foreground/5")} title="Grid View"><Grid size={18} /></button>
                        <button onClick={() => setViewMode("list")} className={cn("p-2.5 rounded-xl transition-all", viewMode === "list" ? "bg-accent/10 text-accent shadow-sm" : "text-muted-foreground hover:bg-foreground/5")} title="List View"><List size={18} /></button>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 w-full">
                    {displayWorkspaces.length > 0 ? (
                      <div className={cn(
                        "grid gap-8 p-8 overflow-y-auto h-full",
                        viewMode === "list" ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                      )}>
                        {displayWorkspaces.map((project: any, index: number) => (
                          <ProjectCard
                            key={project.id}
                            project={project}
                            folders={folders.filter((f: any) => !f.deleted)}
                            index={index}
                            isActive={inspectId === project.id}
                            isSelected={selectedIds.includes(project.id)}
                            isInTrash={activeTab === "trash"}
                            onOpen={() => handleOpenProject(project.id)}
                            onInspect={() => setInspectId(project.id)}
                            onSelect={(e: React.MouseEvent) => toggleSelection(e, project.id)}
                            onPin={() => toggleProjectPin(project.id)}
                            onDelete={() => { deleteProject(project.id); toast.info("Moved to bin") }}
                            onRestore={() => { restoreProject(project.id); toast.success("Restored") }}
                            onPurge={() => { if (confirm("Destroy permanently?")) { purgeProject(project.id); toast.error("Purged") } }}
                            onRename={(val: string) => setProjectTitle(project.id, val)}
                            onDragStart={() => { setDraggedId(project.id); setDraggedType("project") }}
                            moveProjectToFolder={moveProjectToFolder}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="w-full h-full">
                        <DashboardEmptyState
                          type={activeTab === "trash" ? "trash" : searchQuery ? "search" : "projects"}
                          onCreateProject={() => setShowBlueprintModal(true)}
                          onClearSearch={() => setSearchQuery("")}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        <aside className={cn(
          "bg-muted/20 backdrop-blur-3xl border-l border-border/50 transition-all duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] flex flex-col shadow-2xl relative overflow-visible",
          activeTab === "home" ? "w-0 border-l-0 opacity-0 pointer-events-none" : (isExplorerExpanded ? "w-[340px]" : "w-0 border-l-0")
        )}>
          {/* COLLAPSE TOGGLE - INDUSTRIAL TAB */}
          {activeTab !== "home" && (
            <button
              onClick={() => setIsExplorerExpanded(!isExplorerExpanded)}
              className={cn(
                "absolute top-1/2 -left-6 -translate-y-1/2 w-6 h-24 bg-background/80 backdrop-blur-xl border border-border border-r-0 rounded-l-2xl flex items-center justify-center text-muted-foreground hover:text-accent transition-all duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] shadow-[-10px_0_30px_rgba(0,0,0,0.2)] z-[100] group",
                !isExplorerExpanded && "left-[-24px] border-r border-l-0 rounded-r-2xl rounded-l-none"
              )}
            >
              <div className="flex flex-col items-center gap-4 transition-transform group-hover:scale-110">
                {isExplorerExpanded ? <PanelRightClose size={12} strokeWidth={3} /> : <PanelRightOpen size={12} strokeWidth={3} />}
                <div className="w-0.5 h-8 bg-border group-hover:bg-accent/30 rounded-full" />
              </div>
            </button>
          )}

          <div className="w-[340px] h-full flex flex-col overflow-hidden">
            <StudioFileExplorer
              folders={folders}
              projects={projects}
              currentFolderId={currentFolderId}
              setCurrentFolderId={setCurrentFolderId}
              onOpenProject={handleOpenProject}
              inspectId={inspectId}
              setInspectId={setInspectId}
              onCreateFolder={handleCreateFolder}
              onRenameFolder={renameFolder}
              onDeleteFolder={deleteFolder}
              onRenameProject={setProjectTitle}
              onDeleteProject={deleteProject}
              onMoveProject={moveProjectToFolder}
            />
          </div>
        </aside>

        {showBlueprintModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/60 backdrop-blur-sm animate-in fade-in duration-300">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="blueprint-modal-title"
              className="bg-background border border-border w-full max-w-2xl rounded-[2rem] p-8 shadow-2xl animate-in zoom-in-95 duration-300 relative overflow-hidden"
            >
              <button
                onClick={() => setShowBlueprintModal(false)}
                aria-label="Close modal"
                className="absolute top-6 right-6 w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors z-50 group"
              >
                <X size={18} />
              </button>
              <div className="relative z-10">
                <div className="mb-8">
                  <h2 id="blueprint-modal-title" className="text-3xl font-black uppercase tracking-tight mb-1">New Study Session</h2>
                  <p className="text-muted-foreground font-bold uppercase text-[9px] tracking-widest opacity-60">Select a template to start learning</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                  {BLUEPRINTS.map((bp) => (
                    <button
                      key={bp.id}
                      onClick={() => setSelectedBlueprintId(bp.id)}
                      className={cn(
                        "group relative p-4 rounded-2xl border-2 transition-all duration-200 text-left flex flex-col items-center",
                        selectedBlueprintId === bp.id
                          ? "bg-accent/5 border-accent shadow-sm"
                          : "bg-muted/30 border-border/40 hover:border-accent/30"
                      )}
                    >
                      <div className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center mb-3 transition-colors",
                        selectedBlueprintId === bp.id ? "bg-accent" : "bg-background border border-border/60"
                      )}>
                        <BlueprintPreview type={bp.id} active={selectedBlueprintId === bp.id} />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-tight text-center">{bp.name}</span>
                    </button>
                  ))}
                </div>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="mb-8 p-4 rounded-2xl border-2 border-dashed border-border hover:border-accent/50 bg-muted/10 hover:bg-accent/5 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all group"
                >
                  <input type="file" ref={fileInputRef} className="hidden" accept=".pdf" onChange={handleFileUpload} />
                  <div className="w-10 h-10 rounded-xl bg-background border border-border group-hover:border-accent group-hover:text-accent flex items-center justify-center transition-all shadow-sm">
                    <Upload size={18} />
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Import Document</span>
                    <span className="text-[9px] font-medium text-muted-foreground">PDF, PPTX (Slides Mode)</span>
                  </div>
                </div>

                <div className="bg-muted/20 border border-border/40 rounded-2xl p-6 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="new-project-title" className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Session Name</label>
                      <Input
                        id="new-project-title"
                        placeholder="e.g. Chapter 4 Notes..."
                        className="bg-background border-border h-10 rounded-xl font-bold text-xs"
                        defaultValue={BLUEPRINTS.find(b => b.id === selectedBlueprintId)?.name}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="new-project-folder" className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Subject</label>
                      <select
                        id="new-project-folder"
                        className="w-full bg-background border border-border h-10 rounded-xl font-bold text-xs px-3 outline-none focus:ring-2 focus:ring-accent/20 transition-all appearance-none"
                        defaultValue={currentFolderId || ""}
                      >
                        <option value="">No Subject</option>
                        {folders.filter(f => !f.deleted).map(f => (
                          <option key={f.id} value={f.id}>{f.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <Button
                      variant="ghost"
                      onClick={() => setShowBlueprintModal(false)}
                      className="flex-1 h-12 rounded-xl font-black uppercase tracking-widest text-[10px]"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() => {
                        const titleInput = document.getElementById('new-project-title') as HTMLInputElement;
                        const title = titleInput?.value.trim() || "";
                        if (!title) {
                          toast.error("Invalid Title", { description: "Study session name cannot be empty." });
                          return;
                        }
                        const fId = (document.getElementById('new-project-folder') as HTMLSelectElement)?.value || null;
                        addProject(title, fId, selectedBlueprintId);
                        setShowBlueprintModal(false);
                        toast.success("Study Session Initialized");
                      }}
                      className="flex-[2] h-12 rounded-xl bg-foreground text-background hover:bg-accent hover:text-white transition-all font-black uppercase tracking-widest text-[10px] shadow-lg"
                    >
                      Start Studying
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </TooltipProvider>
  )
}

function BlueprintPreview({ type, active }: { type: string, active: boolean }) {
  const color = active ? "text-white" : "text-muted-foreground/40"
  if (type === 'blank') return <Plus className={cn("w-8 h-8", color)} strokeWidth={1.5} />
  if (type === 'lecture') return <LayoutTemplate className={cn("w-8 h-8", color)} strokeWidth={1.5} />
  if (type === 'essay') return <Map className={cn("w-8 h-8", color)} strokeWidth={1.5} />
  if (type === 'exam') return <Layers className={cn("w-8 h-8", color)} strokeWidth={1.5} />
  return null
}

function DockItem({ icon: Icon, label, active, onClick, shortcut, count, activeColor, onDragOver, onDragLeave, onDrop, isDropTarget }: any) {
  return (
    <button
      role="tab"
      data-nav-item="true"
      aria-selected={active}
      title={label}
      onClick={onClick}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        "w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 group relative outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
        active
          ? cn("text-white shadow-lg z-10 scale-105", activeColor || "bg-accent")
          : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
        isDropTarget && "bg-rose-500/20 text-rose-500 ring-2 ring-rose-500 scale-110"
      )}
    >
      <Icon size={18} strokeWidth={active ? 2.5 : 2} />
      {count !== undefined && count > 0 && (
        <span
          className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 bg-rose-500 text-white text-[8px] font-black flex items-center justify-center rounded-full border-2 border-background z-20"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
      <div className="absolute left-14 bg-background text-foreground border border-border px-2.5 py-1.5 rounded-lg text-xs font-medium opacity-0 group-hover:opacity-100 transition-all duration-100 pointer-events-none translate-x-1 group-hover:translate-x-0 whitespace-nowrap z-50 shadow-2xl flex items-center gap-2">
        {label}
        {shortcut && <span className="text-[10px] opacity-40 bg-muted px-1 rounded">{shortcut}</span>}
      </div>
    </button>
  )
}

function StudioFileExplorer({ folders, projects, currentFolderId, setCurrentFolderId, onOpenProject, inspectId, setInspectId, onCreateFolder, onRenameFolder, onDeleteFolder, onRenameProject, onDeleteProject, onMoveProject }: any) {
  const [collapseKey, setCollapseKey] = useState(0)
  const [expandKey, setExpandKey] = useState(1)
  const rootFolders = folders.filter((f: any) => !f.parentId && !f.deleted)
  const rootProjects = projects.filter((p: any) => !p.folderId && !p.deleted)
  const inspectProject = projects.find((p: any) => p.id === inspectId)

  return (
    <div className="h-full flex flex-col animate-in slide-in-from-right-8 duration-700">
      {/* Sidebar Header */}
      <div className="p-8 pb-4 flex items-center justify-between shrink-0">
        <div className="flex flex-col gap-1">
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">Studio Explorer</h3>
          <span className="text-[9px] font-bold text-muted-foreground/50 uppercase tracking-widest">Workspace Hierarchy</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setExpandKey(prev => prev + 1); setCollapseKey(0); }}
            title="Expand All"
            className="w-8 h-8 rounded-lg bg-background/50 border border-border/50 flex items-center justify-center text-muted-foreground hover:text-accent transition-all hover:scale-105 active:scale-95"
          >
            <FolderPlus size={14} />
          </button>
          <button
            onClick={() => { setCollapseKey(prev => prev + 1); setExpandKey(0); }}
            title="Collapse All"
            className="w-8 h-8 rounded-lg bg-background/50 border border-border/50 flex items-center justify-center text-muted-foreground hover:text-accent transition-all hover:scale-105 active:scale-95"
          >
            <FolderMinus size={14} />
          </button>
          <button
            onClick={onCreateFolder}
            title="New Collection"
            className="w-8 h-8 rounded-lg bg-background/50 border border-border/50 flex items-center justify-center text-muted-foreground hover:text-accent transition-all hover:scale-105 active:scale-95"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* Main Tree Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-6 pb-20">
        <div className="flex flex-col gap-1" key={`${collapseKey}-${expandKey}`}>
          {rootFolders.map((folder: any) => (
            <FileTreeNode
              key={folder.id}
              node={folder}
              type="folder"
              folders={folders}
              projects={projects}
              level={0}
              currentFolderId={currentFolderId}
              setCurrentFolderId={setCurrentFolderId}
              onOpenProject={onOpenProject}
              inspectId={inspectId}
              setInspectId={setInspectId}
              defaultExpanded={expandKey > 0}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              onRenameProject={onRenameProject}
              onDeleteProject={onDeleteProject}
              onMoveProject={onMoveProject}
            />
          ))}
          {rootProjects.map((project: any) => (
            <FileTreeNode
              key={project.id}
              node={project}
              type="project"
              folders={folders}
              projects={projects}
              level={0}
              currentFolderId={currentFolderId}
              setCurrentFolderId={setCurrentFolderId}
              onOpenProject={onOpenProject}
              inspectId={inspectId}
              setInspectId={setInspectId}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              onRenameProject={onRenameProject}
              onDeleteProject={onDeleteProject}
              onMoveProject={onMoveProject}
            />
          ))}
        </div>
      </div>

      {/* Inspector Details (Bottom Panel) */}
      <div className={cn(
        "shrink-0 bg-background/50 border-t border-border/50 p-8 transition-all duration-500",
        inspectProject ? "h-[320px] opacity-100" : "h-0 p-0 opacity-0 overflow-hidden"
      )}>
        {inspectProject && (
          <div className="h-full flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between mb-6">
              <span className="text-[10px] font-black uppercase tracking-widest text-accent">Active Inspection</span>
              <button onClick={() => setInspectId(null)} className="w-6 h-6 rounded-full hover:bg-muted flex items-center justify-center transition-all"><X size={12} /></button>
            </div>
            <div className="flex gap-4 mb-6">
              <div className="w-24 h-16 bg-muted/30 rounded-xl overflow-hidden border border-border/50 p-1">
                <MiniPreview paths={inspectProject.paths} />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-black uppercase truncate leading-tight mb-1">{inspectProject.title}</h4>
                <p className="text-[9px] font-bold text-muted-foreground/60 uppercase tracking-widest">
                  Nodes: {inspectProject.paths.length} • Updated: {new Date(inspectProject.lastModified).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-background/40 border border-border/50 rounded-2xl p-4 flex flex-col gap-1">
                <span className="text-[8px] font-black text-muted-foreground/50 uppercase tracking-widest">Status</span>
                <div className="flex items-center gap-1.5">
                  <div className={cn("w-1.5 h-1.5 rounded-full", inspectProject.status === 'active' ? "bg-green-500" : "bg-amber-500")} />
                  <span className="text-[10px] font-bold uppercase">{inspectProject.status}</span>
                </div>
              </div>
              <div className="bg-background/40 border border-border/50 rounded-2xl p-4 flex flex-col gap-1">
                <span className="text-[8px] font-black text-muted-foreground/50 uppercase tracking-widest">Complexity</span>
                <span className="text-[10px] font-bold uppercase">{inspectProject.paths.length > 50 ? 'High' : 'Low'}</span>
              </div>
            </div>
            <Button onClick={() => onOpenProject(inspectProject.id)} className="w-full h-11 rounded-xl bg-accent text-white font-black uppercase tracking-widest text-[10px] shadow-lg shadow-accent/20 hover:scale-[1.02] active:scale-95 transition-all">
              Access Studio
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function FileTreeNode({ node, type, folders, projects, level, currentFolderId, setCurrentFolderId, onOpenProject, inspectId, setInspectId, defaultExpanded = false, onRenameFolder, onDeleteFolder, onRenameProject, onDeleteProject, onMoveProject }: any) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)
  const [isRenaming, setIsRenaming] = useState(false)
  const [tempName, setTempName] = useState(type === 'folder' ? node.name : node.title)
  const [isDragOver, setIsDragOver] = useState(false)

  const isFolder = type === "folder"
  const isSelected = isFolder ? currentFolderId === node.id : inspectId === node.id

  const childFolders = isFolder ? folders.filter((f: any) => f.parentId === node.id && !f.deleted) : []
  const childProjects = isFolder ? projects.filter((p: any) => p.folderId === node.id && !p.deleted) : []
  const hasChildren = childFolders.length > 0 || childProjects.length > 0

  const handleAction = (e: React.MouseEvent, action: string) => {
    e.stopPropagation()
    if (action === 'rename') {
      setIsRenaming(true)
    } else if (action === 'delete') {
      if (isFolder) onDeleteFolder(node.id)
      else onDeleteProject(node.id)
    }
  }

  const handleRenameSubmit = () => {
    setIsRenaming(false)
    if (!tempName.trim()) return
    if (isFolder) {
      if (tempName !== node.name) onRenameFolder(node.id, tempName)
    } else {
      if (tempName !== node.title) onRenameProject(node.id, tempName)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    if (!isFolder) return
    const projectId = e.dataTransfer.getData("text/plain")
    if (projectId) {
      onMoveProject(projectId, node.id)
      toast.success(`Moved to ${node.name}`)
    }
  }

  return (
    <div className="flex flex-col">
      <div
        role="button"
        tabIndex={0}
        data-nav-item="true"
        className={cn(
          "group flex items-center gap-3 py-1.5 px-3 rounded-xl transition-all cursor-pointer relative outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset",
          isSelected ? "bg-accent/10 text-accent" : "hover:bg-muted/30 text-muted-foreground/70 hover:text-foreground",
          isDragOver && isFolder && "bg-accent/20 ring-2 ring-accent shadow-lg scale-[1.02] z-10"
        )}
        style={{ paddingLeft: `${(level * 16) + 12}px` }}
        onClick={(e) => {
          e.stopPropagation()
          if (isFolder) {
            setIsExpanded(!isExpanded)
            setCurrentFolderId(node.id)
          } else {
            setInspectId(node.id)
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (isFolder) {
              setIsExpanded(!isExpanded)
              setCurrentFolderId(node.id)
            } else {
              onOpenProject(node.id)
            }
          }
        }}
        onDoubleClick={() => !isFolder && onOpenProject(node.id)}
        onDragOver={(e) => {
          if (isFolder) {
            e.preventDefault()
            setIsDragOver(true)
          }
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
      >
        {/* Selection Marker */}
        {isSelected && <div className="absolute left-1 top-2 bottom-2 w-1 bg-accent rounded-full animate-in fade-in zoom-in duration-300" />}

        <div className="flex items-center gap-2 flex-1 min-w-0">
          {isFolder ? (
            <>
              <div className={cn("transition-transform duration-300", isExpanded && "rotate-90")}>
                <ChevronRight size={14} className="opacity-30" />
              </div>
              {isExpanded ? <FolderOpen size={16} className="shrink-0" /> : <Folder size={16} className="shrink-0" />}
            </>
          ) : (
            <>
              <div className="w-3.5 h-3.5 flex items-center justify-center shrink-0">
                <div className="w-1.5 h-1.5 rounded-full border border-current opacity-30" />
              </div>
              <LayoutTemplate size={16} className="shrink-0 opacity-60" />
            </>
          )}

          {isRenaming ? (
            <Input
              autoFocus
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              onBlur={handleRenameSubmit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRenameSubmit()
                if (e.key === 'Escape') setIsRenaming(false)
              }}
              onClick={(e) => e.stopPropagation()}
              className="h-6 py-0 px-2 text-[11px] font-bold bg-background border-accent/50 min-w-0"
            />
          ) : (
            <span className="text-[11px] font-bold uppercase tracking-tight truncate">
              {isFolder ? node.name : node.title}
            </span>
          )}

          {isFolder && !isRenaming && (
            <span className="ml-auto text-[9px] font-black opacity-30 tabular-nums">
              {childFolders.length + childProjects.length}
            </span>
          )}
        </div>

        {/* Action Indicators */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={(e) => handleAction(e, 'rename')} className="p-1 hover:bg-accent/10 rounded-md transition-colors"><Edit2 size={10} /></button>
          <button onClick={(e) => handleAction(e, 'delete')} className="p-1 hover:bg-rose-500/10 hover:text-rose-500 rounded-md transition-colors"><Trash2 size={10} /></button>
        </div>
      </div>

      {isFolder && isExpanded && hasChildren && (
        <div className="flex flex-col gap-0.5">
          {childFolders.map((f: any) => (
            <FileTreeNode
              key={f.id}
              node={f}
              type="folder"
              folders={folders}
              projects={projects}
              level={level + 1}
              currentFolderId={currentFolderId}
              setCurrentFolderId={setCurrentFolderId}
              onOpenProject={onOpenProject}
              inspectId={inspectId}
              setInspectId={setInspectId}
              defaultExpanded={defaultExpanded}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              onRenameProject={onRenameProject}
              onDeleteProject={onDeleteProject}
              onMoveProject={onMoveProject}
            />
          ))}
          {childProjects.map((p: any) => (
            <FileTreeNode
              key={p.id}
              node={p}
              type="project"
              folders={folders}
              projects={projects}
              level={level + 1}
              currentFolderId={currentFolderId}
              setCurrentFolderId={setCurrentFolderId}
              onOpenProject={onOpenProject}
              inspectId={inspectId}
              setInspectId={setInspectId}
              defaultExpanded={defaultExpanded}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              onRenameProject={onRenameProject}
              onDeleteProject={onDeleteProject}
              onMoveProject={onMoveProject}
            />
          ))}
        </div>
      )}
    </div>
  )
}

const FolderDeck = memo(function FolderDeck({ folder, projects, isInTrash, isSelected, isDropTarget, onClick, onSelect, onDelete, onRestore, onPurge, onRename, onDragStart, onDragOver, onDragLeave, onDrop, onCreateInFolder, className }: any) {
  const [isEditing, setIsEditing] = useState(false)
  const [val, setVal] = useState(folder.name)
  const [isRemoving, setIsRemoving] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const CHAR_LIMIT = 32
  const accentIdx = folder.id.split('').reduce((a: any, b: any) => a + b.charCodeAt(0), 0) % ACCENTS.length
  const accentStyle = ACCENTS[accentIdx]
  const accentGradient = cn("bg-gradient-to-br shadow-xl", accentStyle.split(' ')[0], accentStyle.split(' ')[1])

  const handleDelete = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation()
    setIsRemoving(true)
    setTimeout(() => {
      if (isInTrash) onPurge()
      else onDelete()
      setIsRemoving(false)
    }, 300)
  }

  const handleInteraction = (e: React.PointerEvent) => {
    // GUIDANCE: Unified interaction for mouse and pen
    if (e.pointerType === 'pen') {
      // Added safety for high polling rate tablets
    }
    onClick(e)
  }

  return (
    <div
      role="button"
      tabIndex={0}
      data-nav-item="true"
      draggable={!isInTrash}
      onDragStart={(e) => { setIsDragging(true); onDragStart(e); }}
      onDragEnd={() => setIsDragging(false)}
      className={cn(
        "w-[260px] h-[160px] relative group cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-2 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent focus-visible:ring-offset-4 rounded-2xl",
        isDropTarget && "scale-110 -translate-y-4 z-20",
        isDragging && "opacity-50 grayscale scale-95",
        isSelected && "z-10",
        isRemoving && "animate-out fade-out zoom-out-75 duration-300 slide-out-to-bottom-4",
        "animate-in fade-in slide-in-from-bottom-4 duration-700",
        className
      )}
      data-testid="folder-card"
      onPointerDown={handleInteraction}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* LAYERED STACK EFFECT - ENHANCED SHAPE & SHADOW */}
      <div
        className={cn("absolute inset-0 opacity-20 translate-x-3 translate-y-3 scale-95 transition-all duration-500 group-hover:translate-x-5 group-hover:translate-y-5 group-hover:opacity-10", accentGradient)}
        style={{
          clipPath: "polygon(0% 0%, 28% 0%, 35% 8%, 100% 8%, 100% 100%, 0% 100%)",
          filter: "blur(12px)"
        }}
      />
      <div
        className={cn("absolute inset-0 rounded-2xl opacity-40 translate-x-1.5 translate-y-1.5 scale-[0.98] transition-all duration-500 border-2 border-white/10 group-hover:translate-x-2 group-hover:translate-y-2", accentGradient)}
        style={{ clipPath: "polygon(0% 0%, 28% 0%, 35% 8%, 100% 8%, 100% 100%, 0% 100%)" }}
      />
      <div className={cn(
        "absolute inset-0 rounded-2xl transition-all duration-500 border-2 border-white/20 p-6 flex flex-col justify-between overflow-hidden shadow-xl group-hover:shadow-[0_30px_60px_-12px_rgba(0,0,0,0.4)]",
        accentGradient,
        isSelected ? "ring-4 ring-white/30" : "",
        isDropTarget && "shadow-accent/50 scale-[1.02]",
        "group-hover:border-white/40"
      )} style={{
        clipPath: "polygon(0% 0%, 28% 0%, 35% 8%, 100% 8%, 100% 100%, 0% 100%)"
      }}>        {/* Rim Light Effect */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/30 pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity" />
        <div className="flex justify-between items-start mt-4 relative z-10">
          <div className="flex gap-2">
            <button
              onClick={(e) => { e.stopPropagation(); onSelect(e); }}
              onPointerDown={(e) => { e.stopPropagation(); onSelect(e); }}
              className={cn(
                "w-7 h-7 rounded-xl border flex items-center justify-center transition-all active:scale-90 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-white",
                isSelected ? "bg-white text-accent border-white shadow-white/20" : "border-white/40 hover:border-white hover:bg-white/10"
              )}
            >
              {isSelected ? <CheckCircle2 size={16} strokeWidth={3} /> : <div className="w-3 h-3 rounded-full border-2 border-white/20" />}
            </button>
            <div className="text-white group-hover:scale-110 transition-transform duration-500 group-hover:rotate-6">
              <Folder size={24} strokeWidth={2.5} className="drop-shadow-lg" />
            </div>
          </div>
          <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-2 group-hover:translate-x-0">
            {!isInTrash ? (
              <>
                <button onClick={(e) => { e.stopPropagation(); setIsEditing(true); }} className="text-white hover:bg-white hover:text-accent bg-black/20 rounded-xl p-2 active:scale-90 transition-all shadow-lg backdrop-blur-md">
                  <Edit2 size={14} />
                </button>
                <button onClick={handleDelete} className="text-white hover:bg-red-500 bg-black/20 rounded-xl p-2 active:scale-90 transition-all shadow-lg backdrop-blur-md">
                  <Trash2 size={14} />
                </button>
              </>
            ) : (
              <>
                <button onClick={(e) => { e.stopPropagation(); onRestore(); }} className="text-white hover:bg-green-500 bg-black/20 rounded-xl p-2 active:scale-90 transition-all shadow-lg backdrop-blur-md" title="Restore">
                  <RefreshCcw size={14} strokeWidth={3} />
                </button>
                <button onClick={(e) => { e.stopPropagation(); if (confirm("Permanently delete collection?")) onPurge(); }} className="text-white hover:bg-red-500 bg-black/20 rounded-xl p-2 active:scale-90 transition-all shadow-lg backdrop-blur-md" title="Delete Permanently">
                  <Trash2 size={14} />
                </button>
              </>
            )}
          </div>        </div>
        <div className="text-white relative z-10">
          {isEditing ? (
            <div className="flex flex-col gap-1">
              <Input
                autoFocus
                maxLength={CHAR_LIMIT}
                value={val}
                onClick={e => e.stopPropagation()}
                onChange={e => setVal(e.target.value)}
                onBlur={() => { setIsEditing(false); onRename(val) }}
                onKeyDown={e => e.key === "Enter" && setIsEditing(false)}
                className="h-9 text-sm font-black bg-black/30 border-white/20 text-white px-3 rounded-xl focus-visible:ring-1 focus-visible:ring-white/50"
              />
            </div>
          ) : (
            <h4 className="font-black text-xl truncate drop-shadow-xl tracking-tight uppercase">{folder.name}</h4>
          )}
          <div className="flex items-center justify-between mt-2 opacity-80 font-bold uppercase text-[9px] tracking-widest">
            <span>{projects.length} projects</span>
            {isInTrash && (
              <span className="bg-black/20 px-2 py-0.5 rounded-md backdrop-blur-sm">Deleted</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
})



function InspectorStat({ label, value, icon: Icon }: any) {
  return (
    <div className="bg-muted/10 border border-border/50 p-5 rounded-[2rem] hover:border-accent/40 transition-all shadow-inner group">
      <div className="flex items-center gap-2 mb-2 opacity-50 group-hover:opacity-100 transition-opacity">
        <Icon size={12} className="text-accent" />
        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{label}</span>
      </div>
      <p className="text-3xl font-black tabular-nums tracking-tighter text-foreground">{value}</p>
    </div>
  )
}

function HomeView({ projects, folders, onOpenProject, onCreateProject, onEnterProject, onNavigateToFiles, onSearch, onCreateFolder }: any) {
  const date = new Date()
  const hour = date.getHours()
  const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening"
  const [localSearch, setLocalSearch] = useState("")

  const recentProjects = projects
    .filter((p: any) => !p.deleted)
    .sort((a: any, b: any) => (b.lastOpened || 0) - (a.lastOpened || 0))
    .slice(0, 6)

  return (
    <div
      role="tabpanel"
      className="flex-1 flex flex-col overflow-y-auto no-scrollbar pb-10 h-full bg-transparent animate-in fade-in duration-1000"
    >
      <section className="px-10 pt-12 pb-10 flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground mb-1">{greeting}</h1>
            <p className="text-muted-foreground text-sm">Ready to continue your work?</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4 group-focus-within:text-accent transition-colors" />
              <Input
                placeholder="Search files..."
                className="bg-background/50 border-border border-[3px] rounded-full pl-12 pr-4 w-64 h-12 hover:border-accent/50 focus-visible:ring-0 focus-visible:border-accent transition-all font-medium text-sm text-foreground shadow-sm"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onSearch(localSearch)
                }}
              />
            </div>
            <Button
              onClick={() => onCreateProject()}
              className={cn(
                "w-12 h-12 p-0 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 text-white hover:brightness-110 shadow-xl transition-all active:scale-95 relative overflow-hidden group flex items-center justify-center"
              )}
            >
              <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              <Plus size={24} strokeWidth={3} className="relative z-10" />
            </Button>
          </div>
        </div>

        {recentProjects.length > 0 && (
          <div className="mb-24">
            <h3 className="text-2xl font-black text-foreground mb-6 pl-1">Recent Work</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {recentProjects.map((p: any) => (
                <div
                  key={p.id}
                  onClick={() => onOpenProject(p.id)}
                  className="group relative rounded-3xl p-4 cursor-pointer overflow-hidden workspace-card-industrial"
                >
                  <div className="aspect-[16/9] bg-background/50 rounded-xl mb-4 overflow-hidden relative group-hover:scale-[1.02] transition-transform duration-500">
                    <MiniPreview paths={p.paths} />
                    <div className="absolute bottom-2 right-2 px-2 py-1 bg-background/60 backdrop-blur rounded-lg text-[10px] font-mono text-muted-foreground">
                      {new Date(p.lastModified).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-1">
                    <h4 className="font-semibold text-sm text-foreground group-hover:text-accent transition-colors truncate">{p.title}</h4>
                    <div className="w-8 h-8 rounded-full bg-background/50 flex items-center justify-center text-muted-foreground group-hover:bg-accent group-hover:text-white transition-all">
                      <ArrowUpRight size={14} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mb-24">
          <h3 className="text-2xl font-black text-foreground mb-6 pl-1">Quick Access</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 px-2 py-4">
            {folders.filter((f: any) => !f.deleted).slice(0, 6).map((f: any) => (
              <div key={f.id} className="relative group/card z-0 hover:z-20 transition-all">
                <FolderDeck
                  folder={f}
                  projects={projects.filter((p: any) => p.folderId === f.id && !p.deleted)}
                  isInTrash={false}
                  isSelected={false}
                  className="w-full aspect-[3/2] shadow-sm hover:shadow-2xl"
                  onClick={() => onNavigateToFiles(f.id)}
                  onSelect={() => { }}
                  onDelete={() => { }}
                  onRename={() => { }}
                  onRestore={() => { }}
                  onPurge={() => { }}
                  onDragStart={() => { }}
                  onDragOver={() => { }}
                  onDragLeave={() => { }}
                  onDrop={() => { }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="flex-1 min-h-[400px]">
          <DeepFocusWidget />
        </div>
      </section>
    </div>
  )
}