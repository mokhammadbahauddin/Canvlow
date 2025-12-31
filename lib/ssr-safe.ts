/**
 * SSR-Safe Utilities
 * 
 * These helpers prevent "window is not defined" errors during Next.js SSR.
 * Use these instead of direct window/document access.
 */

// Check if we're in a browser environment
export const isBrowser = typeof window !== 'undefined'

// Safe window dimensions with fallbacks
export const getWindowWidth = (): number => {
    return isBrowser ? window.innerWidth : 1920
}

export const getWindowHeight = (): number => {
    return isBrowser ? window.innerHeight : 1080
}

export const getDevicePixelRatio = (): number => {
    return isBrowser ? (window.devicePixelRatio || 1) : 1
}

// Safe localStorage access
export const safeLocalStorage = {
    getItem: (key: string): string | null => {
        if (!isBrowser) return null
        try {
            return localStorage.getItem(key)
        } catch {
            return null
        }
    },
    setItem: (key: string, value: string): void => {
        if (!isBrowser) return
        try {
            localStorage.setItem(key, value)
        } catch {
            // Storage full or blocked
        }
    },
    removeItem: (key: string): void => {
        if (!isBrowser) return
        try {
            localStorage.removeItem(key)
        } catch {
            // Ignore
        }
    }
}

// Safe document access
export const safeDocument = {
    getElementById: (id: string): HTMLElement | null => {
        if (!isBrowser) return null
        return document.getElementById(id)
    },
    querySelector: <T extends Element>(selector: string): T | null => {
        if (!isBrowser) return null
        return document.querySelector(selector)
    },
    createElement: <K extends keyof HTMLElementTagNameMap>(tagName: K): HTMLElementTagNameMap[K] | null => {
        if (!isBrowser) return null
        return document.createElement(tagName)
    }
}

// Safe event listener management
export const safeAddEventListener = (
    event: string,
    handler: EventListener,
    options?: boolean | AddEventListenerOptions
): (() => void) => {
    if (!isBrowser) return () => { }
    window.addEventListener(event, handler, options)
    return () => window.removeEventListener(event, handler, options)
}
