"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { motion, useMotionValue, useSpring, useTransform, PanInfo, AnimatePresence } from "framer-motion"

// Industrial Pro Palette (Copic-inspired)
const COPIC_COLORS = [
  "#ffffff", "#e5e7eb", "#9ca3af", "#4b5563", "#1f2937", "#111827", "#000000", // Grayscale
  "#fee2e2", "#fca5a5", "#ef4444", "#b91c1c", "#7f1d1d", // Reds
  "#ffedd5", "#fbbf24", "#f59e0b", "#b45309", "#78350f", // Oranges
  "#fef08a", "#facc15", "#ca8a04", "#a16207", // Yellows
  "#d9f99d", "#84cc16", "#65a30d", "#3f6212", // Limes
  "#f0fdf4", "#86efac", "#22c55e", "#15803d", "#14532d", "#052e16", // Greens
  "#ecfeff", "#67e8f9", "#06b6d4", "#0e7490", "#164e63", "#083344", // Cyans
  "#eff6ff", "#93c5fd", "#3b82f6", "#1d4ed8", "#1e3a8a", "#172554", // Blues
  "#faf5ff", "#d8b4fe", "#a855f7", "#7e22ce", "#581c87", "#3b0764", // Purples
  "#fdf2f8", "#f9a8d4", "#ec4899", "#be185d", "#831843", "#500724", // Pinks
]

interface ColorWheelProps {
  orientation?: "up" | "down" | "left" | "right" | "center"
}

