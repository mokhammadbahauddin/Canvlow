"use client"

import { useState, useEffect } from "react"
import { X, MousePointer2, PenTool, Keyboard } from "lucide-react"

export function WelcomeOverlay() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const hasSeenWelcome = localStorage.getItem("canvas-welcome-seen")
    if (!hasSeenWelcome) {
      setShow(true)
    }
  }, [])

  const handleClose = () => {
    localStorage.setItem("canvas-welcome-seen", "true")
    setShow(false)
  }

  if (!show) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="glass-panel rounded-2xl p-8 max-w-md mx-4 animate-in zoom-in-95 duration-300">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-zinc-100 mb-2">Welcome to Infinite Ideas</h2>
            <p className="text-sm text-zinc-400">Your infinite canvas for sketching and note-taking</p>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center flex-shrink-0">
              <MousePointer2 size={20} className="text-blue-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-200 mb-1">Pan & Zoom</h3>
              <p className="text-xs text-zinc-400">Scroll to pan, Ctrl + Scroll to zoom</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
              <PenTool size={20} className="text-purple-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-200 mb-1">Drawing Tools</h3>
              <p className="text-xs text-zinc-400">Select pen, pencil, or marker from the toolbar</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center flex-shrink-0">
              <Keyboard size={20} className="text-green-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-200 mb-1">Keyboard Shortcuts</h3>
              <p className="text-xs text-zinc-400">Cmd+Z to undo, Cmd+Shift+Z to redo</p>
            </div>
          </div>
        </div>

        <button
          onClick={handleClose}
          className="w-full mt-6 px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
        >
          Start Creating
        </button>

        <p className="text-xs text-zinc-500 text-center mt-4">Your work is automatically saved to your browser</p>
      </div>
    </div>
  )
}
