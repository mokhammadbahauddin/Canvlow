"use client"

import { useState, useEffect } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { Play, Pause, RotateCcw, Volume2, VolumeX, Zap, Coffee, Settings2, Waves, Sparkles, Timer } from "lucide-react"
import { cn } from "@/lib/utils"
import { Slider } from "@/components/ui/slider"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export function DeepFocusWidget() {
  const { 
    timerSeconds, timerType, isTimerRunning, isAudioEnabled,
    focusDuration, breakDuration,
    toggleTimer, resetTimer, setTimerType, toggleAudio,
    setFocusDuration, setBreakDuration
  } = useCanvasStore()

  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (!mounted) return null

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60)
    const secs = s % 60
    return { m: mins.toString().padStart(2, '0'), s: secs.toString().padStart(2, '0') }
  }

  const { m, s } = formatTime(timerSeconds)
  const currentMax = (timerType === 'work' ? focusDuration : breakDuration) * 60
  const progressPercent = (timerSeconds / currentMax) * 100
  
  return (
    <div className={cn(
        "w-full flex flex-col lg:flex-row items-center justify-between border border-border/40 rounded-3xl relative overflow-hidden p-10 lg:p-16 gap-12 lg:gap-20 min-h-[600px] transition-all duration-1000 group shadow-2xl bg-background/40 backdrop-blur-3xl"
    )}>
      
      {/* 1. AMBIENT ENGINE */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
         {/* Noise Texture */}
         <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] dark:opacity-[0.07] mix-blend-overlay" />
         
         {/* Dynamic Halo Glows */}
         <div className={cn(
             "absolute top-[-20%] left-[-10%] w-[60%] h-[80%] blur-[120px] transition-all duration-1000 opacity-20",
             timerType === 'work' ? "bg-accent" : "bg-emerald-500"
         )} />
         <div className={cn(
             "absolute bottom-[-20%] right-[-10%] w-[60%] h-[80%] blur-[120px] transition-all duration-1000 opacity-20",
             timerType === 'work' ? "bg-blue-600" : "bg-teal-500"
         )} />

         {/* Animated Floating Particles (Subtle) */}
         <div className="absolute inset-0 bg-grid-dots opacity-[0.05]" />
      </div>

      {/* 2. LEFT: THE LIQUID CHRONOGRAPH */}
      <div className="flex-1 w-full h-full flex items-center justify-center relative z-10">
         <div className="relative w-[340px] h-[340px] md:w-[420px] md:h-[420px] flex items-center justify-center">
            
            {/* Pulsing Outer Glow */}
            <div className={cn(
                "absolute inset-[-20px] rounded-full blur-[60px] transition-all duration-1000",
                isTimerRunning 
                    ? (timerType === 'work' ? "bg-accent/20 opacity-100" : "bg-emerald-500/20 opacity-100") 
                    : "opacity-0"
            )} />

            {/* The Chronograph Shell */}
            <div className={cn(
                "absolute inset-0 rounded-full bg-background/20 backdrop-blur-2xl border-[1px] border-border/50 shadow-[inset_0_0_80px_rgba(0,0,0,0.1)] overflow-hidden isolate ring-1 ring-inset ring-white/10 dark:ring-white/5",
                "before:absolute before:inset-0 before:rounded-full before:bg-gradient-to-tr before:from-transparent before:via-white/5 before:to-transparent"
            )}>
                
                {/* Liquid Level Engine */}
                <div 
                    className={cn(
                        "absolute bottom-0 left-[-50%] right-[-50%] w-[200%] transition-all duration-[2000ms] cubic-bezier(0.19, 1, 0.22, 1) z-0",
                        timerType === 'work' ? "bg-accent/10 dark:bg-accent/20" : "bg-emerald-500/10 dark:bg-emerald-500/20"
                    )}
                    style={{ height: `${progressPercent}%` }}
                >
                    {/* Organic Wave SVG */}
                    <div className={cn(
                        "absolute -top-[10%] left-0 w-full pt-[10%] animate-[flow_12s_linear_infinite] opacity-60",
                        timerType === 'work' ? "fill-accent/30" : "fill-emerald-500/30"
                    )}>
                        <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-24">
                            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z" />
                        </svg>
                    </div>
                </div>

                {/* Glass Highlights */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/10 via-transparent to-black/5 pointer-events-none z-20 mix-blend-overlay" />
            </div>

            {/* Time Typography (The Masterpiece) */}
            <div className="absolute inset-0 flex flex-col items-center justify-center z-30 select-none">
                <div className="flex items-center gap-2 drop-shadow-2xl">
                    <span className="text-8xl md:text-[9.5rem] font-black tracking-tighter text-foreground tabular-nums leading-none">
                        {m}
                    </span>
                    <span className={cn(
                        "text-5xl md:text-7xl font-black mb-2 transition-colors",
                        isTimerRunning ? "text-accent animate-pulse" : "text-muted-foreground/30"
                    )}>{s.startsWith('0') && parseInt(s) < 10 && parseInt(s) % 2 === 0 ? ' ' : ':'}</span>
                    <span className="text-8xl md:text-[9.5rem] font-black tracking-tighter text-foreground tabular-nums leading-none">
                        {s}
                    </span>
                </div>
                
                <div className="mt-8 flex flex-col items-center gap-3">
                    <div className={cn(
                        "px-8 py-2.5 rounded-full border border-border/50 backdrop-blur-xl text-[10px] font-black uppercase tracking-[0.5em] transition-all flex items-center gap-3",
                        isTimerRunning ? "bg-accent text-white shadow-xl shadow-accent/20 border-accent/20" : "bg-muted/30 text-muted-foreground"
                    )}>
                        {isTimerRunning ? <Sparkles size={12} fill="currentColor" /> : <Timer size={12} />}
                        {isTimerRunning ? 'Flow Active' : 'Engage'}
                    </div>
                </div>
            </div>
         </div>
      </div>

      {/* 3. RIGHT: COMMAND HUB */}
      <div className="flex-1 w-full max-w-lg flex flex-col gap-10 relative z-10">
         
         <div className="space-y-2">
            <h3 className="text-5xl font-black uppercase tracking-tighter leading-none">Deep Focus</h3>
            <p className="text-sm font-medium text-muted-foreground">Isolate your environment for maximum creative throughput.</p>
         </div>

         {/* Mode Selector (Tactile Pill) */}
         <div className="bg-muted/30 p-2 rounded-2xl flex gap-2 border border-border/40 backdrop-blur-md">
            <button
                onClick={() => {
                  if (timerType === 'work') toggleTimer()
                  else setTimerType('work')
                }}
                className={cn(
                    "flex-1 flex items-center justify-center gap-3 py-4 rounded-xl transition-all duration-500 font-black uppercase tracking-widest text-[10px] border border-transparent",
                    timerType === 'work' 
                        ? "bg-background text-foreground shadow-xl shadow-black/5 border-border/50"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/40"
                )}
            >
                <Zap size={16} className={cn(timerType === 'work' ? "fill-accent text-accent" : "")} /> 
                {timerType === 'work' && isTimerRunning ? "Running" : "Work"}
            </button>
            <button
                onClick={() => {
                  if (timerType === 'break') toggleTimer()
                  else setTimerType('break')
                }}
                className={cn(
                    "flex-1 flex items-center justify-center gap-3 py-4 rounded-xl transition-all duration-500 font-black uppercase tracking-widest text-[10px] border border-transparent",
                    timerType === 'break' 
                        ? "bg-background text-foreground shadow-xl shadow-black/5 border-border/50"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/40"
                )}
            >
                <Coffee size={16} className={cn(timerType === 'break' ? "fill-emerald-500 text-emerald-500" : "")} /> 
                {timerType === 'break' && isTimerRunning ? "Chilling" : "Break"}
            </button>
         </div>

         {/* Master Control Group */}
         <div className="flex items-center gap-4">
             <button 
                onClick={toggleTimer}
                className={cn(
                    "flex-1 h-24 rounded-2xl flex items-center justify-center gap-4 text-xs font-black uppercase tracking-[0.3em] shadow-2xl transition-all duration-500 hover:scale-[1.02] active:scale-95 group relative overflow-hidden",
                    isTimerRunning 
                        ? "bg-background text-foreground border-2 border-border/50" 
                        : (timerType === 'work' ? "bg-accent text-white shadow-accent/20" : "bg-emerald-500 text-white shadow-emerald-500/20")
                )}
             >
                <div className="relative z-10 flex items-center gap-3">
                    {isTimerRunning ? <Pause fill="currentColor" size={24} /> : <Play fill="currentColor" size={24} className="ml-1" />}
                    <span>{isTimerRunning ? "Pause" : "Start"}</span>
                </div>
                {/* Visual Feedback Overlay */}
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
             </button>

             <Popover>
                <PopoverTrigger asChild>
                    <button className="h-24 w-24 rounded-2xl bg-muted/30 border border-border/40 flex items-center justify-center text-foreground/60 hover:text-foreground hover:bg-background/50 transition-all active:scale-95 group backdrop-blur-xl">
                        <Settings2 size={28} className="group-hover:rotate-90 transition-transform duration-700 cubic-bezier(0.19, 1, 0.22, 1)" />
                    </button>
                </PopoverTrigger>
                <PopoverContent className="w-80 bg-background/95 backdrop-blur-3xl border-border/40 p-8 rounded-2xl shadow-[0_32px_64px_rgba(0,0,0,0.3)] mr-4" align="end" side="top">
                    <div className="space-y-8">
                        <div className="space-y-4">
                            <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                                <span>Focus Intensity</span>
                                <span className="text-accent">{focusDuration}M</span>
                            </div>
                            <Slider 
                                min={5} max={60} step={5}
                                value={[focusDuration]} 
                                onValueChange={([val]) => setFocusDuration(val)}
                                className="cursor-pointer"
                            />
                        </div>
                        <div className="space-y-4">
                            <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                                <span>Recovery Period</span>
                                <span className="text-emerald-500">{breakDuration}M</span>
                            </div>
                            <Slider 
                                min={1} max={30} step={1}
                                value={[breakDuration]} 
                                onValueChange={([val]) => setBreakDuration(val)}
                                className="cursor-pointer"
                            />
                        </div>
                    </div>
                </PopoverContent>
             </Popover>
         </div>

         {/* Utility Matrix */}
         <div className="grid grid-cols-2 gap-4">
            <button 
                onClick={toggleAudio}
                className={cn(
                    "h-16 rounded-xl border flex items-center justify-center gap-3 text-[10px] font-black uppercase tracking-[0.2em] transition-all hover:bg-background/50 backdrop-blur-md",
                    isAudioEnabled 
                        ? "border-accent/30 bg-accent/5 text-accent" 
                        : "border-border/40 bg-muted/20 text-muted-foreground/40"
                )}
            >
                {isAudioEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                {isAudioEnabled ? "Audio Active" : "Silence"}
            </button>

            <button 
                onClick={resetTimer}
                className="h-16 rounded-xl border border-border/40 bg-muted/20 flex items-center justify-center gap-3 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground hover:bg-background/50 transition-all backdrop-blur-md"
            >
                <RotateCcw size={18} /> Re-Sync
            </button>
         </div>

      </div>

      <style jsx>{`
        @keyframes flow {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  )
}
