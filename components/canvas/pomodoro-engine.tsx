"use client"

import { useEffect, useRef } from "react"
import { useCanvasStore } from "@/lib/store/canvas-store"
import { toast } from "sonner"
import { Zap, Coffee } from "lucide-react"

// Publicly available royalty-free tracks
const WORK_TRACK = "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3" // Lofi Study
const BREAK_TRACK = "https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3" // Chill Lofi
const END_SOUND = "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3" // Bell

export function PomodoroEngine() {
  const {
    timerSeconds, timerType, isTimerRunning, tickTimer, isAudioEnabled, toggleTimer
  } = useCanvasStore()

  const bgmRef = useRef<HTMLAudioElement | null>(null)
  const sfxRef = useRef<HTMLAudioElement | null>(null)

  // Initialize Audio
  useEffect(() => {
    bgmRef.current = new Audio()
    bgmRef.current.loop = true
    sfxRef.current = new Audio(END_SOUND)

    return () => {
      bgmRef.current?.pause()
      bgmRef.current = null
      sfxRef.current = null
    }
  }, [])

  // Manage Background Music
  useEffect(() => {
    if (!bgmRef.current) return

    // Set Track Source
    const targetTrack = timerType === 'work' ? WORK_TRACK : BREAK_TRACK
    if (bgmRef.current.src !== targetTrack) {
      bgmRef.current.src = targetTrack
    }

    // Play/Pause Logic
    if (isTimerRunning && isAudioEnabled) {
      bgmRef.current.play().catch(() => { }) // Silently handle autoplay blocked
      // Fade in
      bgmRef.current.volume = 0.5
    } else {
      bgmRef.current.pause()
    }

  }, [isTimerRunning, timerType, isAudioEnabled])

  // Timer Tick & Completion Logic
  useEffect(() => {
    let interval: any
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => tickTimer(), 1000)
    } else if (timerSeconds === 0 && isTimerRunning) {
      // Timer Finished
      if (sfxRef.current && isAudioEnabled) {
        sfxRef.current.play().catch(() => { })
      }

      toast.success(timerType === 'work' ? "Focus Session Complete!" : "Break Over!", {
        duration: 5000,
        icon: timerType === 'work' ? <Zap className="text-amber-500" /> : <Coffee className="text-emerald-500" />
      })

      // Stop Timer
      useCanvasStore.setState({ isTimerRunning: false })
    }
    return () => clearInterval(interval)
  }, [isTimerRunning, timerSeconds, tickTimer, timerType, isAudioEnabled])

  return null
}