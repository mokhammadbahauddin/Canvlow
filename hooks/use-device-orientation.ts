"use client"

import { useState, useEffect, useRef, useCallback } from "react"

interface DeviceOrientationState {
    alpha: number | null
    beta: number | null
    gamma: number | null
    permissionGranted: boolean
}

export function useDeviceOrientation() {
    const [state, setState] = useState<DeviceOrientationState>({
        alpha: 0,
        beta: 0,
        gamma: 0,
        permissionGranted: false
    })

    // Use Ref for high-frequency access without re-renders
    const orientationRef = useRef<{ beta: number, gamma: number }>({ beta: 0, gamma: 0 })

    const handleOrientation = useCallback((event: DeviceOrientationEvent) => {
        // Beta: Front-to-back tilt (-180 to 180). Resting flat ~ 0.
        // Gamma: Left-to-right tilt (-90 to 90).
        const beta = event.beta || 0
        const gamma = event.gamma || 0

        orientationRef.current = { beta, gamma }

        // Update state less frequently for UI if needed, but we rely on ref for drawing
        // setState(prev => ({ ...prev, alpha: event.alpha, beta, gamma }))
    }, [])

    const requestPermission = async () => {
        if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
            try {
                const permissionState = await (DeviceOrientationEvent as any).requestPermission()
                if (permissionState === 'granted') {
                    window.addEventListener('deviceorientation', handleOrientation)
                    setState(s => ({ ...s, permissionGranted: true }))
                    return true
                }
            } catch (e) {
                console.error(e)
                return false
            }
        } else {
            // Non-iOS devices usually just work
            window.addEventListener('deviceorientation', handleOrientation)
            setState(s => ({ ...s, permissionGranted: true }))
            return true
        }
        return false
    }

    useEffect(() => {
        return () => {
            window.removeEventListener('deviceorientation', handleOrientation)
        }
    }, [handleOrientation])

    return {
        requestPermission,
        permissionGranted: state.permissionGranted,
        orientationRef // Direct access for animation loops
    }
}
