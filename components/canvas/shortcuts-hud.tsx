"use client"

import { useState } from "react"
import { Keyboard, X } from "lucide-react"
import { cn } from "@/lib/utils"

const SHORTCUTS = [
  { keys: ["Space", "Drag"], label: "Pan Canvas" },
  { keys: ["Wheel"], label: "Pan (Trackpad)" },
  { keys: ["Ctrl", "Wheel"], label: "Zoom" },
  { keys: ["R"], label: "Toggle Ruler" },
  { keys: ["Shift", "Wheel"], label: "Rotate Ruler" },
  { keys: ["Ctrl", "G"], label: "Group" },
  { keys: ["Ctrl", "Shift", "G"], label: "Ungroup" },
]

export function ShortcutsHUD() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="fixed bottom-6 left-6 z-50 flex flex-col items-start gap-2">
      {isOpen && (
        <div className="bg-background/80 backdrop-blur-xl border border-border/50 rounded-2xl p-4 shadow-2xl w-64 animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-center justify-between mb-4 border-b border-border/50 pb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-foreground/40">Keyboard Shortcuts</span>
            <button onClick={() => setIsOpen(false)} className="text-foreground/40 hover:text-foreground"><X size={14} /></button>
          </div>
          <div className="space-y-2">
            {SHORTCUTS.map((s, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <span className="text-foreground/70">{s.label}</span>
                <div className="flex gap-1">
                  {s.keys.map(k => (
                    <span key={k} className="px-1.5 py-0.5 rounded-md bg-foreground/5 border border-white/5 text-[9px] font-mono font-bold text-foreground/50">
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "h-8 px-3 rounded-full flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider transition-all",
          isOpen ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20" : "bg-background/60 backdrop-blur-md border border-border/50 text-foreground/50 hover:text-foreground hover:bg-foreground/5"
        )}
      >
        <Keyboard size={12} />
        {isOpen ? "Hide Controls" : "Shortcuts"}
      </button>
    </div>
  )
}