export default function ColorWheel({ orientation = "up" }: ColorWheelProps) {
  const { color, setColor } = useCanvasStore()
  const [isOpen, setIsOpen] = useState(false)
  const [previousColor, setPreviousColor] = useState(color)
  const [recentColors, setRecentColors] = useState<string[]>([])
  const wheelRef = useRef<HTMLDivElement>(null)

  // Motion Values for smooth physics
  const rotation = useMotionValue(0)
  const smoothRotation = useSpring(rotation, { damping: 20, stiffness: 300, mass: 0.5 })

  const segments = useMemo(() => {
    const total = COPIC_COLORS.length
    return COPIC_COLORS.map((c, i) => {
      const angle = (i / total) * 360
      const nextAngle = ((i + 1) / total) * 360
      return { color: c, start: angle, end: nextAngle, mid: (angle + nextAngle) / 2 }
    })
  }, [])

  useEffect(() => {
    if (color !== recentColors[0]) {
      setRecentColors(prev => [color, ...prev.filter(c => c !== color)].slice(0, 8))
    }
  }, [color])

  const toggleWheel = () => {
    if (isOpen) {
      setIsOpen(false)
    } else {
      setPreviousColor(color)
      setIsOpen(true)
    }
  }

  const handlePan = (event: any, info: PanInfo) => {
    // Calculate angular delta
    if (!wheelRef.current) return
    const rect = wheelRef.current.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2

    const x = info.point.x - cx
    const y = info.point.y - cy

    // Simple way: Drag moves rotation directly based on linear delta for now, 
    // or better: angular delta. 
    // Let's use simple linear for "spinning" feel
    const delta = (Math.abs(info.delta.x) > Math.abs(info.delta.y) ? info.delta.x : info.delta.y) * 0.5
    rotation.set(rotation.get() + delta)
  }

  const handleTap = (event: any, info: any) => {
    if (!wheelRef.current) return
    const rect = wheelRef.current.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const dx = info.point.x - cx
    const dy = info.point.y - cy
    const dist = Math.sqrt(dx * dx + dy * dy)

    // Check if tapped recent history (inner ring)
    if (dist > 25 && dist < 55) {
      // Calculate angle
      let angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90
      if (angle < 0) angle += 360
      // Map to 8 recent colors
      const index = Math.floor((angle / 360) * 8)
      if (recentColors[index]) setColor(recentColors[index])
      return
    }

    // Outer Ring tap
    if (dist >= 55) {
      let angle = (Math.atan2(dy, dx) * (180 / Math.PI)) + 90 - rotation.get()
      while (angle < 0) angle += 360
      while (angle >= 360) angle -= 360
      const segment = segments.find(s => angle >= s.start && angle < s.end)
      if (segment) setColor(segment.color)
    }
  }

  return (
    <div
      className="relative flex items-center justify-center pointer-events-auto"
      data-ui="true"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[1900] bg-black/10 backdrop-blur-[1px]"
              onClick={toggleWheel}
            />

            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[2000] pointer-events-none">
              <motion.div
                initial={{ scale: 0, rotate: -90, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                exit={{ scale: 0, rotate: 90, opacity: 0 }}
                transition={{ type: "spring", damping: 20, stiffness: 300 }}
                className="relative"
              >
                <motion.div
                  ref={wheelRef}
                  className="w-[340px] h-[340px] relative cursor-grab active:cursor-grabbing pointer-events-auto"
                  style={{ rotate: smoothRotation }}
                  onPan={handlePan}
                  onTap={handleTap}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-2xl" style={{ pointerEvents: 'auto' }}>
                    {/* Outer Ring: Palette */}
                    {segments.map((s, i) => {
                      const radStart = (s.start * Math.PI) / 180
                      const radEnd = (s.end * Math.PI) / 180
                      const x1 = 50 + 48 * Math.cos(radStart), y1 = 50 + 48 * Math.sin(radStart)
                      const x2 = 50 + 48 * Math.cos(radEnd), y2 = 50 + 48 * Math.sin(radEnd)
                      const ix1 = 50 + 26 * Math.cos(radStart), iy1 = 50 + 26 * Math.sin(radStart)
                      const ix2 = 50 + 26 * Math.cos(radEnd), iy2 = 50 + 26 * Math.sin(radEnd)
                      return (
                        <path
                          key={i}
                          d={`M ${ix1} ${iy1} L ${x1} ${y1} A 48 48 0 0 1 ${x2} ${y2} L ${ix2} ${iy2} A 26 26 0 0 0 ${ix1} ${iy1}`}
                          fill={s.color}
                          stroke="rgba(0,0,0,0.1)"
                          strokeWidth="0.1"
                        />
                      )
                    })}
                  </svg>
                </motion.div>

                {/* Inner Static Ring: Recent Colors (Counter-rotated to stay static visually if desired, but let's spin it for effect) */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-[340px] h-[340px] opacity-100">
                    {Array.from({ length: 8 }).map((_, i) => {
                      if (!recentColors[i]) return null
                      const start = (i / 8) * 360
                      const end = ((i + 1) / 8) * 360
                      const radStart = (start * Math.PI) / 180
                      const radEnd = (end * Math.PI) / 180
                      const x1 = 50 + 24 * Math.cos(radStart), y1 = 50 + 24 * Math.sin(radStart)
                      const x2 = 50 + 24 * Math.cos(radEnd), y2 = 50 + 24 * Math.sin(radEnd)
                      const ix1 = 50 + 15 * Math.cos(radStart), iy1 = 50 + 15 * Math.sin(radStart)
                      const ix2 = 50 + 15 * Math.cos(radEnd), iy2 = 50 + 15 * Math.sin(radEnd)
                      return (
                        <path
                          key={i}
                          d={`M ${ix1} ${iy1} L ${x1} ${y1} A 24 24 0 0 1 ${x2} ${y2} L ${ix2} ${iy2} A 15 15 0 0 0 ${ix1} ${iy1}`}
                          fill={recentColors[i]}
                          className="cursor-pointer pointer-events-auto"
                          opacity="1"
                        />
                      )
                    })}
                  </svg>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* Main Trigger Button */}
      <button
        onClick={toggleWheel}
        className={cn(
          "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 btn-pro relative z-[2001]",
          "bg-background border border-foreground/10 shadow-lg",
          isOpen ? "scale-110" : "hover:scale-105"
        )}
      >
        <div className="relative w-8 h-8 rounded-full overflow-hidden shadow-inner border border-black/5">
          {/* Split View: Current vs Previous */}
          <div className="absolute inset-0 bg-gray-200" style={{ backgroundColor: previousColor }} />
          <div className="absolute inset-0" style={{ backgroundColor: color, clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }} />

          {isOpen && <X className="absolute inset-0 m-auto text-white mix-blend-difference" size={14} />}
        </div>
      </button>
    </div>
  )
}