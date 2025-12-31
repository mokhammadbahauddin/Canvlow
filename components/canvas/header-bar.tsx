"use client"

import { ChevronLeft, Cloud, Menu, Share2, Download, MousePointer2, Move, RotateCw, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "next-themes"

export function HeaderBar() {
  const { setTheme, theme } = useTheme()

  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 pointer-events-none">
      {/* LEFT: Navigation & File Info */}
      <div className="flex items-center gap-3 pointer-events-auto">
        <div className="h-10 w-10 bg-foreground/5 backdrop-blur-xl border border-white/10 rounded-xl flex items-center justify-center cursor-pointer hover:bg-foreground/10 transition-colors group">
          <ChevronLeft className="text-foreground/50 group-hover:text-foreground transition-colors" size={20} />
        </div>
        
        <div className="flex flex-col justify-center h-10 px-4 bg-background/60 backdrop-blur-xl border border-border/50 rounded-xl shadow-sm cursor-text hover:border-indigo-500/30 transition-all group">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-foreground/80 font-mono group-hover:text-indigo-500 transition-colors">Untitled Project</span>
            <Cloud size={10} className="text-indigo-500" />
          </div>
          <span className="text-[9px] font-medium text-foreground/30">Last edited just now</span>
        </div>
      </div>

      {/* CENTER: Toolbar Placeholder (If you want to move CreativeDock here later) */}

      {/* RIGHT: Actions */}
      <div className="flex items-center gap-2 pointer-events-auto">
        <div className="flex items-center gap-1 p-1 bg-background/60 backdrop-blur-xl border border-border/50 rounded-xl shadow-sm">
           <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-foreground/5 text-foreground/60">
             <Share2 size={16} />
           </Button>
           <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-foreground/5 text-foreground/60">
             <Download size={16} />
           </Button>
           <div className="w-px h-4 bg-border/50 mx-1" />
           <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-foreground/5 text-foreground/60" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
             <Menu size={16} />
           </Button>
        </div>
        
        <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500 font-bold text-xs">
          AI
        </div>
      </div>
    </div>
  )
}
