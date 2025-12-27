"use client"

import { useState, useEffect } from "react"
import { Keyboard, X } from "lucide-react"

export function KeyboardShortcuts() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "/") {
        e.preventDefault()
        setShow(!show)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [show])

  if (!show) {
    return (
      <button
        onClick={() => setShow(true)}
        className="fixed bottom-6 left-6 z-50 w-10 h-10 rounded-xl pro-panel shadow-2xl flex items-center justify-center btn-pro text-zinc-500 hover:text-white border border-white/5 bg-black/40"
        title="Shortcuts (Cmd+/)"
        data-ui="true"
      >
        <Keyboard size={18} />
      </button>
    )
  }

  return (
    <>
      <div className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm" onClick={() => setShow(false)} />
      <div className="fixed bottom-20 left-6 z-[120] pro-panel p-6 w-80 shadow-2xl border border-white/10 bg-zinc-900/90 backdrop-blur-3xl animate-in slide-in-from-bottom-4 duration-300" data-ui="true">
        <div className="flex items-center justify-between mb-6 pb-2 border-b border-white/5">
          <h3 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Keymap</h3>
          <button
            onClick={() => setShow(false)}
            className="w-7 h-7 rounded-lg hover:bg-white/5 flex items-center justify-center text-zinc-500 hover:text-white transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        <div className="space-y-4">
          {[
            { label: "Undo", kbd: "Cmd+Z" },
            { label: "Redo", kbd: "Cmd+Shift+Z" },
            { label: "Pan Canvas", kbd: "Space (Hold)" },
            { label: "Zoom", kbd: "Ctrl + Scroll" },
            { label: "Deselect", kbd: "Esc" },
            { label: "Delete", kbd: "Del" },
          ].map(item => (
            <div key={item.label} className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">{item.label}</span>
              <kbd className="px-2 py-1 text-[10px] font-mono font-bold text-blue-400 bg-black/40 border border-white/5 rounded-md shadow-inner">
                {item.kbd}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}