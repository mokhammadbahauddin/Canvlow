"use client"

import React, { useState, useMemo, useEffect, useRef, memo } from "react"
import { 
  Search, X, icons, Check
} from "lucide-react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"

// 1. Smart Categorization Engine
const CATEGORY_MAP: Record<string, string[]> = {
  "Arrows": ["Arrow", "Chevron", "Move", "Refresh", "Rotate", "Trending"],
  "Media": ["Play", "Pause", "Volume", "Video", "Mic", "Audio", "Music", "Disc", "Film", "Speaker", "Headphones"],
  "System": ["File", "Folder", "Settings", "Bell", "Lock", "Unlock", "Trash", "Save", "Clipboard", "Archive", "Database", "Cpu", "HardDrive", "Terminal", "Power"],
  "Business": ["Briefcase", "Building", "Chart", "Table", "Presentation", "Landmark", "Coins", "Banknote", "Wallet", "CreditCard", "Dollar", "Percent", "Calculator"],
  "Weather": ["Sun", "Moon", "Cloud", "Rain", "Snow", "Wind", "Sunrise", "Sunset", "Thermometer", "Waves"],
  "Design": ["Palette", "Shapes", "Box", "Layers", "Component", "Pen", "Eraser", "Highlighter", "Triangle", "Hexagon", "Octagon", "Square", "Circle", "Layout", "Crop", "Type", "MousePointer", "Crosshair"],
  "Communication": ["Mail", "Message", "Phone", "Share", "Send", "AtSign", "Speech", "Languages", "Globe"],
  "Nature": ["Leaf", "Tree", "Flower", "Sprout", "Fish", "Bird", "Dog", "Cat", "Rabbit", "Bug", "Flame", "Droplet"],
  "Health": ["Heart", "Pulse", "Brain", "Dna", "Atom", "Microscope", "Flask", "Hospital"],
  "Travel": ["Plane", "Ship", "Car", "Bus", "Truck", "Bike", "Map", "Compass", "Navigation", "Anchor", "Ticket"],
  "Magic": ["Sparkles", "Star", "Diamond", "Zap", "Rocket", "Ghost", "Skull", "Bomb", "Target", "Magnet", "Infinity", "Lightbulb", "Trophy", "Gift"]
}

const getCategory = (name: string): string => {
  for (const [cat, keywords] of Object.entries(CATEGORY_MAP)) {
    if (keywords.some(k => name.includes(k))) return cat
  }
  return "Other"
}

const ALL_LUCIDE_ICONS = Object.entries(icons).map(([name, IconComponent]) => ({
  name,
  icon: IconComponent,
  cat: getCategory(name)
}))

// Memoized Icon Button for performance
const IconItem = memo(({ item, onInject }: { item: any, onInject: (name: string) => void }) => {
  const Icon = item.icon
  return (
    <button
      onClick={() => onInject(item.name)}
      className="group flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-foreground/5 hover:bg-indigo-500/10 border border-transparent hover:border-indigo-500/20 transition-all active:scale-95"
    >
      <Icon size={24} className="text-foreground/60 group-hover:text-indigo-500 transition-colors" />
      <span className="text-[8px] font-bold text-foreground/20 group-hover:text-indigo-500/60 uppercase truncate px-1 w-full text-center">
        {item.name}
      </span>
    </button>
  )
})
IconItem.displayName = "IconItem"

