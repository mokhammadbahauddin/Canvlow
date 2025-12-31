"use client"

import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"

export function StudioClock() {
  const [time, setTime] = useState<Date | null>(null)

  useEffect(() => {
    setTime(new Date())
    const interval = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])

  if (!time) return null

  const hours = time.getHours().toString().padStart(2, '0')
  const minutes = time.getMinutes().toString().padStart(2, '0')
  const seconds = time.getSeconds().toString().padStart(2, '0')

  return (
    <div className="relative group overflow-hidden rounded-[2rem] bg-muted/20 border border-border/40 p-8 flex items-center justify-center min-h-[200px] hover:border-accent/30 transition-colors">
        {/* Background Animation */}
        <div className="absolute inset-0 bg-grid-dots opacity-[0.05]" />
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-accent/5 rounded-full blur-3xl group-hover:bg-accent/10 transition-colors duration-1000" />

        <div className="relative z-10 flex flex-col items-center">
            <div className="flex items-baseline gap-1 font-mono tracking-tighter text-foreground/80 group-hover:text-foreground transition-colors select-none">
                <span className="text-7xl font-black">{hours}</span>
                <span className="text-7xl font-black animate-pulse text-accent">:</span>
                <span className="text-7xl font-black">{minutes}</span>
                <span className="text-xl font-bold text-muted-foreground ml-2 opacity-50">{seconds}</span>
            </div>
            <div className="mt-2 flex items-center gap-3">
                <div className="h-px w-8 bg-border" />
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">Studio Time</span>
                <div className="h-px w-8 bg-border" />
            </div>
            
            <div className="mt-6 flex gap-4">
                <div className="flex flex-col items-center">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">LOC</span>
                    <span className="text-xs font-black">NYC</span>
                </div>
                <div className="w-px h-8 bg-border/50" />
                <div className="flex flex-col items-center">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Session</span>
                    <span className="text-xs font-black text-emerald-500">Active</span>
                </div>
            </div>
        </div>
    </div>
  )
}
