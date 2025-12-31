"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useCanvasStore } from "@/lib/store/canvas-store"
import {
    Palette, SlidersHorizontal, Droplets, Eraser,
    Minus, Plus, RotateCcw, Sparkles, Brush, Pen,
    X, ChevronDown, MousePointer2, Zap, Spline
} from "lucide-react"
import { cn } from "@/lib/utils"
import ColorWheel from "./color-wheel"

/**
 * Unified Tool Properties Panel
 * 
 * Consolidates all tool settings (brush, eraser, color, opacity) into
 * one consistent panel that appears when a tool is selected.
 */
export function ToolPropertiesPanel() {
    const {
        tool, color, strokeWidth, opacity,
        brushStyle, setBrushStyle,
        eraserStyle, setEraserStyle,
        setColor, setStrokeWidth, setOpacity,
        stabilizationStrength, setStabilizationStrength,
        velocityPressure, toggleVelocityPressure,
        correctionLevel, setCorrectionLevel
    } = useCanvasStore()

    const [isOpen, setIsOpen] = useState(false)
    const [showColorWheel, setShowColorWheel] = useState(false)
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    // Show panel for drawing tools
    const isDrawingTool = ["pen", "pencil", "marker", "eraser", "brush"].includes(tool)
    const isShapeTool = ["rectangle", "circle", "triangle", "line", "arrow"].includes(tool)
    const showPanel = isDrawingTool || isShapeTool

    if (!mounted || !showPanel) return null

    const brushStyles = [
        { id: "solid", label: "Solid", icon: <Minus size={16} /> },
        { id: "textured", label: "Textured", icon: <Sparkles size={16} /> },
        { id: "airbrush", label: "Airbrush", icon: <Droplets size={16} /> },
        { id: "calligraphy", label: "Calligraphy", icon: <Pen size={16} /> },
    ]

    const eraserStyles = [
        { id: "stroke", label: "Stroke", desc: "Remove entire path" },
        { id: "point", label: "Point", desc: "Erase at cursor" },
        { id: "area", label: "Area", desc: "Brush eraser" },
        { id: "precision", label: "Precision", desc: "Small detail" },
        { id: "hardMask", label: "Hard Mask", desc: "Sharp edge reveal" },
        { id: "softMask", label: "Soft Mask", desc: "Feathered edge" },
    ]

    return (
        <>
            {/* Floating Toggle Button */}
            <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className={cn(
                    "fixed bottom-28 right-5 z-[100] w-12 h-12 rounded-2xl",
                    "bg-background/90 backdrop-blur-xl border border-border",
                    "flex items-center justify-center shadow-lg",
                    "hover:bg-accent/10 hover:border-accent/30 transition-all",
                    isOpen && "bg-accent text-background"
                )}
                onClick={() => setIsOpen(!isOpen)}
                data-tour="settings-panel"
                data-ui="true"
                onPointerDown={(e) => e.stopPropagation()}
            >
                {isOpen ? <X size={20} /> : <SlidersHorizontal size={20} />}
            </motion.button>

            {/* Properties Panel */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, x: 20, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 20, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                        className={cn(
                            "fixed top-36 right-4 z-[99] w-72",
                            "bg-background/95 backdrop-blur-2xl border border-border",
                            "rounded-3xl shadow-2xl overflow-hidden"
                        )}
                        data-ui="true"
                        onPointerDown={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
                            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                                {tool.charAt(0).toUpperCase() + tool.slice(1)} Settings
                            </h3>
                            <span className="text-xs bg-accent/10 text-accent px-2 py-1 rounded-full font-medium">
                                {tool}
                            </span>
                        </div>

                        <div className="p-5 space-y-6">
                            {/* Color Picker */}
                            {tool !== "eraser" && (
                                <div className="space-y-3">
                                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                        <Palette size={12} />
                                        Color
                                    </label>
                                    <button
                                        onClick={() => setShowColorWheel(!showColorWheel)}
                                        className="w-full h-12 rounded-2xl border-2 border-border hover:border-accent/50 transition-all flex items-center gap-3 px-4"
                                        data-tour="color-picker"
                                    >
                                        <div
                                            className="w-8 h-8 rounded-xl shadow-inner"
                                            style={{ backgroundColor: color }}
                                        />
                                        <span className="text-sm font-mono text-muted-foreground">{color}</span>
                                        <ChevronDown size={16} className={cn(
                                            "ml-auto transition-transform",
                                            showColorWheel && "rotate-180"
                                        )} />
                                    </button>

                                    <AnimatePresence>
                                        {showColorWheel && (
                                            <motion.div
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: "auto", opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                className="overflow-hidden"
                                            >
                                                <ColorWheel orientation="center" />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            )}

                            {/* Stroke Width */}
                            <div className="space-y-3">
                                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
                                    <span className="flex items-center gap-2">
                                        <Brush size={12} />
                                        Size
                                    </span>
                                    <span className="text-accent font-mono">{strokeWidth}px</span>
                                </label>
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => setStrokeWidth(Math.max(1, strokeWidth - 1))}
                                        className="w-10 h-10 rounded-xl bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors"
                                    >
                                        <Minus size={16} />
                                    </button>
                                    <input
                                        type="range"
                                        min="1"
                                        max="50"
                                        value={strokeWidth}
                                        onChange={(e) => setStrokeWidth(Number(e.target.value))}
                                        className="flex-1 accent-accent"
                                    />
                                    <button
                                        onClick={() => setStrokeWidth(Math.min(50, strokeWidth + 1))}
                                        className="w-10 h-10 rounded-xl bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors"
                                    >
                                        <Plus size={16} />
                                    </button>
                                </div>
                            </div>

                            {/* Opacity */}
                            <div className="space-y-3">
                                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
                                    <span className="flex items-center gap-2">
                                        <Droplets size={12} />
                                        Opacity
                                    </span>
                                    <span className="text-accent font-mono">{Math.round(opacity * 100)}%</span>
                                </label>
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={opacity * 100}
                                    onChange={(e) => setOpacity(Number(e.target.value) / 100)}
                                    className="w-full accent-accent"
                                />
                            </div>

                            {/* Brush Style - for drawing tools */}
                            {isDrawingTool && tool !== "eraser" && (
                                <div className="space-y-3">
                                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Brush Style
                                    </label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {brushStyles.map((style) => (
                                            <button
                                                key={style.id}
                                                onClick={() => setBrushStyle(style.id as any)}
                                                className={cn(
                                                    "h-12 rounded-xl flex flex-col items-center justify-center gap-1 transition-all",
                                                    "border",
                                                    brushStyle === style.id
                                                        ? "bg-accent text-background border-accent shadow-lg shadow-accent/20"
                                                        : "bg-muted/30 hover:bg-muted/60 border-border"
                                                )}
                                            >
                                                {style.icon}
                                                <span className="text-[8px] font-medium">{style.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Eraser Mode - all styles */}
                            {tool === "eraser" && (
                                <div className="space-y-3">
                                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                        <Eraser size={12} />
                                        Eraser Mode
                                    </label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {eraserStyles.map((style) => (
                                            <button
                                                key={style.id}
                                                onClick={() => setEraserStyle(style.id as any)}
                                                className={cn(
                                                    "h-14 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all",
                                                    "border",
                                                    eraserStyle === style.id
                                                        ? "bg-accent/10 border-accent text-accent shadow-md"
                                                        : "bg-muted/30 hover:bg-muted/60 border-border"
                                                )}
                                            >
                                                <span className="text-[10px] font-bold">{style.label}</span>
                                                <span className="text-[8px] text-muted-foreground">{style.desc}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* 🧠 Smart Assist Section */}
                            {isDrawingTool && tool !== "eraser" && (
                                <div className="space-y-4 pt-5 mt-5 border-t border-border/40 relative">
                                    {/* Section Header */}
                                    <div className="absolute -top-3 left-4 px-2 bg-[#09090b] text-[10px] uppercase font-bold text-accent tracking-widest flex items-center gap-2 border border-accent/20 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.2)]">
                                        <Sparkles size={10} />
                                        Smart Assist
                                    </div>

                                    {/* Velocity Pressure Toggle */}
                                    <button
                                        onClick={() => toggleVelocityPressure()}
                                        className={cn(
                                            "w-full p-3 rounded-2xl flex items-center gap-3 transition-all group",
                                            "border",
                                            velocityPressure
                                                ? "bg-accent/10 border-accent/50 text-accent shadow-[0_0_15px_rgba(59,130,246,0.1)]"
                                                : "bg-muted/10 hover:bg-muted/20 border-border/50 text-muted-foreground"
                                        )}
                                    >
                                        <div className={cn(
                                            "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                                            velocityPressure ? "bg-accent text-white" : "bg-muted text-muted-foreground"
                                        )}>
                                            <Zap size={14} className={cn(velocityPressure && "fill-current")} />
                                        </div>
                                        <div className="text-left flex-1">
                                            <div className="text-xs font-bold tracking-tight">Velocity Pressure</div>
                                            <div className="text-[9px] opacity-70">
                                                Fast = Thin, Slow = Thick
                                            </div>
                                        </div>
                                        <div className={cn(
                                            "w-8 h-4 rounded-full transition-all relative",
                                            velocityPressure ? "bg-accent" : "bg-muted/50"
                                        )}>
                                            <div className={cn(
                                                "absolute top-0.5 w-3 h-3 rounded-full bg-white shadow-sm transition-all",
                                                velocityPressure ? "left-4.5" : "left-0.5"
                                            )} />
                                        </div>
                                    </button>

                                    {/* Sliders Group */}
                                    <div className="space-y-4 px-1">
                                        {/* Stabilization */}
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                                    <MousePointer2 size={10} />
                                                    Stabilizer
                                                </label>
                                                <span className={cn(
                                                    "text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted/30",
                                                    stabilizationStrength > 0 && "text-accent bg-accent/10"
                                                )}>
                                                    {stabilizationStrength}
                                                </span>
                                            </div>
                                            <input
                                                type="range"
                                                min="0"
                                                max="10"
                                                value={stabilizationStrength}
                                                onChange={(e) => setStabilizationStrength(Number(e.target.value))}
                                                className="w-full accent-accent h-1.5 bg-muted rounded-full appearance-none cursor-pointer"
                                            />
                                        </div>

                                        {/* Smart Correction */}
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                                    <Spline size={10} />
                                                    Auto-Correct
                                                </label>
                                                <span className={cn(
                                                    "text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted/30",
                                                    correctionLevel > 0 && "text-accent bg-accent/10"
                                                )}>
                                                    {correctionLevel}
                                                </span>
                                            </div>
                                            <input
                                                type="range"
                                                min="0"
                                                max="10"
                                                value={correctionLevel}
                                                onChange={(e) => setCorrectionLevel(Number(e.target.value))}
                                                className={cn(
                                                    "w-full h-1.5 rounded-full appearance-none cursor-pointer",
                                                    correctionLevel > 0 ? "accent-emerald-500" : "accent-muted-foreground bg-muted"
                                                )}
                                                style={{
                                                    background: correctionLevel > 0
                                                        ? `linear-gradient(to right, #10b981 ${correctionLevel * 10}%, #27272a ${correctionLevel * 10}%)`
                                                        : undefined
                                                }}
                                            />
                                            {correctionLevel > 0 && (
                                                <div className="text-[9px] text-emerald-500 font-medium text-right animate-in fade-in slide-in-from-top-1">
                                                    Wobble Fixing Active
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="px-5 py-3 border-t border-border/50 bg-muted/20">
                            <button
                                onClick={() => {
                                    setStrokeWidth(4)
                                    setOpacity(1)
                                }}
                                className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                            >
                                <RotateCcw size={12} />
                                Reset to defaults
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    )
}