export function StudioVault() {
  const { showVault, toggleVault, addIcon, panX, panY, scale, panelPositions, setPanelPosition } = useCanvasStore()
  const [search, setSearch] = useState("")
  const [activeCat, setActiveCat] = useState("All")
  const vaultRef = useRef<HTMLDivElement>(null)
  const posRef = useRef({ x: 100, y: 100 })

  useEffect(() => {
    if (panelPositions["vault"]) {
      posRef.current = panelPositions["vault"]
    } else {
      posRef.current = { x: window.innerWidth / 2 - 430, y: 100 }
    }
    updateVaultTransform()
  }, [panelPositions, showVault])

  const updateVaultTransform = () => {
    if (vaultRef.current) {
      vaultRef.current.style.transform = `translate(${posRef.current.x}px, ${posRef.current.y}px)`
    }
  }

  const handleDragVault = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement
    if (target.closest('button') || target.closest('input')) return
    
    e.stopPropagation()
    const startX = e.clientX - posRef.current.x
    const startY = e.clientY - posRef.current.y

    const onMove = (m: MouseEvent) => {
      posRef.current = { x: m.clientX - startX, y: m.clientY - startY }
      updateVaultTransform()
    }

    const onUp = () => {
      setPanelPosition("vault", posRef.current.x, posRef.current.y)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
  }

  const categories = useMemo(() => ["All", ...Object.keys(CATEGORY_MAP), "Other"], [])

  const filteredIcons = useMemo(() => {
    const query = search.toLowerCase()
    return ALL_LUCIDE_ICONS.filter(i => {
      const matchSearch = i.name.toLowerCase().includes(query)
      const matchCat = activeCat === "All" || i.cat === activeCat
      return matchSearch && matchCat
    }).slice(0, 400) // Limit render to 400 icons for extreme stability
  }, [search, activeCat])

  const handleInject = (iconName: string) => {
    const centerX = (window.innerWidth / 2 - panX) / scale
    const centerY = (window.innerHeight / 2 - panY) / scale
    addIcon({ x: centerX - 32, y: centerY - 32 }, iconName)
    toggleVault()
  }

  if (!showVault) return null

  return (
    <div className="fixed inset-0 z-[150] flex items-start justify-start pointer-events-none animate-in fade-in duration-500">
      <div className="fixed inset-0 bg-background/5 backdrop-blur-[2px] pointer-events-auto" onClick={() => toggleVault()} />
      
      <div 
        ref={vaultRef}
        onMouseDown={handleDragVault}
        className={cn(
          "pro-panel absolute w-full max-w-[860px] p-8 pt-4 rounded-[48px] shadow-[0_64px_128px_-32px_rgba(0,0,0,0.8)] border border-indigo-500/10 pointer-events-auto touch-none transition-shadow",
          "hover:shadow-[0_64px_128px_-16px_rgba(0,0,0,0.9)]"
        )}
        style={{ willChange: "transform" }}
        data-ui="true"
      >
        <div className="w-full flex justify-center py-2 opacity-20 hover:opacity-60 transition-opacity cursor-grab active:cursor-grabbing">
          <div className="w-16 h-1.5 rounded-full bg-foreground/40" />
        </div>

        <div className="flex items-center justify-between mb-8">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.5em]">Studio Library</span>
            <span className="text-2xl font-black text-foreground tracking-tighter">Icon Universe</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/20" size={16} />
              <input 
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${ALL_LUCIDE_ICONS.length}+ icons...`}
                className="pl-10 pr-4 py-2 rounded-2xl bg-foreground/5 border border-transparent focus:border-indigo-500/30 outline-none transition-all w-64 text-sm font-bold"
              />
            </div>
            <button 
              onClick={() => toggleVault()} 
              className="w-10 h-10 rounded-full bg-foreground/5 flex items-center justify-center text-foreground/40 hover:text-foreground transition-all hover:bg-foreground/10"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex gap-2 mb-8 overflow-x-auto pb-2 no-scrollbar">
          {categories.map(cat => (
            <button 
              key={cat} 
              onClick={() => setActiveCat(cat)}
              className={cn(
                "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all flex-shrink-0",
                activeCat === cat ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20" : "bg-foreground/5 text-foreground/40 hover:bg-foreground/10 hover:text-foreground"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3 max-h-[450px] overflow-y-auto pr-4 custom-scrollbar p-1">
          {filteredIcons.map((item) => (
            <IconItem key={item.name} item={item} onInject={handleInject} />
          ))}
        </div>

        <div className="mt-8 pt-4 border-t border-border flex justify-between items-center text-[9px] font-black text-foreground/20 uppercase tracking-widest">
          <span>{filteredIcons.length} {activeCat === "All" ? "Top Results" : "Assets"} Loaded</span>
          <span>Select to inject into Canvas</span>
        </div>
      </div>
    </div>
  )
}