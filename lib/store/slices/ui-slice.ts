// @ts-nocheck
import { StateCreator } from "zustand"
import { CanvasState } from "../types"
import { getWindowWidth, getWindowHeight } from "@/lib/ssr-safe"

export interface UISlice {
    uiTheme: "onyx" | "solar" | "nebula" | "nord"
    panelPositions: Record<string, { x: number; y: number }>
    dockZone: string

    showRuler: boolean
    showVault: boolean
    zenMode: boolean
    focusMode: boolean
    sketchyMode: boolean // Hand-drawn aesthetic like Excalidraw

    rulerPosition: { x: number; y: number }
    rulerRotation: number
    hudRotation: number

    // Pomodoro
    timerSeconds: number
    timerType: 'work' | 'break'
    isTimerRunning: boolean
    isAudioEnabled: boolean
    focusDuration: number
    breakDuration: number

    // Actions
    setUiTheme: (theme: "onyx" | "solar" | "nebula" | "nord") => void
    setPanelPosition: (id: string, x: number, y: number) => void
    setDockZone: (zone: string) => void
    toggleRuler: () => void
    toggleVault: () => void
    toggleZenMode: () => void
    toggleFocusMode: () => void
    toggleSketchyMode: () => void
    setRulerTransform: (pos?: { x: number, y: number }, rot?: number) => void
    setHudRotation: (rotation: number) => void
    fitToFrame: (frameId: string) => void

    tickTimer: () => void
    setTimerType: (type: 'work' | 'break') => void
    setFocusDuration: (mins: number) => void
    setBreakDuration: (mins: number) => void
    toggleTimer: () => void
    resetTimer: () => void
    toggleAudio: () => void

    // Mouse-Friendly Drawing (Stabilization)
    stabilizationStrength: number // 0-10 (0=off)
    velocityPressure: boolean
    setStabilizationStrength: (strength: number) => void
    toggleVelocityPressure: () => void

    // Smart Correction
    correctionLevel: number // 0-10 (0=off)
    setCorrectionLevel: (level: number) => void

    // Mobile Innovation
    isMobileMode: boolean
    toggleMobileMode: () => void
}

export const createUISlice: StateCreator<CanvasState, [], [], UISlice> = (set, get) => ({
    uiTheme: "onyx",
    panelPositions: {},
    dockZone: "bottom",
    showRuler: false,
    showVault: false,
    zenMode: false,
    focusMode: false,
    sketchyMode: false,
    rulerPosition: { x: 500, y: 300 },
    rulerRotation: 45,
    hudRotation: 0,

    timerSeconds: 1500,
    timerType: 'work',
    isTimerRunning: false,
    isAudioEnabled: true,
    focusDuration: 25,
    breakDuration: 5,

    // Mouse-Friendly Drawing defaults
    stabilizationStrength: 5,
    velocityPressure: true,
    correctionLevel: 0,
    isMobileMode: false,

    setUiTheme: (uiTheme) => set({ uiTheme, lastAction: { type: "theme-change", id: "theme" } }),
    setPanelPosition: (id, x, y) => set(s => ({ panelPositions: { ...s.panelPositions, [id]: { x, y } } })),
    setDockZone: (dockZone) => set({ dockZone }),
    toggleRuler: () => set(s => ({ showRuler: !s.showRuler })),
    toggleVault: () => set(s => ({ showVault: !s.showVault })),
    toggleZenMode: () => set(s => ({ zenMode: !s.zenMode })),
    toggleFocusMode: () => set(s => ({ focusMode: !s.focusMode })),
    toggleSketchyMode: () => set(s => ({ sketchyMode: !s.sketchyMode, lastAction: { type: "sketchy-mode", id: "ui" } })),

    setRulerTransform: (pos, rot) => set(s => ({
        rulerPosition: pos !== undefined ? pos : s.rulerPosition,
        rulerRotation: rot !== undefined ? rot : s.rulerRotation
    })),
    setHudRotation: (rotation) => set({ hudRotation: rotation, lastAction: { type: "rotate-hud", id: "hud" } }),

    fitToFrame: (frameId) => {
        const state = get()
        const frame = state.paths.find(p => p.id === frameId)
        if (!frame) return
        const [start] = frame.points
        const w = frame.width || 800
        const h = frame.height || 600
        const padding = 0.9
        const scaleX = (getWindowWidth() * padding) / w
        const scaleY = (getWindowHeight() * padding) / h
        const newScale = Math.min(scaleX, scaleY, 1.5)
        // Center logic
        const cx = getWindowWidth() / 2
        const cy = getWindowHeight() / 2
        const fx = start.x + w / 2
        const fy = start.y + h / 2
        const newPanX = cx - fx * newScale
        const newPanY = cy - fy * newScale
        set({ scale: newScale, panX: newPanX, panY: newPanY, canvasRotation: 0 })
    },

    tickTimer: () => set(s => ({ timerSeconds: Math.max(0, s.timerSeconds - 1) })),
    toggleAudio: () => set(s => ({ isAudioEnabled: !s.isAudioEnabled })),
    setTimerType: (type) => {
        const s = get()
        const seconds = type === 'work' ? s.focusDuration * 60 : s.breakDuration * 60
        set({ timerType: type, timerSeconds: seconds, isTimerRunning: false })
    },
    setFocusDuration: (mins) => set(s => {
        const updates: any = { focusDuration: mins }
        if (!s.isTimerRunning && s.timerType === 'work') {
            updates.timerSeconds = mins * 60
        }
        return updates
    }),
    setBreakDuration: (mins) => set(s => {
        const updates: any = { breakDuration: mins }
        if (!s.isTimerRunning && s.timerType === 'break') {
            updates.timerSeconds = mins * 60
        }
        return updates
    }),
    toggleTimer: () => set(s => ({ isTimerRunning: !s.isTimerRunning })),
    resetTimer: () => {
        const s = get()
        const seconds = s.timerType === 'work' ? s.focusDuration * 60 : s.breakDuration * 60
        set({ timerSeconds: seconds, isTimerRunning: false })
    },

    // Mouse-Friendly Drawing
    setStabilizationStrength: (strength) => set({ stabilizationStrength: Math.max(0, Math.min(10, strength)) }),
    toggleVelocityPressure: () => set(s => ({ velocityPressure: !s.velocityPressure })),
    setCorrectionLevel: (level) => set({ correctionLevel: Math.max(0, Math.min(10, level)) }),
    toggleMobileMode: () => set(s => ({ isMobileMode: !s.isMobileMode }))
})
