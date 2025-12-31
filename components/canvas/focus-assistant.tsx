"use client"

import { useState, useEffect, useRef } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { cn } from "@/lib/utils"
import { Play, Pause, RotateCcw, X, Zap, Coffee, ChevronUp, SlidersHorizontal } from "lucide-react"
import { Slider } from "@/components/ui/slider"

export function FocusAssistant() {
  const { 
    focusMode, toggleFocusMode, 
    timerSeconds, timerType, isTimerRunning, 
    focusDuration, breakDuration,
    toggleTimer, resetTimer, setTimerType,
    setFocusDuration, setBreakDuration
  } = useCanvasStore()
  
  const [isExpanded, setIsExpanded] = useState(false)
  const [showTexture, setShowTexture] = useState(true)

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  if (!focusMode) return null

  const currentMax = timerType === 'work' ? focusDuration * 60 : breakDuration * 60
  const progress = (timerSeconds / currentMax) * 100

  return (
    <>
      {/* 1. PAPER TEXTURE OVERLAY */}
      {showTexture && (
        <div className="fixed inset-0 z-[5] pointer-events-none opacity-[0.03] dark:opacity-[0.05] mix-blend-multiply dark:mix-blend-overlay"
             style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='1'/%3E%3C/svg%3E")` }}
        />
      )}

      {/* 2. FOCUS WIDGET */}
      <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[1100] animate-in slide-in-from-top-4 duration-500">
        <div className={cn(
          "glass-hud transition-all duration-300 overflow-hidden shadow-2xl border-accent/20",
          isExpanded ? "rounded-[2rem] p-6 w-80 bg-background/95 backdrop-blur-xl" : "p-2 pr-4 rounded-full flex items-center gap-4 pl-4"
        )}>
          
          {/* COMPACT VIEW */}
          {!isExpanded ? (
            <>
              <div className="flex flex-col items-center">
                 <button onClick={() => setIsExpanded(true)} className="flex items-center gap-2 group">
                    <span className={cn("text-[10px] font-black uppercase tracking-widest", timerType === 'work' ? "text-accent" : "text-emerald-500")}>
                      {timerType}
                    </span>
                    <ChevronUp size={12} className="text-muted-foreground group-hover:text-foreground transition-colors rotate-180" />
                 </button>
              </div>

              <div className="h-8 w-px bg-border" />

              <div className="flex items-center gap-3">
                <span className={cn("text-2xl font-mono font-bold tabular-nums tracking-tight", isTimerRunning ? (timerType === 'work' ? "text-accent" : "text-emerald-500") : "text-foreground/60")}>
                  {formatTime(timerSeconds)}
                </span>
                
                <button 
                  onClick={toggleTimer}
                  className={cn(
                    "w-8 h-8 rounded-full text-white flex items-center justify-center transition-colors shadow-lg active:scale-95",
                    timerType === 'work' ? "bg-accent hover:bg-accent/90 shadow-accent/30" : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/30"
                  )}
                >
                  {isTimerRunning ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
                </button>
              </div>

              <div className="h-8 w-px bg-border" />
              
              <button 
                 onClick={() => setShowTexture(!showTexture)}
                 className={cn("text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded transition-colors", showTexture ? "text-accent bg-accent/10" : "text-foreground/40 hover:text-foreground")}
              >
                Tex
              </button>

              <button 
                onClick={toggleFocusMode}
                className="w-6 h-6 rounded-full flex items-center justify-center text-foreground/40 hover:text-red-500 hover:bg-red-500/10 transition-colors"
              >
                <X size={14} />
              </button>
            </>
          ) : (
            /* EXPANDED VIEW (Focus Engine) */
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn(
                    "w-8 h-8 rounded-xl flex items-center justify-center shadow-lg",
                    timerType === 'work' ? "bg-accent/10 text-accent" : "bg-emerald-500/10 text-emerald-500"
                  )}>
                    {timerType === 'work' ? <Zap size={16} fill="currentColor" /> : <Coffee size={16} fill="currentColor" />}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                    {timerType === 'work' ? 'Deep Focus' : 'Chill Break'}
                  </span>
                </div>
                <div className="flex gap-2">
                   <button onClick={() => setIsExpanded(false)} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center transition-colors"><ChevronUp size={14} /></button>
                   <button onClick={toggleFocusMode} className="w-8 h-8 rounded-full hover:bg-red-500/10 hover:text-red-500 flex items-center justify-center transition-colors"><X size={14} /></button>
                </div>
              </div>

              <div className="relative flex flex-col items-center justify-center py-2">
                <div className={cn("text-6xl font-black font-mono tracking-tighter tabular-nums mb-4", timerType === 'work' ? "text-foreground" : "text-emerald-500")}>
                  {formatTime(timerSeconds)}
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden shadow-inner">
                   <div 
                     className={cn("h-full transition-all duration-1000 ease-linear shadow-[0_0_15px_rgba(var(--accent-rgb),0.3)]", timerType === 'work' ? "bg-accent" : "bg-emerald-500")}
                     style={{ width: `${progress}%` }}
                   />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                 <button 
                   onClick={toggleTimer}
                   className={cn(
                     "h-14 rounded-2xl flex items-center justify-center transition-all active:scale-95 shadow-xl group text-white",
                     timerType === 'work' ? "bg-accent hover:brightness-110 shadow-accent/20" : "bg-emerald-500 hover:brightness-110 shadow-emerald-500/20"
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

              <div className="space-y-6 pt-6 border-t border-border/50 text-left">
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
          )}
        </div>
      </div>
    </>
  )
}
