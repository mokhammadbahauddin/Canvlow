"use client"

import { useEffect } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'

export function useKeyboardShortcuts() {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if typing in input
            const target = e.target as HTMLElement
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
            if (target.contentEditable === 'true') return

            const store = useCanvasStore.getState()

            // Undo/Redo
            if (e.ctrlKey || e.metaKey) {
                if (e.key === 'z' && !e.shiftKey) {
                    e.preventDefault()
                    store.undo()
                    return
                }
                if ((e.key === 'z' && e.shiftKey) || e.key === 'y') {
                    e.preventDefault()
                    store.redo()
                    return
                }
            }

            // Tool Switching (no modifiers)
            if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                let toolChanged = false

                switch (e.key.toLowerCase()) {
                    case 'p':
                        store.setTool('pen')
                        toolChanged = true
                        break
                    case 'e':
                        store.setTool('eraser')
                        toolChanged = true
                        break
                    case 'h':
                        store.setTool('hand')
                        toolChanged = true
                        break
                    case 'v':
                        store.setTool('select')
                        toolChanged = true
                        break
                    case 't':
                        store.setTool('text')
                        toolChanged = true
                        break
                    case 'r':
                        store.setTool('rectangle')
                        toolChanged = true
                        break
                    case 'o':
                        store.setTool('circle')
                        toolChanged = true
                        break
                    case 'l':
                        store.setTool('line')
                        toolChanged = true
                        break
                    case 'a':
                        store.setTool('arrow')
                        toolChanged = true
                        break
                    case 's':
                        store.setTool('sticky')
                        toolChanged = true
                        break
                }

                if (toolChanged) {
                    e.preventDefault()
                }
            }

            // Delete/Backspace
            if (e.key === 'Delete' || e.key === 'Backspace') {
                const hasSelection = store.selectedIds && store.selectedIds.length > 0
                if (hasSelection) {
                    e.preventDefault()
                    store.deletePaths(store.selectedIds)
                }
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [])
}
